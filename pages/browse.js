'use strict';

// ── State ─────────────────────────────────────────────────────────────────────

let items        = [];
let tagGroups    = {};
let filterTags   = new Set();   // tag names explicitly clicked in sidebar
let showUntagged = false;
let searchQuery  = '';
let editingUrl   = null;
const collapsedGroups      = new Set(); // parent names currently collapsed in sidebar
const collapsedModalGroups = new Set(); // parent names currently collapsed in the tag modal
const selected             = new Set(); // URLs of selected items
let lastClickedIndex       = -1;

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function init() {
  const [saved, intray, groups, youtube, actions] = await Promise.all([
    Storage.getSaved(),
    Storage.getInTray(),
    Tags.getTagGroups(),
    Storage.getYouTube(),
    Storage.getActions(),
  ]);
  items     = saved;
  tagGroups = groups;
  document.getElementById('intray-count').textContent  = intray.length;
  document.getElementById('watch-count').textContent   = youtube.length;
  document.getElementById('actions-count').textContent = actions.filter(a => a.actionStatus !== 'done').length;
  bindEvents();
  render();
}

// ── Derived data ──────────────────────────────────────────────────────────────

// All unique tags on bookmarks, plus any group parent names (for autocomplete).
function getAllTags() {
  const tags = new Set(Object.keys(tagGroups));
  for (const item of items) item.tags.forEach(t => tags.add(t));
  return [...tags].sort();
}

// Count of bookmarks per tag (across all items, not filtered).
function getTagCounts() {
  const counts = {};
  for (const item of items) {
    for (const tag of item.tags) {
      counts[tag] = (counts[tag] || 0) + 1;
    }
  }
  return counts;
}

// How many items would match clicking a parent (parent tag OR any of its children).
function getParentMatchCount(parent) {
  const children = tagGroups[parent] || [];
  return items.filter(item =>
    item.tags.includes(parent) || children.some(c => item.tags.includes(c))
  ).length;
}

function getFiltered() {
  const q = searchQuery.toLowerCase();
  return items.filter(item => {
    if (showUntagged) return item.tags.length === 0;
    if (q && !item.title.toLowerCase().includes(q) && !item.url.toLowerCase().includes(q)) return false;
    if (filterTags.size > 0) {
      return [...filterTags].every(ft => {
        const children = tagGroups[ft] || [];
        if (children.length > 0) {
          // parent tag: match if item has parent OR any child
          return item.tags.includes(ft) || children.some(c => item.tags.includes(c));
        }
        return item.tags.includes(ft);
      });
    }
    return true;
  });
}

// ── Render ────────────────────────────────────────────────────────────────────

function syncFilterCount() {}

function render() {
  document.getElementById('item-count').textContent = items.length;
  document.getElementById('browse-toolbar').hidden = items.length === 0;
  syncFilterCount();
  renderTagFilter();
  renderList();
  syncBrowseToolbar();
}

// ── Sidebar tag filter ────────────────────────────────────────────────────────

function renderTagFilter() {
  const allTags    = getAllTags();
  const tagCounts  = getTagCounts();
  const panel      = document.getElementById('tag-filter-panel');
  const container  = document.getElementById('tag-filter');
  const untaggedCount = items.filter(i => i.tags.length === 0).length;

  panel.hidden = allTags.length === 0 && untaggedCount === 0;
  container.innerHTML = '';

  const parentNames = Object.keys(tagGroups).sort();
  const childSet    = new Set(Object.values(tagGroups).flat());
  const orphans     = allTags.filter(t => !childSet.has(t) && !tagGroups[t]);

  // ── Groups ──
  for (const parent of parentNames) {
    const matchCount    = getParentMatchCount(parent);
    const activeChildren = (tagGroups[parent] || []).filter(c => (tagCounts[c] || 0) > 0);
    // Show group if it has matching items OR is currently an active filter
    if (matchCount === 0 && activeChildren.length === 0 && !filterTags.has(parent)) continue;
    appendParentGroup(container, parent, tagGroups[parent] || [], tagCounts, matchCount, allTags);
  }

  // ── Orphan tags ──
  for (const tag of orphans.sort()) {
    appendSidebarItem(container, tag, tagCounts[tag] || 0, false);
  }

  // ── Untagged ──
  if (untaggedCount > 0) {
    const el = document.createElement('div');
    el.className = 'sidebar-item sidebar-untagged' + (showUntagged ? ' is-active' : '');
    const lbl = document.createElement('span');
    lbl.className = 'sidebar-item-label';
    lbl.textContent = 'Untagged';
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = untaggedCount;
    el.appendChild(lbl);
    el.appendChild(badge);
    el.addEventListener('click', () => {
      showUntagged = !showUntagged;
      if (showUntagged) filterTags.clear();
      renderTagFilter();
      syncFilterCount();
      renderList();
    });
    container.appendChild(el);
  }
}

