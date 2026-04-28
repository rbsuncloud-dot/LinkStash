'use strict';

/**
 * Shared UI utilities loaded by all pages.
 */

// ── Icon set ──────────────────────────────────────────────────────────────────
// All icons are 16×16 stroke-based SVGs from linkstash-icons.md.
// Use ICONS.<name> with element.innerHTML to insert an icon.

const ICONS = {
  intray:      `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2"/><line x1="2" y1="6" x2="14" y2="6"/></svg>`,
  stash:       `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4l6 -2 6 2v8l-6 2-6-2z"/><line x1="8" y1="2" x2="8" y2="14"/></svg>`,
  watch:       `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2"/><polygon points="6.5,5.8 6.5,10.2 10.5,8" fill="currentColor" stroke="none"/></svg>`,
  actions:     `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3,2 L3,14"/><path d="M3,2 L10,2 L10,7 L3,7"/></svg>`,
  import:      `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8,11 8,3"/><polyline points="4,7 8,11 12,7"/><line x1="3" y1="13" x2="13" y2="13"/></svg>`,
  export:      `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8,3 8,11"/><polyline points="4,7 8,3 12,7"/><line x1="3" y1="13" x2="13" y2="13"/></svg>`,
  search:      `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/></svg>`,
  plus:        `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/></svg>`,
  close:       `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>`,
  pin:         `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="5" r="2.5"/><line x1="8" y1="7.5" x2="8" y2="13"/><line x1="5" y1="9.5" x2="11" y2="9.5"/></svg>`,
  flag:        `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="2" x2="4" y2="14"/><path d="M4,2 L13,5 L4,8"/></svg>`,
  flagFilled:  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="2" x2="4" y2="14"/><path d="M4,2 L13,5 L4,8 Z" fill="currentColor" stroke="currentColor"/></svg>`,
  star:        `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="8,2.5 9.6,5.8 13.3,6.3 10.6,8.9 11.3,12.5 8,10.7 4.7,12.5 5.4,8.9 2.7,6.3 6.4,5.8"/></svg>`,
  starFilled:  `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="8,2.5 9.6,5.8 13.3,6.3 10.6,8.9 11.3,12.5 8,10.7 4.7,12.5 5.4,8.9 2.7,6.3 6.4,5.8"/></svg>`,
  delete:      `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3,5 8,5 8,5"/><path d="M5.5,5V4a2.5,2.5 0 0 1 5,0V5"/><rect x="3" y="5" width="10" height="8" rx="1"/><line x1="6" y1="8" x2="6" y2="11"/><line x1="10" y1="8" x2="10" y2="11"/></svg>`,
  edit:        `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5,2.5l4,4-7.5,7.5H2v-4z"/><line x1="8" y1="4" x2="12" y2="8"/></svg>`,
  open:        `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6,3H3V13H13V10"/><polyline points="10,2 14,2 14,6"/><line x1="7" y1="9" x2="14" y2="2"/></svg>`,
  chevron:     `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6,4 10,8 6,12"/></svg>`,
  chevronDown: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3,6 8,11 13,6"/></svg>`,
  group:       `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>`,
};

// ── System tags ───────────────────────────────────────────────────────────────

// Tags managed automatically by URL pattern — not removable by the user.
const SYSTEM_TAGS = new Set(['youtube', 'action']);

// ── YouTube helpers ───────────────────────────────────────────────────────────

/**
 * Extract YouTube video ID from a URL, or null if not parseable.
 * Handles youtube.com/watch?v=, youtu.be/, youtube.com/shorts/.
 */
function parseYouTubeVideoId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('?')[0] || null;
    if (u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2] || null;
    return u.searchParams.get('v');
  } catch { return null; }
}

/**
 * Heuristically extract channel name from a YouTube page title.
 * YouTube titles are usually "Video Title - Channel Name" or
 * "Video Title - Channel Name - YouTube".
 * Returns null if the channel cannot be determined.
 */
function parseYouTubeChannel(title) {
  if (!title) return null;
  const parts = title.split(' - ').filter(p => p.trim() !== 'YouTube');
  return parts.length >= 2 ? parts[parts.length - 1].trim() : null;
}

// ── Tag helpers ───────────────────────────────────────────────────────────────

function normalizeTag(raw) {
  return raw.trim().toLowerCase().replace(/,/g, '');
}

// ── Tag group helpers ─────────────────────────────────────────────────────────

/**
 * Return the parent name of a tag, or null if orphan.
 * @param {string} tag
 * @param {object} tagGroups  { parentName: string[] }
 * @returns {string|null}
 */
function getTagParent(tag, tagGroups) {
  for (const [parent, children] of Object.entries(tagGroups)) {
    if (children.includes(tag)) return parent;
  }
  return null;
}

