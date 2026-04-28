'use strict';

// ── State ─────────────────────────────────────────────────────────────────────

let items             = [];
let pinnedTags        = [];
let tagGroups         = {};
let sessionAppliedTags = [];   // tags applied via the panel input in the current selection session
const selected        = new Set();
let lastClickedIndex  = -1;

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function init() {
  showCaptureBanner();
  await loadData();
  bindEvents();
}

function showCaptureBanner() {
  const params = new URLSearchParams(location.search);
  const total  = Number(params.get('total'));
  if (!total) return;

  const saved   = Number(params.get('saved'));
  const skipped = Number(params.get('skipped'));
  const parts   = [];
  if (saved   > 0) parts.push(`${saved} tab${saved !== 1 ? 's' : ''} saved`);
  if (skipped > 0) parts.push(`${skipped} duplicate${skipped !== 1 ? 's' : ''} skipped`);

  const banner = document.getElementById('capture-banner');
  banner.textContent = '✓ ' + (parts.length ? parts.join(', ') + '.' : 'Nothing new to save.');
  banner.hidden = false;
  history.replaceState(null, '', location.pathname);
}

async function loadData() {
  const [intray, saved, pinned, groups, youtube, actions] = await Promise.all([
    Storage.getInTray(),
    Storage.getSaved(),
    Tags.getPinnedTags(),
    Tags.getTagGroups(),
    Storage.getYouTube(),
    Storage.getActions(),
  ]);
  items              = intray;
  pinnedTags         = pinned;
  tagGroups          = groups;
  sessionAppliedTags = [];
  document.getElementById('stash-count').textContent   = saved.length;
  document.getElementById('watch-count').textContent   = youtube.length;
  document.getElementById('actions-count').textContent = actions.filter(a => a.actionStatus !== 'done').length;
  selected.clear();
  lastClickedIndex = -1;
  render();
}

// ── Tag helpers ───────────────────────────────────────────────────────────────

// All known tags: group parents + in-tray item tags + pinned tags, sorted.
function getAllTags() {
  const tags = new Set([...pinnedTags, ...Object.keys(tagGroups)]);
  for (const item of items) item.tags.forEach(t => tags.add(t));
  return [...tags].sort();
}

// ── Render ────────────────────────────────────────────────────────────────────

function render() {
  const hasItems = items.length > 0;
  document.getElementById('empty-state').hidden     = hasItems;
  document.getElementById('triage-toolbar').hidden  = !hasItems;
  document.getElementById('item-count').textContent = items.length;
  if (hasItems) renderList();
  syncToolbar();
}

function renderPinnedTags() {
  const container = document.getElementById('pinned-tags');
  container.innerHTML = '';

  for (const tag of pinnedTags) {
    const pill = document.createElement('button');
    pill.className = 'pinned-pill';
    pill.title = `Apply "${tag}" to selected`;
    pill.addEventListener('click', () => applyTagToSelected(tag));

    const labelEl = document.createElement('span');
    labelEl.textContent = tag;
    pill.appendChild(labelEl);

    const unpinBtn = document.createElement('button');
    unpinBtn.className = 'pinned-pill-unpin';
    unpinBtn.title = 'Unpin';
    unpinBtn.innerHTML = ICONS.pin;
    unpinBtn.addEventListener('click', (e) => { e.stopPropagation(); unpinTag(tag); });
    pill.appendChild(unpinBtn);

    container.appendChild(pill);
  }

  // "+ pin tag" ghost-pill input
  const pinInput = document.createElement('input');
  pinInput.id          = 'pin-input';
  pinInput.type        = 'text';
  pinInput.className   = 'pin-tag-input';
  pinInput.placeholder = '+ pin tag';
  pinInput.autocomplete = 'off';
  container.appendChild(pinInput);

  // Re-attach autocomplete each time pills are re-rendered
  attachAutocomplete(pinInput, getAllTags, (tag) => {
    const t = normalizeTag(tag);
    if (t) { pinTag(t); pinInput.value = ''; }
  });
  pinInput.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (e.key !== 'Enter') return;
    const tag = normalizeTag(pinInput.value);
    if (tag) { pinTag(tag); pinInput.value = ''; }
  });
}

