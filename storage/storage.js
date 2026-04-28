'use strict';

/**
 * Storage module — bookmark storage only.
 *
 * All tag taxonomy operations are delegated to the Tags module (tags.js),
 * which must be loaded before this file.
 *
 * Data shape:
 *   items: { [url]: { url, title, faviconUrl, dateCaptured, dateSaved,
 *                     tags, autoTags, windowId, status } }
 */
const Storage = (() => {
  const ITEMS_KEY = 'items';

  // System tags auto-applied by URL pattern at capture time.
  function _getSystemTags(url) {
    const tags = [];
    if (/^https?:\/\/(www\.)?(youtube\.com\/(watch|shorts)|youtu\.be\/)/.test(url)) {
      tags.push('youtube');
    }
    return tags;
  }

  async function _getItems() {
    const result = await chrome.storage.local.get(ITEMS_KEY);
    return result[ITEMS_KEY] ?? {};
  }

  async function _setItems(items) {
    await chrome.storage.local.set({ [ITEMS_KEY]: items });
  }

  // ── Writes ─────────────────────────────────────────────────────────────────

  /**
   * Add an array of tab-like objects to the in-tray.
   * Skips any URL already present (regardless of status).
   * System tags (e.g. 'youtube') are applied automatically based on URL.
   */
  async function addToInTray(tabs) {
    const items = await _getItems();
    let saved = 0, skipped = 0;
    const now = new Date().toISOString();

    for (const tab of tabs) {
      if (items[tab.url]) { skipped++; continue; }
      items[tab.url] = {
        url:          tab.url,
        title:        tab.title || tab.url,
        faviconUrl:   tab.favIconUrl || '',
        windowId:     tab.windowId ?? null,
        dateCaptured: now,
        dateSaved:    null,
        tags:         _getSystemTags(tab.url),
        autoTags:     [],
        status:       'intray',
        actionStatus: null,
      };
      saved++;
    }

    await _setItems(items);
    return { saved, skipped };
  }

  /** Partially update a single item by URL. */
  async function updateItem(url, updates) {
    const items = await _getItems();
    if (!items[url]) return;
    items[url] = { ...items[url], ...updates };
    await _setItems(items);
  }

  /** Permanently delete one or more items by URL. */
  async function deleteItems(urls) {
    const items = await _getItems();
    for (const url of urls) delete items[url];
    await _setItems(items);
  }

  // ── Cross-cutting tag operations ────────────────────────────────────────────
  // These touch both bookmark items AND the tag taxonomy.
  // The taxonomy half is always delegated to Tags.

  /**
   * Rename a tag everywhere: updates all bookmark items' tags/autoTags arrays,
   * then delegates taxonomy rename to Tags.renameInTaxonomy().
   */
  async function renameTag(oldName, newName) {
    const items = await _getItems();
    for (const item of Object.values(items)) {
      if (item.tags?.includes(oldName)) {
        item.tags = item.tags.map(t => t === oldName ? newName : t);
      }
      if (item.autoTags?.includes(oldName)) {
        item.autoTags = item.autoTags.map(t => t === oldName ? newName : t);
      }
    }
    await _setItems(items);
    await Tags.renameInTaxonomy(oldName, newName);
  }

  /**
   * Delete a tag everywhere: removes it from all bookmark items' tags/autoTags,
   * then delegates taxonomy removal to Tags.deleteFromTaxonomy().
   * If the tag was a parent group, its children become orphans.
   */
  async function deleteTag(tagName) {
    const items = await _getItems();
    for (const item of Object.values(items)) {
      if (item.tags?.includes(tagName)) {
        item.tags = item.tags.filter(t => t !== tagName);
      }
      if (item.autoTags?.includes(tagName)) {
        item.autoTags = item.autoTags.filter(t => t !== tagName);
      }
    }
    await _setItems(items);
    await Tags.deleteFromTaxonomy(tagName);
  }

  // ── Reads ──────────────────────────────────────────────────────────────────

  /** @returns {Promise<Array>} in-tray items, ordered by dateCaptured desc */
  async function getInTray() {
    const items = await _getItems();
    return Object.values(items)
      .filter(item => item.status === 'intray')
      .sort((a, b) => b.dateCaptured.localeCompare(a.dateCaptured));
  }

  /** @returns {Promise<Array>} saved items, ordered by dateSaved desc */
  async function getSaved() {
    const items = await _getItems();
    return Object.values(items)
      .filter(item => item.status === 'saved')
      .sort((a, b) => b.dateSaved.localeCompare(a.dateSaved));
  }

  /**
   * All items (in-tray and saved) carrying the 'youtube' system tag,
   * ordered by dateCaptured desc.
   * @returns {Promise<Array>}
   */
  async function getYouTube() {
    const items = await _getItems();
    return Object.values(items)
      .filter(item => item.tags?.includes('youtube'))
      .sort((a, b) => (b.dateCaptured || '').localeCompare(a.dateCaptured || ''));
  }

  /**
   * All items (in-tray and saved) carrying the 'action' system tag,
   * sorted active-first then done, by dateCaptured desc within each group.
   * @returns {Promise<Array>}
   */
  async function getActions() {
    const items = await _getItems();
    return Object.values(items)
      .filter(item => item.tags?.includes('action'))
      .sort((a, b) => {
        const aActive = a.actionStatus !== 'done';
        const bActive = b.actionStatus !== 'done';
        if (aActive !== bActive) return aActive ? -1 : 1;
        return (b.dateCaptured || '').localeCompare(a.dateCaptured || '');
      });
  }

  // ── Export / Import ────────────────────────────────────────────────────────

  /**
   * Build a versioned export payload for all saved items.
   * Tag group taxonomy is sourced from Tags.getTagGroups().
   * @returns {Promise<object>}
   */
  async function exportSaved() {
    const [items, groups] = await Promise.all([_getItems(), Tags.getTagGroups()]);
    const saved   = Object.values(items).filter(i => i.status === 'saved');
    const allTags = [...new Set(saved.flatMap(i => i.tags))].sort();

    return {
      schemaVersion: 2,
      exportDate:    new Date().toISOString(),
      bookmarkCount: saved.length,
      tags:          allTags,
      tagGroups:     groups,
      bookmarks:     saved.map(({ url, title, faviconUrl, dateCaptured, dateSaved, tags, autoTags }) => ({
        url, title, faviconUrl, dateCaptured, dateSaved,
        tags: tags || [], autoTags: autoTags || [],
      })),
    };
  }

  /**
   * Import bookmarks from a parsed LinkStash export (schemaVersion 1 or 2).
   * Bookmark items are merged into the items store.
   * Tag group taxonomy from the export is merged via Tags.mergeTagGroups().
   */
  async function importBookmarks(exportData) {
    const items = await _getItems();
    let added = 0, merged = 0, skipped = 0;

    for (const bm of (exportData.bookmarks ?? [])) {
      if (!bm.url) continue;
      const existing = items[bm.url];

      if (!existing) {
        items[bm.url] = {
          url:          bm.url,
          title:        bm.title || bm.url,
          faviconUrl:   bm.faviconUrl || '',
          windowId:     null,
          dateCaptured: bm.dateCaptured || new Date().toISOString(),
          dateSaved:    bm.dateSaved    || new Date().toISOString(),
          tags:         bm.tags     || [],
          autoTags:     bm.autoTags || [],
          status:       'saved',
        };
        added++;
      } else if (existing.status === 'saved') {
        const mergedTags     = [...new Set([...existing.tags,              ...(bm.tags     || [])])];
        const mergedAutoTags = [...new Set([...(existing.autoTags || []), ...(bm.autoTags || [])])];
        items[bm.url] = { ...existing, tags: mergedTags, autoTags: mergedAutoTags };
        merged++;
      } else {
        skipped++;
      }
    }

    await _setItems(items);

    if (exportData.tagGroups && Object.keys(exportData.tagGroups).length > 0) {
      await Tags.mergeTagGroups(exportData.tagGroups);
    }

    return { added, merged, skipped };
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  return {
    // Bookmark CRUD
    addToInTray,
    getInTray,
    getSaved,
    getYouTube,
    getActions,
    updateItem,
    deleteItems,

    // Cross-cutting tag operations (touch both items and taxonomy)
    renameTag,
    deleteTag,

    // Import / export
    exportSaved,
    importBookmarks,
  };
})();
