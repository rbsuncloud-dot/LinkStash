# LinkStash icon set

All icons are 16x16, stroke-based, with consistent attributes:
- `stroke-width="1.5"`
- `stroke-linecap="round"`
- `stroke-linejoin="round"`
- `fill="none"` (except where noted)
- Inherit colour from parent via `stroke="currentColor"`

Use these exact SVGs throughout the extension. Do not substitute with any icon library.

---

## Navigation

### In-tray (`icon-intray`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2"/><line x1="2" y1="6" x2="14" y2="6"/></svg>
```

### Stash (`icon-stash`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4l6 -2 6 2v8l-6 2-6-2z"/><line x1="8" y1="2" x2="8" y2="14"/></svg>
```

### Watch later (`icon-watch`)
Note: the play triangle uses `fill="currentColor"` with `stroke="none"`.
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="2"/><polygon points="6.5,5.8 6.5,10.2 10.5,8" fill="currentColor" stroke="none"/></svg>
```

### Actions (`icon-actions`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3,2 L3,14"/><path d="M3,2 L10,2 L10,7 L3,7"/></svg>
```

---

## Actions

### Import (`icon-import`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="8,11 8,3"/><polyline points="4,7 8,11 12,7"/><line x1="3" y1="13" x2="13" y2="13"/></svg>
```

### Export (`icon-export`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="8,3 8,11"/><polyline points="4,7 8,3 12,7"/><line x1="3" y1="13" x2="13" y2="13"/></svg>
```

### Search (`icon-search`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="6.5" r="4.5"/><line x1="10" y1="10" x2="14" y2="14"/></svg>
```

### Add / plus (`icon-plus`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/></svg>
```

### Close (`icon-close`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>
```

### Star / flag (`icon-star`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="8,2.5 9.6,5.8 13.3,6.3 10.6,8.9 11.3,12.5 8,10.7 4.7,12.5 5.4,8.9 2.7,6.3 6.4,5.8"/></svg>
```

### Delete (`icon-delete`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,5 8,5 8,5"/><path d="M5.5,5V4a2.5,2.5 0 0 1 5,0V5"/><rect x="3" y="5" width="10" height="8" rx="1"/><line x1="6" y1="8" x2="6" y2="11"/><line x1="10" y1="8" x2="10" y2="11"/></svg>
```

### Edit / rename (`icon-edit`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5,2.5l4,4-7.5,7.5H2v-4z"/><line x1="8" y1="4" x2="12" y2="8"/></svg>
```

### Open link (`icon-open`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6,3H3V13H13V10"/><polyline points="10,2 14,2 14,6"/><line x1="7" y1="9" x2="14" y2="2"/></svg>
```

---

## Directional

### Chevron right (`icon-chevron`)
Used for expand/collapse on tag groups.
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6,4 10,8 6,12"/></svg>
```

### Chevron down (`icon-chevron-down`)
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,6 8,11 13,6"/></svg>
```

---

## Structural

### Tag group (`icon-group`)
Used in the manage tags modal for group headers.
```svg
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>
```