function appendParentGroup(container, parent, children, tagCounts, matchCount, allTags) {
  const isCollapsed = collapsedGroups.has(parent);
  const isActive    = filterTags.has(parent);

  const group = document.createElement('div');
  group.className = 'sidebar-group' + (isCollapsed ? ' sidebar-group--collapsed' : '');

  // Card header row
  const header = document.createElement('div');
  header.className = 'sidebar-group-header' + (isActive ? ' is-active' : '');

  const toggle = document.createElement('button');
  toggle.className = 'sidebar-group-toggle';
  toggle.setAttribute('aria-label', isCollapsed ? 'Expand group' : 'Collapse group');
  toggle.innerHTML = isCollapsed ? ICONS.chevron : ICONS.chevronDown;
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    isCollapsed ? collapsedGroups.delete(parent) : collapsedGroups.add(parent);
    renderTagFilter();
  });

  const lbl = document.createElement('span');
  lbl.className = 'sidebar-item-label';
  lbl.textContent = parent;
  lbl.addEventListener('click', () => {
    showUntagged = false;
    filterTags.has(parent) ? filterTags.delete(parent) : filterTags.add(parent);
    renderTagFilter();
    syncFilterCount();
    renderList();
  });

  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = matchCount;

  header.appendChild(toggle);
  header.appendChild(lbl);
  header.appendChild(badge);
  group.appendChild(header);

  // Card body: children (when expanded)
  if (!isCollapsed) {
    const childrenWrap = document.createElement('div');
    childrenWrap.className = 'sidebar-group-children';

    for (const child of children) {
      if (!allTags.includes(child)) continue;
      appendSidebarItem(childrenWrap, child, tagCounts[child] || 0, true);
    }

    if (childrenWrap.children.length > 0) group.appendChild(childrenWrap);
  }

  container.appendChild(group);
}

function appendSidebarItem(container, tag, count, isChild) {
  const el = document.createElement('div');
  el.className = 'sidebar-item'
    + (isChild ? ' sidebar-child-item' : '')
    + (filterTags.has(tag) ? ' is-active' : '');

  const lbl = document.createElement('span');
  lbl.className = 'sidebar-item-label';
  lbl.textContent = tag;

  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = count;

  el.appendChild(lbl);
  el.appendChild(badge);
  el.addEventListener('click', () => {
    showUntagged = false;
    filterTags.has(tag) ? filterTags.delete(tag) : filterTags.add(tag);
    renderTagFilter();
    syncFilterCount();
    renderList();
  });

  container.appendChild(el);
}

// ── Item list ─────────────────────────────────────────────────────────────────

function renderList() {
  const list     = document.getElementById('item-list');
  const filtered = getFiltered();
  list.innerHTML = '';

  if (filtered.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    if (items.length === 0) {
      li.innerHTML = 'Nothing saved yet. <a href="triage.html">Go to In-tray</a> to save tabs.';
    } else {
      li.textContent = 'No items match your search or filters.';
    }
    list.appendChild(li);
    return;
  }

  filtered.forEach((item, idx) => list.appendChild(makeItemRow(item, idx)));
}

