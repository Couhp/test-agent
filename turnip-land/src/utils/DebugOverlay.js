// ---------------------------------------------------------------------------
// DebugOverlay.js — Debug display for Turnip Land
// Toggle with backtick (`) key
// ---------------------------------------------------------------------------
import { DEBUG_DEFAULT_ON } from '../constants.js';

export class DebugOverlay {
  constructor(scene) {
    this.scene = scene;
    this._el = document.createElement('div');
    Object.assign(this._el.style, {
      position: 'fixed',
      top: '60px',
      left: '16px',
      background: 'rgba(0,0,0,0.8)',
      color: '#00ff88',
      fontFamily: 'monospace',
      fontSize: '11px',
      padding: '8px 12px',
      lineHeight: '1.5',
      pointerEvents: 'none',
      display: DEBUG_DEFAULT_ON ? 'block' : 'none',
      borderLeft: '2px solid #00ff88',
      minWidth: '200px',
      maxWidth: '300px',
      zIndex: 1000
    });
    document.body.appendChild(this._el);
    this._data = {};
    this._visible = DEBUG_DEFAULT_ON;

    window.addEventListener('keydown', e => {
      if (e.key === '`') this.toggle();
    });
  }

  /**
   * Set a debug value
   */
  set(key, value) {
    this._data[key] = value;
    this._render();
  }

  /**
   * Remove a debug value
   */
  remove(key) {
    delete this._data[key];
    this._render();
  }

  /**
   * Clear all debug values
   */
  clear() {
    this._data = {};
    this._render();
  }

  _render() {
    if (!this._visible) return;
    
    this._el.innerHTML = Object.entries(this._data)
      .map(([k, v]) => {
        const displayValue = typeof v === 'object' ? JSON.stringify(v) : v;
        return `<div><b style="color:#88ff88">${k}:</b> ${displayValue}</div>`;
      })
      .join('');
  }

  /**
   * Toggle visibility
   */
  toggle() {
    this._visible = !this._visible;
    this._el.style.display = this._visible ? 'block' : 'none';
    if (this._visible) this._render();
  }

  /**
   * Check if visible
   */
  isVisible() {
    return this._visible;
  }
}
