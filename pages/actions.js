'use strict';

// ── State ─────────────────────────────────────────────────────────────────────

let actions = [];   // all items with 'action' tag

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function init() {
  const [all, intray, youtube] = await Promise.all([
    Storage.getActions(),
    Storage.getInTray(),
    Storage.getYouTube(),
  ]);

  actions = all;

  document.getElementById('intray-count').textContent = intray.length;
  document.getElementById('watch-count').textContent  = youtube.length;

  bindEvents();
  render();
}

// ── Render ────────────────────────────────────────────────────────────────────

function render() {
  const active = actions.filter(a => a.actionStatus !== 'done');
  const done   = actions.filter(a => a.actionStatus === 'done');

  const isEmpty = actions.length === 0;

  document.getElementById('empty-state').hidden    = !isEmpty;
  document.getElementById('active-section').hidden = active.length === 0;
  document.getElementById('done-section').hidden   = done.length === 0;

  document.getElementById('active-count').textContent = active.length;
  document.getElementById('done-count').textContent   = done.length;
  document.getElementById('actions-count').textContent = active.length;

  renderSection('active-list', active, false);
  renderSection('done-list',   done,   true);
}

function renderSection(listId, items, isDone) {
  const list = document.getElementById(listId);
  list.innerHTML = '';
  for (const item of items) {
    list.appendChild(makeActionRow(item, isDone));
  }
}

function makeActionRow(item, isDone) {
  const li = document.createElement('li');
  li.className = 'action-row' + (isDone ? ' action-row--done' : '');

  // Circular toggle checkbox
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.className = 'action-toggle';
  toggle.checked = isDone;
  toggle.title = isDone ? 'Mark as active' : 'Mark as done';
  toggle.addEventListener('change', () => toggleDone(item.url, toggle.checked));

  // Favicon
  const favicon = document.createElement('img');
  favicon.className = 'action-favicon';
  favicon.src = item.faviconUrl || '';
  favicon.alt = '';
  favicon.addEventListener('error', () => { favicon.style.visibility = 'hidden'; });

  // Main body
  const main = document.createElement('div');
  main.className = 'action-main';

  const title = document.createElement('a');
  title.className = 'action-title';
  title.href = item.url;
  title.target = '_blank';
  title.rel = 'noopener noreferrer';
  title.textContent = item.title || item.url;

  const urlEl = document.createElement('div');
  urlEl.className = 'action-url';
  urlEl.textContent = item.url;

  const metaEl = document.createElement('div');
  metaEl.className = 'action-meta';
  const dateLabel = item.status === 'saved' ? 'Saved' : 'Captured';
  const date      = formatDate(item.status === 'saved' ? item.dateSaved : item.dateCaptured);
  metaEl.textContent = `${dateLabel} ${date}`;

  main.appendChild(title);
  main.appendChild(urlEl);
  main.appendChild(metaEl);

  // Remove flag button
  const unflagBtn = document.createElement('button');
  unflagBtn.className = 'action-unflag';
  unflagBtn.title = 'Remove action flag';
  unflagBtn.innerHTML = ICONS.close;
  unflagBtn.addEventListener('click', () => removeFlag(item.url));

  li.appendChild(toggle);
  li.appendChild(favicon);
  li.appendChild(main);
  li.appendChild(unflagBtn);
  return li;
}

// ── Actions ───────────────────────────────────────────────────────────────────

async function toggleDone(url, done) {
  const item = actions.find(a => a.url === url);
  if (!item) return;
  item.actionStatus = done ? 'done' : 'active';
  await Storage.updateItem(url, { actionStatus: item.actionStatus });
  render();
}

async function removeFlag(url) {
  const item = actions.find(a => a.url === url);
  if (!item) return;
  const tags     = item.tags.filter(t => t !== 'action');
  const autoTags = (item.autoTags || []).filter(t => t !== 'action');
  await Storage.updateItem(url, { tags, autoTags, actionStatus: null });
  actions = actions.filter(a => a.url !== url);
  render();
}

async function clearCompleted() {
  const done = actions.filter(a => a.actionStatus === 'done');
  for (const item of done) {
    const tags     = item.tags.filter(t => t !== 'action');
    const autoTags = (item.autoTags || []).filter(t => t !== 'action');
    await Storage.updateItem(item.url, { tags, autoTags, actionStatus: null });
  }
  actions = actions.filter(a => a.actionStatus !== 'done');
  render();
}

// ── Events ────────────────────────────────────────────────────────────────────

function bindEvents() {
  document.getElementById('btn-clear-completed').addEventListener('click', clearCompleted);
}

// ── Start ─────────────────────────────────────────────────────────────────────

init().catch(console.error);
