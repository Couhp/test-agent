// ---------------------------------------------------------------------------
// DebugOverlay.js  (Three.js 3D)
// Toggle with backtick (`) key.
// Usage:
//   const debug = new DebugOverlay();
//   In game loop: debug.set('pos', `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
// ---------------------------------------------------------------------------
export class DebugOverlay {
  constructor() {
    this._data    = {};          // key → value string
    this._visible = false;

    // Outer container
    this._el = document.createElement('div');
    Object.assign(this._el.style, {
      position:    'fixed',
      top:         '8px',
      right:       '8px',
      background:  'rgba(0, 0, 0, 0.70)',
      color:       '#00ff88',
      fontFamily:  'monospace',
      fontSize:    '12px',
      lineHeight:  '1.7',
      padding:     '6px 12px 8px',
      borderLeft:  '3px solid #00ff88',
      minWidth:    '200px',
      maxWidth:    '340px',
      pointerEvents: 'none',
      display:     'none',
      whiteSpace:  'pre',
      zIndex:      '9999',
    });

    // Header row
    this._header = document.createElement('div');
    Object.assign(this._header.style, {
      color:        '#888',
      fontSize:     '11px',
      marginBottom: '4px',
      borderBottom: '1px solid #333',
      paddingBottom: '3px',
    });
    this._header.textContent = '[ DEBUG ]  (` to hide)';
    this._el.appendChild(this._header);

    // Content area
    this._content = document.createElement('div');
    this._el.appendChild(this._content);

    document.body.appendChild(this._el);

    // Toggle key
    window.addEventListener('keydown', e => {
      if (e.key === '`') this.toggle();
    });
  }

  // -------------------------------------------------------------------------
  /** Set or update a value. Accepts numbers, booleans, strings. */
  set(key, value) {
    let formatted;
    if (typeof value === 'number') {
      formatted = Number.isInteger(value) ? String(value) : value.toFixed(3);
    } else if (value === null || value === undefined) {
      formatted = 'null';
    } else {
      formatted = String(value);
    }

    this._data[key] = formatted;
    this._render();
  }

  /** Remove a key. */
  remove(key) {
    delete this._data[key];
    this._render();
  }

  /** Show the overlay. */
  show() {
    this._visible = true;
    this._el.style.display = 'block';
  }

  /** Hide the overlay. */
  hide() {
    this._visible = false;
    this._el.style.display = 'none';
  }

  /** Toggle visibility. */
  toggle() {
    this._visible ? this.hide() : this.show();
  }

  get isVisible() { return this._visible; }

  // -------------------------------------------------------------------------
  _render() {
    this._content.innerHTML = Object.entries(this._data)
      .map(([k, v]) => `<span style="color:#aaa">${k}</span>: <b>${v}</b>`)
      .join('\n');
  }
}
