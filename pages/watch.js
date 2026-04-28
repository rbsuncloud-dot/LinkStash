'use strict';

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function init() {
  const [youtube, intray, actions] = await Promise.all([
    Storage.getYouTube(),
    Storage.getInTray(),
    Storage.getActions(),
  ]);

  document.getElementById('intray-count').textContent  = intray.length;
  document.getElementById('watch-count').textContent   = youtube.length;
  document.getElementById('actions-count').textContent = actions.filter(a => a.actionStatus !== 'done').length;

  render(youtube);
}

// ── Render ────────────────────────────────────────────────────────────────────

function render(items) {
  const list       = document.getElementById('watch-list');
  const emptyState = document.getElementById('empty-state');
  list.innerHTML = '';

  if (items.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  for (const item of items) {
    list.appendChild(makeRow(item));
  }
}

function makeRow(item) {
  const videoId = parseYouTubeVideoId(item.url);
  const channel = parseYouTubeChannel(item.title);
  const isSaved = item.status === 'saved';

  const li = document.createElement('li');
  li.className = 'watch-row';

  // ── Thumbnail ──
  const thumb = document.createElement('div');
  thumb.className = 'watch-thumb';

  const fallback = document.createElement('div');
  fallback.className = 'watch-thumb-fallback';
  fallback.textContent = '▶';
  thumb.appendChild(fallback);

  if (videoId) {
    const img = document.createElement('img');
    img.src = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    img.alt = '';
    img.addEventListener('load', () => { fallback.style.display = 'none'; });
    img.addEventListener('error', () => { img.remove(); });
    thumb.appendChild(img);
  }

  const statusPill = document.createElement('span');
  statusPill.className = 'watch-thumb-status' + (isSaved ? ' watch-thumb-status--saved' : '');
  statusPill.textContent = isSaved ? 'Saved' : 'In tray';
  thumb.appendChild(statusPill);

  // ── Main ──
  const main = document.createElement('div');
  main.className = 'watch-row-main';

  const titleEl = document.createElement('a');
  titleEl.className = 'watch-row-title';
  titleEl.href = item.url;
  titleEl.target = '_blank';
  titleEl.rel = 'noopener noreferrer';
  // Strip " - YouTube" suffix from title for cleaner display
  titleEl.textContent = (item.title || item.url).replace(/\s*[-–]\s*YouTube\s*$/, '');
  main.appendChild(titleEl);

  if (channel) {
    const channelEl = document.createElement('div');
    channelEl.className = 'watch-row-channel';
    channelEl.textContent = channel;
    main.appendChild(channelEl);
  }

  const metaEl = document.createElement('div');
  metaEl.className = 'watch-row-meta';
  const dateLabel = isSaved ? 'Saved' : 'Captured';
  const date = formatDate(isSaved ? item.dateSaved : item.dateCaptured);
  metaEl.textContent = `${dateLabel} ${date}`;
  main.appendChild(metaEl);

  // ── Open link ──
  const openLink = document.createElement('a');
  openLink.className = 'watch-row-open';
  openLink.href = item.url;
  openLink.target = '_blank';
  openLink.rel = 'noopener noreferrer';
  openLink.textContent = '↗';
  openLink.title = 'Open video';

  li.appendChild(thumb);
  li.appendChild(main);
  li.appendChild(openLink);
  return li;
}

// ── Start ─────────────────────────────────────────────────────────────────────

init().catch(console.error);