/**
 * Return the children of a parent tag (empty array if not a parent).
 * @param {string} parentTag
 * @param {object} tagGroups
 * @returns {string[]}
 */
function getTagChildren(parentTag, tagGroups) {
  return tagGroups[parentTag] || [];
}

/**
 * Compute updated tags + autoTags after adding a tag to an item.
 * Automatically adds the parent tag (marked auto) if the tag is a child.
 *
 * @param {{ tags: string[], autoTags?: string[] }} item
 * @param {string} tag
 * @param {object} tagGroups
 * @returns {{ tags: string[], autoTags: string[] }}
 */
function computeTagAdd(item, tag, tagGroups) {
  const tags     = [...item.tags];
  const autoTags = [...(item.autoTags || [])];

  if (!tags.includes(tag)) tags.push(tag);

  const parent = getTagParent(tag, tagGroups);
  if (parent && !tags.includes(parent)) {
    tags.push(parent);
    if (!autoTags.includes(parent)) autoTags.push(parent);
  }

  return { tags, autoTags };
}

/**
 * Compute updated tags + autoTags after removing a tag from an item.
 * Also removes the auto-applied parent if no other children of that parent remain.
 *
 * @param {{ tags: string[], autoTags?: string[] }} item
 * @param {string} tag
 * @param {object} tagGroups
 * @returns {{ tags: string[], autoTags: string[] }}
 */
function computeTagRemove(item, tag, tagGroups) {
  let tags     = item.tags.filter(t => t !== tag);
  let autoTags = (item.autoTags || []).filter(t => t !== tag);

  const parent = getTagParent(tag, tagGroups);
  if (parent && autoTags.includes(parent)) {
    // Remove auto-parent only if no other children of that parent remain
    const siblings      = getTagChildren(parent, tagGroups).filter(c => c !== tag);
    const hasOtherChild = siblings.some(c => tags.includes(c));
    if (!hasOtherChild) {
      tags     = tags.filter(t => t !== parent);
      autoTags = autoTags.filter(t => t !== parent);
    }
  }

  return { tags, autoTags };
}

// ── Date formatting ───────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '';
  const diff  = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  <  1) return 'just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days  <  7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

// ── Autocomplete ──────────────────────────────────────────────────────────────

/**
 * Attach a suggestions dropdown to a text input.
 *
 * @param {HTMLInputElement} input
 * @param {() => string[]}   getOptions  Called on each keystroke; return sorted tag list.
 * @param {(tag: string) => void} onSelect  Called when a suggestion is confirmed.
 */
function attachAutocomplete(input, getOptions, onSelect) {
  const wrap = document.createElement('span');
  wrap.className = 'autocomplete-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  const dropdown = document.createElement('ul');
  dropdown.className = 'autocomplete-dropdown';
  dropdown.hidden = true;
  wrap.appendChild(dropdown);

  let activeIdx = -1;

  function refresh() {
    const q = input.value.trim().toLowerCase();
    if (!q) { dropdown.hidden = true; return; }

    const all  = getOptions();
    const opts = [
      ...all.filter(t => t !== q && t.startsWith(q)),
      ...all.filter(t => t !== q && !t.startsWith(q) && t.includes(q)),
    ].slice(0, 8);

    if (!opts.length) { dropdown.hidden = true; return; }

    dropdown.innerHTML = '';
    activeIdx = -1;
    for (const opt of opts) {
      const li = document.createElement('li');
      li.className = 'autocomplete-item';
      li.textContent = opt;
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        onSelect(opt);
        input.value = '';
        dropdown.hidden = true;
      });
      dropdown.appendChild(li);
    }
    dropdown.hidden = false;
  }

  function setActive(idx) {
    const lis = [...dropdown.querySelectorAll('.autocomplete-item')];
    lis[activeIdx]?.classList.remove('is-active');
    activeIdx = Math.max(-1, Math.min(lis.length - 1, idx));
    lis[activeIdx]?.classList.add('is-active');
  }

  input.addEventListener('input', refresh);

  input.addEventListener('keydown', (e) => {
    if (dropdown.hidden) return;
    if      (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); setActive(activeIdx - 1); }
    else if (e.key === 'Escape')    { dropdown.hidden = true; activeIdx = -1; }
    else if ((e.key === 'Enter' || e.key === ',') && activeIdx >= 0) {
      e.preventDefault();
      onSelect(dropdown.querySelectorAll('.autocomplete-item')[activeIdx].textContent);
      input.value = '';
      dropdown.hidden = true;
      activeIdx = -1;
    }
  });

  input.addEventListener('blur', () => {
    setTimeout(() => { dropdown.hidden = true; activeIdx = -1; }, 150);
  });
}