function makeItemRow(item, index = 0) {
  const isEditing  = editingUrl === item.url;
  const isSelected = selected.has(item.url);

  const li = document.createElement('li');
  li.className = 'item-row'
    + (isEditing  ? ' is-editing'  : '')
    + (isSelected ? ' is-selected' : '');
  li.dataset.url = item.url;

  const content = document.createElement('div');
  content.className = 'item-content';

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.className = 'item-checkbox';
  cb.checked = isSelected;
  cb.addEventListener('click', (e) => {
    e.stopPropagation();
    const nowChecked = e.target.checked;
    if (e.shiftKey && lastClickedIndex >= 0) {
      const filtered = getFiltered();
      const lo = Math.min(lastClickedIndex, index);
      const hi = Math.max(lastClickedIndex, index);
      for (let i = lo; i <= hi; i++) {
        nowChecked ? selected.add(filtered[i].url) : selected.delete(filtered[i].url);
      }
    } else {
      nowChecked ? selected.add(item.url) : selected.delete(item.url);
    }
    lastClickedIndex = index;
    renderList();
    syncBrowseToolbar();
  });

  const favicon = document.createElement('img');
  favicon.className = 'item-favicon';
  favicon.src = item.faviconUrl || '';
  favicon.alt = '';
  favicon.addEventListener('error', () => { favicon.style.visibility = 'hidden'; });

  const main = document.createElement('div');
  main.className = 'item-main';

  const title = document.createElement('a');
  title.className = 'item-title';
  title.href = item.url;
  title.target = '_blank';
  title.rel = 'noopener noreferrer';
  title.textContent = item.title || item.url;

  const urlEl = document.createElement('div');
  urlEl.className = 'item-url text-muted text-sm';
  urlEl.textContent = item.url;

  main.appendChild(title);
  main.appendChild(urlEl);

  if (item.tags.length > 0 && !isEditing) {
    const tagsEl = document.createElement('div');
    tagsEl.className = 'item-tags';
    for (const tag of item.tags) {
      const isAuto = item.autoTags?.includes(tag) ?? false;
      const chip = document.createElement('span');
      chip.className = 'tag-chip' + (isAuto ? ' tag-chip--auto' : '');
      chip.textContent = tag;
      if (isAuto) chip.title = 'Auto-applied parent tag';
      tagsEl.appendChild(chip);
    }
    main.appendChild(tagsEl);
  }

  const meta = document.createElement('div');
  meta.className = 'item-meta';

  const dateEl = document.createElement('div');
  dateEl.className = 'item-date text-muted text-sm';
  dateEl.textContent = formatDate(item.dateSaved);

  const actions = document.createElement('div');
  actions.className = 'item-actions';

  const isFlagged = item.tags.includes('action');
  const flagBtn = document.createElement('button');
  flagBtn.className = 'flag-btn' + (isFlagged ? ' flag-btn--active' : '');
  flagBtn.title = isFlagged ? 'Remove action flag' : 'Flag as action';
  flagBtn.innerHTML = ICONS.actions;
  flagBtn.addEventListener('click', () => toggleActionFlag(item.url));

  const editBtn = document.createElement('button');
  editBtn.className = 'btn-link';
  editBtn.textContent = isEditing ? 'Done' : 'Edit tags';
  editBtn.addEventListener('click', () => {
    editingUrl = isEditing ? null : item.url;
    renderList();
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-link btn-link--danger';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => deleteItem(item.url));

  actions.appendChild(flagBtn);
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);
  meta.appendChild(dateEl);
  meta.appendChild(actions);

  content.appendChild(cb);
  content.appendChild(favicon);
  content.appendChild(main);
  content.appendChild(meta);
  li.appendChild(content);

  if (isEditing) li.appendChild(makeEditPanel(item));

  return li;
}

function makeEditPanel(item) {
  const panel = document.createElement('div');
  panel.className = 'edit-panel';

  const tagsRow = document.createElement('div');
  tagsRow.className = 'edit-tags';
  for (const tag of item.tags) {
    tagsRow.appendChild(makeEditChip(item.url, tag));
  }

  const input = document.createElement('input');
  input.className = 'text-input';
  input.type = 'text';
  input.placeholder = 'Add tag…';

  panel.appendChild(tagsRow);
  panel.appendChild(input);

  attachAutocomplete(input, getAllTags, (tag) => {
    const t = normalizeTag(tag);
    if (t) addTagToItem(item.url, t);
  });

  input.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const tag = normalizeTag(input.value);
    if (tag) { addTagToItem(item.url, tag); input.value = ''; }
  });

  return panel;
}