function renderList() {
  const list = document.getElementById('item-list');
  list.innerHTML = '';

  const groupMap = new Map();
  for (const item of items) {
    const key = item.windowId ?? 'unknown';
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(item);
  }

  const showHeaders = groupMap.size > 1;
  let idx = 0;

  for (const [, groupItems] of groupMap) {
    if (showHeaders) list.appendChild(makeGroupHeader(groupItems));
    for (const item of groupItems) {
      list.appendChild(makeItemRow(item, idx++));
    }
  }

  syncSelectAll();
}

function makeGroupHeader(groupItems) {
  const li = document.createElement('li');
  li.className = 'group-header';

  const label = document.createElement('span');
  label.className = 'group-label';
  const n = groupItems.length;
  label.textContent = `${n} tab${n !== 1 ? 's' : ''} · captured ${formatDate(groupItems[0].dateCaptured)}`;

  const allSel = groupItems.every(i => selected.has(i.url));
  const link = document.createElement('button');
  link.className = 'group-select-link';
  link.textContent = allSel ? 'Deselect group' : 'Select group';
  link.addEventListener('click', () => {
    const shouldSelect = !groupItems.every(i => selected.has(i.url));
    groupItems.forEach(i => shouldSelect ? selected.add(i.url) : selected.delete(i.url));
    renderList();
    syncToolbar();
  });

  li.appendChild(label);
  li.appendChild(link);
  return li;
}

function makeItemRow(item, index) {
  const li = document.createElement('li');
  li.className = 'item-row' + (selected.has(item.url) ? ' is-selected' : '');
  li.dataset.url = item.url;

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.className = 'item-checkbox';
  cb.checked = selected.has(item.url);
  // Checkbox click: stop propagation so row handler doesn't double-fire.
  cb.addEventListener('click', (e) => { e.stopPropagation(); handleCheckboxClick(e, item.url, index); });

  const img = document.createElement('img');
  img.className = 'item-favicon';
  img.src = item.faviconUrl || '';
  img.alt = '';
  img.addEventListener('error', () => { img.style.visibility = 'hidden'; });

  const main = document.createElement('div');
  main.className = 'item-main';

  const title = document.createElement('a');
  title.className = 'item-title';
  title.href = item.url;
  title.target = '_blank';
  title.rel = 'noopener noreferrer';
  title.textContent = item.title || item.url;
  // Title click opens the link — stop propagation so the row doesn't also select.
  title.addEventListener('click', (e) => e.stopPropagation());

  const urlEl = document.createElement('div');
  urlEl.className = 'item-url text-muted text-sm';
  urlEl.textContent = item.url;

  const tagsEl = document.createElement('div');
  tagsEl.className = 'item-tags';
  for (const tag of item.tags) {
    const isAuto = item.autoTags?.includes(tag) ?? false;
    tagsEl.appendChild(makeItemTagChip(item.url, tag, isAuto));
  }

  main.appendChild(title);
  main.appendChild(urlEl);
  main.appendChild(tagsEl);

  const dateEl = document.createElement('div');
  dateEl.className = 'item-date text-muted text-sm';
  dateEl.textContent = formatDate(item.dateCaptured);

  const isFlagged = item.tags.includes('action');
  const flagBtn = document.createElement('button');
  flagBtn.className = 'flag-btn' + (isFlagged ? ' flag-btn--active' : '');
  flagBtn.title = isFlagged ? 'Remove action flag' : 'Flag as action';
  flagBtn.innerHTML = ICONS.actions;
  flagBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleActionFlag(item.url); });

  // Row click (anywhere except title, checkbox, flag, tag-remove) → toggle selection.
  li.addEventListener('click', (e) => {
    const nowSelected = !selected.has(item.url);
    if (e.shiftKey && lastClickedIndex >= 0) {
      const lo = Math.min(lastClickedIndex, index);
      const hi = Math.max(lastClickedIndex, index);
      for (let i = lo; i <= hi; i++) toggleSelect(items[i].url, nowSelected);
    } else {
      toggleSelect(item.url, nowSelected);
    }
    lastClickedIndex = index;
  });

  li.appendChild(cb);
  li.appendChild(img);
  li.appendChild(main);
  li.appendChild(dateEl);
  li.appendChild(flagBtn);
  return li;
}

