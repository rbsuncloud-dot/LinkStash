'use strict';

/**
 * Tags module — self-contained tag taxonomy service.
 *
 * Owns all tag-related storage keys and provides the full tag API.
 * Has no knowledge of bookmarks or other data types.
 * Can be used independently by any application that wants to share
 * this tag taxonomy.
 *
 * Storage keys:
 *   tagGroups:    { [parentName]: childName[] }
 *   pinnedTags:   string[]
 *   tagMetadata:  { [tagName]: { ... } }  — reserved for future use
 */
const Tags = (() => {
  const TAG_GROUPS_KEY   = 'tagGroups';
  const PINNED_TAGS_KEY  = 'pinnedTags';
  // TAG_METADATA_KEY reserved: 'tagMetadata'

  // ── Internal storage primitives ────────────────────────────────────────────

  async function _getGroups() {
    const r = await chrome.storage.local.get(TAG_GROUPS_KEY);
    return r[TAG_GROUPS_KEY] ?? {};
  }

  async function _setGroups(groups) {
    await chrome.storage.local.set({ [TAG_GROUPS_KEY]: groups });
  }

  async function _getPinned() {
    const r = await chrome.storage.local.get(PINNED_TAGS_KEY);
    return r[PINNED_TAGS_KEY] ?? [];
  }

  async function _setPinned(tags) {
    await chrome.storage.local.set({ [PINNED_TAGS_KEY]: tags });
  }

  // ── Reads ──────────────────────────────────────────────────────────────────

  /**
   * All tags known to the taxonomy: group parents, children, and pinned tags.
   * Does not include tags that only exist on bookmarks but not in the taxonomy.
   * @returns {Promise<string[]>} sorted
   */
  async function getTags() {
    const [groups, pinned] = await Promise.all([_getGroups(), _getPinned()]);
    const all = new Set([...pinned, ...Object.keys(groups), ...Object.values(groups).flat()]);
    return [...all].sort();
  }

  /** @returns {Promise<object>} { parentName: childName[] } */
  async function getTagGroups() {
    return _getGroups();
  }

  /** @returns {Promise<string[]>} */
  async function getPinnedTags() {
    return _getPinned();
  }

  // ── Taxonomy writes ────────────────────────────────────────────────────────

  /**
   * Replace the entire tag groups map.
   * Use sparingly — prefer targeted operations (createGroup, setParent, etc.).
   * @param {object} groups
   */
  async function setTagGroups(groups) {
    await _setGroups(groups);
  }

  /**
   * Merge incoming tag groups into existing ones without removing anything.
   * Children arrays are union-merged. Used during import.
   * @param {object} incoming  { parentName: childName[] }
   */
  async function mergeTagGroups(incoming) {
    if (!incoming || Object.keys(incoming).length === 0) return;
    const existing = await _getGroups();
    const merged   = { ...existing };
    for (const [parent, children] of Object.entries(incoming)) {
      merged[parent] = [...new Set([...(merged[parent] || []), ...children])];
    }
    await _setGroups(merged);
  }

  /**
   * Ensure a parent group exists in the taxonomy. No-op if already present.
   * @param {string} name
   */
  async function createGroup(name) {
    const groups = await _getGroups();
    if (groups[name] !== undefined) return;
    groups[name] = [];
    await _setGroups(groups);
  }

  /**
   * Assign or remove a tag's parent group.
   * Removes the tag from any current parent first.
   * @param {string} tag
   * @param {string|null} parentName  Pass null to make the tag an orphan.
   */
  async function setParent(tag, parentName) {
    const groups = await _getGroups();
    // Remove from whichever parent currently holds it
    for (const p of Object.keys(groups)) {
      groups[p] = groups[p].filter(c => c !== tag);
    }
    // Assign to new parent (creating the parent entry if needed)
    if (parentName !== null && parentName !== undefined && parentName !== '') {
      groups[parentName] = [...(groups[parentName] || []), tag];
    }
    await _setGroups(groups);
  }

  /**
   * Rename a tag within the taxonomy only.
   * Does NOT update bookmark items — call Storage.renameTag() to rename everywhere.
   * @param {string} oldName
   * @param {string} newName
   */
  async function renameInTaxonomy(oldName, newName) {
    const [groups, pinned] = await Promise.all([_getGroups(), _getPinned()]);

    const newGroups = {};
    for (const [parent, children] of Object.entries(groups)) {
      const newParent = parent === oldName ? newName : parent;
      newGroups[newParent] = children.map(c => c === oldName ? newName : c);
    }
    await _setGroups(newGroups);

    if (pinned.includes(oldName)) {
      await _setPinned(pinned.map(t => t === oldName ? newName : t));
    }
  }

  /**
   * Remove a tag from the taxonomy only.
   * Does NOT update bookmark items — call Storage.deleteTag() to remove everywhere.
   * If the tag was a parent group, its children become orphans.
   * @param {string} tagName
   */
  async function deleteFromTaxonomy(tagName) {
    const [groups, pinned] = await Promise.all([_getGroups(), _getPinned()]);

    const newGroups = {};
    for (const [parent, children] of Object.entries(groups)) {
      if (parent === tagName) continue;                           // drop parent group
      newGroups[parent] = children.filter(c => c !== tagName);   // drop from children
    }
    await _setGroups(newGroups);

    if (pinned.includes(tagName)) {
      await _setPinned(pinned.filter(t => t !== tagName));
    }
  }

  // ── Pinned tags ────────────────────────────────────────────────────────────

  /**
   * Replace the entire pinned tags list.
   * @param {string[]} tags
   */
  async function setPinnedTags(tags) {
    await _setPinned(tags);
  }

  /**
   * Add a tag to the pinned list. No-op if already pinned.
   * @param {string} tag
   */
  async function pinTag(tag) {
    const pinned = await _getPinned();
    if (pinned.includes(tag)) return;
    await _setPinned([...pinned, tag]);
  }

  /**
   * Remove a tag from the pinned list.
   * @param {string} tag
   */
  async function unpinTag(tag) {
    const pinned = await _getPinned();
    await _setPinned(pinned.filter(t => t !== tag));
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  return {
    // Reads
    getTags,
    getTagGroups,
    getPinnedTags,

    // Taxonomy writes
    setTagGroups,
    mergeTagGroups,
    createGroup,
    setParent,
    renameInTaxonomy,
    deleteFromTaxonomy,

    // Pin writes
    setPinnedTags,
    pinTag,
    unpinTag,
  };
})();