function makeEditChip(url, tag) {
  const isSystem = SYSTEM_TAGS.has(tag);
  const chip = document.createElement('span');
  chip.className = 'tag-chip' + (isSystem ? ' tag-chip--system' : '');
  if (isSystem) chip.title = 'System tag — managed automatically';

  const label = document.createElement('span');
  label.textContent = tag;
  chip.appendChild(label);

  if (!isSystem) {
    const btn = document.createElement('button');
    btn.className = 'tag-chip__remove';
    btn.title = 'Remove tag';
    btn.innerHTML = ICONS.close;
    btn.addEventListener('click', () => removeTagFromItem(url, tag));
    chip.appendChild(btn);
  }

  return chip;
}

// ── Tag actions ───────────────────────────────────────────────────────────────

async function addTagToItem(url, tag) {
  const item = items.find(i => i.url === url);
  if (!item || item.tags.includes(tag)) return;
  const { tags, autoTags } = computeTagAdd(item, tag, tagGroups);
  item.tags     = tags;
  item.autoTags = autoTags;
  await Storage.updateItem(url, { tags, autoTags });
  render();
}

async function removeTagFromItem(url, tag) {
  const item = items.find(i => i.url === url);
  if (!item) return;
  const { tags, autoTags } = computeTagRemove(item, tag, tagGroups);
  item.tags     = tags;
  item.autoTags = autoTags;
  await Storage.updateItem(url, { tags, autoTags });
  render();
}

async function toggleActionFlag(url) {
  const item = items.find(i => i.url === url);
  if (!item) return;
  if (item.tags.includes('action')) {
    const tags     = item.tags.filter(t => t !== 'action');
    const autoTags = (item.autoTags || []).filter(t => t !== 'action');
    item.tags = tags; item.autoTags = autoTags; item.actionStatus = null;
    await Storage.updateItem(url, { tags, autoTags, actionStatus: null });
  } else {
    const tags = [...item.tags, 'action'];
    item.tags = tags; item.actionStatus = 'active';
    await Storage.updateItem(url, { tags, actionStatus: 'active' });
  }
  const activeCount = items.filter(i => i.tags.includes('action') && i.actionStatus !== 'done').length;
  document.getElementById('actions-count').textContent = activeCount;
  render();
}

function syncBrowseToolbar() {
  const count       = selected.size;
  const bulkActions = document.getElementById('bulk-actions');
  const label       = document.getElementById('selection-label');
  const toolbar     = document.getElementById('browse-toolbar');

  if (count > 0) {
    toolbar.classList.add('is-selection-active');
    bulkActions.hidden = false;
    label.textContent  = `${count} selected`;
  } else {
    toolbar.classList.remove('is-selection-active');
    bulkActions.hidden = true;
    label.textContent  = '';
  }

  const visible         = getFiltered();
  const visibleSelected = visible.filter(i => selected.has(i.url)).length;
  const cb = document.getElementById('select-all');
  cb.checked       = visible.length > 0 && visibleSelected === visible.length;
  cb.indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
}

function openSelected() {
  for (const url of selected) window.open(url, '_blank');
}

async function deleteSelected() {
  if (selected.size === 0) return;
  if (!confirm(`Delete ${selected.size} item${selected.size !== 1 ? 's' : ''} from stash permanently?`)) return;
  const urls = [...selected];
  await Storage.deleteItems(urls);
  urls.forEach(url => { items = items.filter(i => i.url !== url); });
  selected.clear();
  render();
}

async function deleteItem(url) {
  if (!confirm('Delete this item permanently?')) return;
  await Storage.deleteItems([url]);
  if (editingUrl === url) editingUrl = null;
  selected.delete(url);
  items = items.filter(i => i.url !== url);
  render();
}

// ── Export ────────────────────────────────────────────────────────────────────