function makeItemTagChip(url, tag, isAuto = false) {
  const isSystem = SYSTEM_TAGS.has(tag);
  const chip = document.createElement('span');
  chip.className = 'tag-chip' + (isAuto ? ' tag-chip--auto' : '') + (isSystem ? ' tag-chip--system' : '');
  if (isAuto)   chip.title = 'Auto-applied parent tag';
  if (isSystem) chip.title = 'System tag — managed automatically';

  const label = document.createElement('span');
  label.textContent = tag;
  chip.appendChild(label);

  if (!isSystem) {
    const btn = document.createElement('button');
    btn.className = 'tag-chip__remove';
    btn.title = isAuto ? 'Remove parent tag' : 'Remove tag';
    btn.innerHTML = ICONS.close;
    btn.addEventListener('click', (e) => { e.stopPropagation(); removeTagFromItem(url, tag); });
    chip.appendChild(btn);
  }

  return chip;
}

// ── Toolbar sync ──────────────────────────────────────────────────────────────

function syncToolbar() {
  const count   = selected.size;
  const panel   = document.getElementById('tag-panel');
  const toolbar = document.getElementById('triage-toolbar');

  if (count === 0) {
    panel.classList.remove('is-open');
    toolbar.classList.remove('is-selection-active');
    sessionAppliedTags = [];
    renderAppliedTags();
  } else {
    panel.classList.add('is-open');
    toolbar.classList.add('is-selection-active');
    document.getElementById('panel-selection-label').textContent =
      `${count} link${count !== 1 ? 's' : ''} selected`;
    renderPinnedTags();
    renderAppliedTags();
  }

  syncSelectAll();
}

function renderAppliedTags() {
  const section = document.getElementById('applied-section');
  const list    = document.getElementById('applied-tags');
  if (sessionAppliedTags.length === 0) { section.hidden = true; return; }
  section.hidden = false;
  list.innerHTML = '';
  for (const tag of sessionAppliedTags) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip tag-chip--applied';

    const label = document.createElement('span');
    label.textContent = tag;
    chip.appendChild(label);

    const btn = document.createElement('button');
    btn.className = 'tag-chip__remove';
    btn.title = 'Remove tag from selection';
    btn.innerHTML = ICONS.close;
    btn.addEventListener('click', () => removeTagFromSelected(tag));
    chip.appendChild(btn);

    list.appendChild(chip);
  }
}

function syncSelectAll() {
  const cb = document.getElementById('select-all');
  cb.checked       = items.length > 0 && selected.size === items.length;
  cb.indeterminate = selected.size > 0 && selected.size < items.length;
}

// ── Events ────────────────────────────────────────────────────────────────────

function bindEvents() {
  document.getElementById('select-all').addEventListener('change', (e) => {
    if (e.target.checked) items.forEach(item => selected.add(item.url));
    else selected.clear();
    lastClickedIndex = -1;
    renderList();
    syncToolbar();
  });

  document.getElementById('btn-save').addEventListener('click', saveSelected);
  document.getElementById('btn-delete').addEventListener('click', deleteSelected);

  const tagInput = document.getElementById('tag-input');
  attachAutocomplete(tagInput, getAllTags, (tag) => {
    const t = normalizeTag(tag);
    if (t) { applyTagToSelected(t); tagInput.value = ''; }
  });
  tagInput.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const tag = normalizeTag(tagInput.value);
    if (tag) { applyTagToSelected(tag); tagInput.value = ''; }
  });
  // Pin input is wired inside renderPinnedTags() each render, so no binding here.
}