async function handleExport() {
  const data     = await Storage.exportSaved();
  const json     = JSON.stringify(data, null, 2);
  const blob     = new Blob([json], { type: 'application/json' });
  const url      = URL.createObjectURL(blob);
  const date     = new Date().toISOString().slice(0, 10);
  const filename = `linkstash-export-${date}.json`;

  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Import ────────────────────────────────────────────────────────────────────

let pendingImportData = null;

async function handleImportFile(file) {
  hideNotification();
  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!data.schemaVersion || !Array.isArray(data.bookmarks)) {
      showNotification('That file doesn\'t look like a LinkStash export.', 'error');
      return;
    }
    if (data.schemaVersion !== 1 && data.schemaVersion !== 2) {
      showNotification(`Unsupported schema version (${data.schemaVersion}). Please update LinkStash.`, 'error');
      return;
    }

    const existing    = await Storage.getSaved();
    const existingUrls = new Set(existing.map(i => i.url));
    const intrayItems  = await Storage.getInTray();
    const intrayUrls   = new Set(intrayItems.map(i => i.url));

    let willAdd = 0, willMerge = 0, willSkip = 0;
    for (const bm of data.bookmarks) {
      if (!bm.url) continue;
      if (intrayUrls.has(bm.url))    willSkip++;
      else if (existingUrls.has(bm.url)) willMerge++;
      else                                willAdd++;
    }

    const parts = [];
    if (willAdd   > 0) parts.push(`${willAdd} new`);
    if (willMerge > 0) parts.push(`${willMerge} duplicate${willMerge !== 1 ? 's' : ''} (tags merged)`);
    if (willSkip  > 0) parts.push(`${willSkip} skipped (in in-tray)`);

    document.getElementById('import-summary').textContent =
      `Found ${data.bookmarks.length} bookmark${data.bookmarks.length !== 1 ? 's' : ''}: ${parts.join(', ') || 'nothing to do'}.`;

    pendingImportData = data;
    document.getElementById('import-confirm').hidden = false;
  } catch {
    showNotification('Could not read the file. Make sure it\'s a valid LinkStash JSON export.', 'error');
  }
}

async function confirmImport() {
  if (!pendingImportData) return;
  document.getElementById('import-confirm').hidden = true;

  const { added, merged, skipped } = await Storage.importBookmarks(pendingImportData);
  pendingImportData = null;

  [items, tagGroups] = await Promise.all([Storage.getSaved(), Tags.getTagGroups()]);
  render();

  const parts = [];
  if (added   > 0) parts.push(`${added} added`);
  if (merged  > 0) parts.push(`${merged} merged`);
  if (skipped > 0) parts.push(`${skipped} skipped`);
  showNotification('✓ Import complete: ' + (parts.join(', ') || 'no changes') + '.', 'success');
}

function cancelImport() {
  pendingImportData = null;
  document.getElementById('import-confirm').hidden = true;
}

// ── Notifications ─────────────────────────────────────────────────────────────

function showNotification(message, type = 'success') {
  const el = document.getElementById('notification');
  el.textContent = message;
  el.className   = `notification notification--${type}`;
  el.hidden      = false;
}

function hideNotification() {
  document.getElementById('notification').hidden = true;
}

// ── Events ────────────────────────────────────────────────────────────────────

function bindEvents() {
  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    syncFilterCount();
    renderList();
  });

  document.getElementById('select-all').addEventListener('change', (e) => {
    const filtered = getFiltered();
    if (e.target.checked) filtered.forEach(i => selected.add(i.url));
    else filtered.forEach(i => selected.delete(i.url));
    lastClickedIndex = -1;
    renderList();
    syncBrowseToolbar();
  });

  document.getElementById('btn-open-selected').addEventListener('click', openSelected);
  document.getElementById('btn-delete-selected').addEventListener('click', deleteSelected);

  document.getElementById('btn-export').addEventListener('click', handleExport);

  document.getElementById('btn-import').addEventListener('click', () => {
    document.getElementById('import-file').click();
  });

  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleImportFile(file);
    e.target.value = '';
  });

  document.getElementById('btn-confirm-import').addEventListener('click', confirmImport);
  document.getElementById('btn-cancel-import').addEventListener('click', cancelImport);

  document.getElementById('btn-manage-tags').addEventListener('click', openTagModal);
  document.getElementById('tag-modal-close').addEventListener('click', closeTagModal);
  document.getElementById('tag-modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeTagModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTagModal();
  });
}

// ── Tag management modal ──────────────────────────────────────────────────────

function openTagModal() {
  renderTagModal();
  document.getElementById('tag-modal-overlay').hidden = false;
}

function closeTagModal() {
  document.getElementById('tag-modal-overlay').hidden = true;
}

function renderTagModal() {
  const body = document.getElementById('tag-modal-body');
  body.innerHTML = '';

  const allTags     = getAllTags();
  const tagCounts   = getTagCounts();
  const childSet    = new Set(Object.values(tagGroups).flat());
  const orphans     = allTags.filter(t => !childSet.has(t) && !tagGroups[t]);
  const parentNames = Object.keys(tagGroups).sort();

  if (allTags.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'modal-empty';
    empty.textContent = 'No tags yet. Tags are created when you add them to bookmarks.';
    body.appendChild(empty);
  }

  // ── Groups as collapsible cards ──
  const groupsSection = makeModalSection('Groups');
  for (const parent of parentNames) {
    groupsSection.appendChild(makeModalGroupCard(parent, tagGroups[parent] || [], tagCounts));
  }

  // ── Add group row (between Groups and Ungrouped tags) ──
  const createRow = document.createElement('div');
  createRow.className = 'modal-create-row';

  const createLabel = document.createElement('span');
  createLabel.className = 'modal-create-label';
  createLabel.textContent = 'Add New Group';

  const createInput = document.createElement('input');
  createInput.type = 'text';
  createInput.className = 'text-input';
  createInput.placeholder = 'Group name…';

  const createBtn = document.createElement('button');
  createBtn.className = 'btn btn-sm';
  createBtn.textContent = 'Add Group';
  createBtn.addEventListener('click', () => {
    const name = normalizeTag(createInput.value);
    if (!name || tagGroups[name] !== undefined) { createInput.value = ''; return; }
    handleCreateGroup(name);
    createInput.value = '';
  });
  createInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') createBtn.click();
  });

  createRow.appendChild(createLabel);
  createRow.appendChild(createInput);
  createRow.appendChild(createBtn);
  groupsSection.appendChild(createRow);
  body.appendChild(groupsSection);

  // ── Ungrouped tags section ──
  if (orphans.length > 0) {
    const title = parentNames.length > 0 ? 'Ungrouped tags' : 'Tags';
    const section = makeModalSection(title);
    for (const tag of orphans.sort()) {
      section.appendChild(makeModalTagRow(tag, null, false, tagCounts[tag] || 0));
    }
    body.appendChild(section);
  }
}