// ── Selection ─────────────────────────────────────────────────────────────────

function handleCheckboxClick(e, url, index) {
  if (e.shiftKey && lastClickedIndex >= 0) {
    const lo = Math.min(lastClickedIndex, index);
    const hi = Math.max(lastClickedIndex, index);
    for (let i = lo; i <= hi; i++) {
      toggleSelect(items[i].url, e.target.checked);
    }
  } else {
    toggleSelect(url, e.target.checked);
  }
  lastClickedIndex = index;
}

function toggleSelect(url, checked) {
  checked ? selected.add(url) : selected.delete(url);
  const row = document.querySelector(`.item-row[data-url="${CSS.escape(url)}"]`);
  if (row) {
    row.classList.toggle('is-selected', checked);
    const cb = row.querySelector('.item-checkbox');
    if (cb) cb.checked = checked;
  }
  syncToolbar();
}

// ── Actions ───────────────────────────────────────────────────────────────────

async function applyTagToSelected(tag) {
  if (selected.size === 0) return;
  let applied = false;
  for (const url of selected) {
    const item = items.find(i => i.url === url);
    if (!item || item.tags.includes(tag)) continue;
    const { tags, autoTags } = computeTagAdd(item, tag, tagGroups);
    item.tags     = tags;
    item.autoTags = autoTags;
    await Storage.updateItem(url, { tags, autoTags });
    applied = true;
  }
  if (applied && !sessionAppliedTags.includes(tag)) {
    sessionAppliedTags.push(tag);
    renderAppliedTags();
  }
  renderList();
}

async function removeTagFromItem(url, tag) {
  const item = items.find(i => i.url === url);
  if (!item) return;
  const { tags, autoTags } = computeTagRemove(item, tag, tagGroups);
  item.tags     = tags;
  item.autoTags = autoTags;
  await Storage.updateItem(url, { tags, autoTags });
  // Sync sessionAppliedTags: remove tag if no selected item still has it
  if (sessionAppliedTags.includes(tag)) {
    const anySelectedStillHasTag = [...selected].some(u => {
      const it = items.find(i => i.url === u);
      return it && it.tags.includes(tag);
    });
    if (!anySelectedStillHasTag) {
      sessionAppliedTags = sessionAppliedTags.filter(t => t !== tag);
      renderAppliedTags();
    }
  }
  renderList();
}

async function removeTagFromSelected(tag) {
  // Update UI immediately (before async storage writes)
  sessionAppliedTags = sessionAppliedTags.filter(t => t !== tag);
  renderAppliedTags();

  for (const url of selected) {
    const item = items.find(i => i.url === url);
    if (!item || !item.tags.includes(tag)) continue;
    const { tags, autoTags } = computeTagRemove(item, tag, tagGroups);
    item.tags     = tags;
    item.autoTags = autoTags;
    await Storage.updateItem(url, { tags, autoTags });
  }
  renderList();
}

async function saveSelected() {
  if (selected.size === 0) return;
  const now = new Date().toISOString();
  for (const url of selected) {
    await Storage.updateItem(url, { status: 'saved', dateSaved: now });
  }
  await loadData();
}

async function deleteSelected() {
  if (selected.size === 0) return;
  if (!confirm(`Delete ${selected.size} item${selected.size !== 1 ? 's' : ''}?`)) return;
  await Storage.deleteItems([...selected]);
  await loadData();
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
  renderList();
}

async function pinTag(tag) {
  if (!tag || pinnedTags.includes(tag)) return;
  pinnedTags = [...pinnedTags, tag];
  await Tags.pinTag(tag);
  renderPinnedTags();
}

async function unpinTag(tag) {
  pinnedTags = pinnedTags.filter(t => t !== tag);
  await Tags.unpinTag(tag);
  renderPinnedTags();
}

// ── Start ─────────────────────────────────────────────────────────────────────

init().catch(console.error);