function makeModalGroupCard(parent, children, tagCounts) {
  const isCollapsed = collapsedModalGroups.has(parent);
  const count       = tagCounts[parent] || 0;

  const card = document.createElement('div');
  card.className = 'modal-group-card' + (isCollapsed ? ' modal-group-card--collapsed' : '');

  // ── Card header ──
  const header = document.createElement('div');
  header.className = 'modal-group-card-header';

  const toggle = document.createElement('button');
  toggle.className = 'modal-group-card-toggle';
  toggle.innerHTML = isCollapsed ? ICONS.chevron : ICONS.chevronDown;
  toggle.setAttribute('aria-label', isCollapsed ? 'Expand group' : 'Collapse group');
  toggle.addEventListener('click', () => {
    isCollapsed ? collapsedModalGroups.delete(parent) : collapsedModalGroups.add(parent);
    renderTagModal();
  });

  const nameWrap = document.createElement('div');
  nameWrap.className = 'modal-name-wrap';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'modal-name-input modal-name-input--group';
  nameInput.value = parent;
  let savedName = parent;

  const autoSize = () => { nameInput.style.width = Math.max(nameInput.value.length + 3, 6) + 'ch'; };
  autoSize();
  nameInput.addEventListener('input', autoSize);
  nameInput.addEventListener('blur', async () => {
    const newName = normalizeTag(nameInput.value);
    if (!newName || newName === savedName) { nameInput.value = savedName; autoSize(); return; }
    if (collapsedModalGroups.has(savedName)) {
      collapsedModalGroups.delete(savedName);
      collapsedModalGroups.add(newName);
    }
    await Storage.renameTag(savedName, newName);
    savedName = newName;
    await reloadData();
    renderTagModal();
  });

  nameWrap.appendChild(nameInput);
  if (count > 0) {
    const countEl = document.createElement('span');
    countEl.className = 'modal-tag-count';
    countEl.textContent = `(${count})`;
    nameWrap.appendChild(countEl);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-icon-danger';
  deleteBtn.title = 'Delete Group';
  deleteBtn.innerHTML = ICONS.delete;
  deleteBtn.addEventListener('click', async () => {
    if (!confirm(`Delete group "${savedName}"? Its child tags will become ungrouped.`)) return;
    await Storage.deleteTag(savedName);
    collapsedModalGroups.delete(savedName);
    await reloadData();
    renderTagModal();
  });

  header.appendChild(toggle);
  header.appendChild(nameWrap);
  header.appendChild(deleteBtn);
  card.appendChild(header);

  // ── Card body (children, hidden when collapsed) ──
  if (!isCollapsed) {
    const cardBody = document.createElement('div');
    cardBody.className = 'modal-group-card-body';
    for (const child of children) {
      cardBody.appendChild(makeModalTagRow(child, parent, false, tagCounts[child] || 0, true));
    }
    card.appendChild(cardBody);
  }

  return card;
}

function makeModalSection(title) {
  const section = document.createElement('div');
  section.className = 'modal-section';
  const titleEl = document.createElement('div');
  titleEl.className = 'modal-section-title';
  titleEl.textContent = title;
  section.appendChild(titleEl);
  return section;
}

function makeModalTagRow(tag, currentParent, isParent, count, inCard = false) {
  const row = document.createElement('div');
  row.className = 'modal-tag-row'
    + (currentParent && !inCard ? ' modal-tag-row--child' : '');

  // Editable name + inline count
  const nameWrap = document.createElement('div');
  nameWrap.className = 'modal-name-wrap';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'modal-name-input';
  nameInput.value = tag;
  let savedName = tag;

  const autoSize = () => { nameInput.style.width = Math.max(nameInput.value.length + 1, 4) + 'ch'; };
  autoSize();
  nameInput.addEventListener('input', autoSize);

  nameInput.addEventListener('blur', async () => {
    const newName = normalizeTag(nameInput.value);
    if (!newName || newName === savedName) { nameInput.value = savedName; autoSize(); return; }
    await Storage.renameTag(savedName, newName);
    savedName = newName;
    await reloadData();
    renderTagModal();
  });

  nameWrap.appendChild(nameInput);

  if (count > 0) {
    const countEl = document.createElement('span');
    countEl.className = 'modal-tag-count';
    countEl.textContent = `(${count})`;
    nameWrap.appendChild(countEl);
  }

  // Group assignment (non-parent tags only)
  const groupEl = document.createElement('span');
  groupEl.className = 'modal-group-cell';

  if (!isParent) {
    const sel = document.createElement('select');
    sel.className = 'modal-parent-select';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = currentParent ? 'Change group…' : 'Add to group…';
    sel.appendChild(placeholder);

    for (const p of Object.keys(tagGroups).sort()) {
      const opt = document.createElement('option');
      opt.value = p;
      opt.textContent = p;
      sel.appendChild(opt);
    }

    if (currentParent) {
      const removeOpt = document.createElement('option');
      removeOpt.value = '__none__';
      removeOpt.textContent = 'Remove from group';
      sel.appendChild(removeOpt);
    }

    sel.addEventListener('change', () => {
      const val = sel.value;
      if (!val) return;
      handleAssignParent(savedName, val === '__none__' ? null : val);
    });
    groupEl.appendChild(sel);
  }

  // Trash icon button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-icon-danger';
  deleteBtn.title = isParent ? 'Delete Group' : 'Delete Tag';
  deleteBtn.innerHTML = ICONS.delete;
  deleteBtn.addEventListener('click', async () => {
    const msg = isParent
      ? `Delete group "${savedName}"? Its child tags will become ungrouped.`
      : `Delete tag "${savedName}" from all bookmarks?`;
    if (!confirm(msg)) return;
    await Storage.deleteTag(savedName);
    await reloadData();
    renderTagModal();
  });

  row.appendChild(nameWrap);
  row.appendChild(groupEl);
  row.appendChild(deleteBtn);
  return row;
}

async function handleAssignParent(tag, newParent) {
  await Tags.setParent(tag, newParent || null);
  tagGroups = await Tags.getTagGroups();
  renderTagFilter();
  renderTagModal();
}

async function handleCreateGroup(name) {
  if (tagGroups[name] !== undefined) return;
  await Tags.createGroup(name);
  tagGroups = await Tags.getTagGroups();
  renderTagFilter();
  renderTagModal();
}

async function reloadData() {
  const [saved, groups, actions] = await Promise.all([
    Storage.getSaved(), Tags.getTagGroups(), Storage.getActions(),
  ]);
  items     = saved;
  tagGroups = groups;
  document.getElementById('actions-count').textContent = actions.filter(a => a.actionStatus !== 'done').length;
  render();
}

// ── Start ─────────────────────────────────────────────────────────────────────

init().catch(console.error);
