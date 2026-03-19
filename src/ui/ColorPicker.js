import { eventBus } from '../core/EventBus.js';

/**
 * Reusable color picker popover with preset palette + hex input.
 */

const PALETTE = [
  // Row 1: Neutrals
  'transparent', '#ffffff', '#ebebebff', '#cbd5e1', '#94a3b8', '#475569', '#1e293b',
  // Row 2: Very Soft Pastels (Light)
  '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#bae6fd', '#c7d2fe', '#fbcfe8',
  // Row 3: Soft Midtones (Medium)
  '#f28181ff', '#f4b27dff', '#edd881ff', '#76e09dff', '#6cc3e8ff', '#848eedff', '#ec6aadff',
  // Row 4: Deep but comfortable colors
  '#bc5959ff', '#d69470ff', '#c19a47ff', '#40935fff', '#59a7ceff', '#4c4895ff', '#cc6694ff'
];

export class ColorPicker {
  constructor() {
    this._popover = null;
    this._callback = null;
    this._isOpen = false;

    // Close on outside click
    document.addEventListener('pointerdown', (e) => {
      if (this._isOpen && this._popover && !this._popover.contains(e.target)) {
        this.close();
      }
    });
  }

  open(anchorEl, currentColor, callback) {
    this.close();
    this._callback = callback;
    this._isOpen = true;

    const popover = document.createElement('div');
    popover.className = 'color-picker-popover';
    this._popover = popover;

    // Palette grid
    const grid = document.createElement('div');
    grid.className = 'color-picker-grid';
    for (const color of PALETTE) {
      const swatch = document.createElement('button');
      swatch.className = 'color-swatch';
      if (color === 'transparent') {
        swatch.classList.add('transparent-swatch');
        swatch.innerHTML = `<svg viewBox="0 0 16 16" width="100%" height="100%"><line x1="0" y1="16" x2="16" y2="0" stroke="#ff6b6b" stroke-width="1.5"/></svg>`;
      } else {
        swatch.style.backgroundColor = color;
      }
      if (color === currentColor) swatch.classList.add('selected');
      swatch.addEventListener('click', () => {
        this._callback?.(color);
        this.close();
      });
      grid.appendChild(swatch);
    }
    popover.appendChild(grid);

    // Hex input
    const hexRow = document.createElement('div');
    hexRow.className = 'color-picker-hex-row';
    const hexLabel = document.createElement('span');
    hexLabel.textContent = 'Hex:';
    const hexInput = document.createElement('input');
    hexInput.type = 'text';
    hexInput.className = 'color-picker-hex-input';
    hexInput.value = currentColor === 'transparent' ? '' : currentColor || '';
    hexInput.placeholder = '#000000';
    hexInput.addEventListener('change', () => {
      let val = hexInput.value.trim();
      if (val && !val.startsWith('#')) val = '#' + val;
      if (/^#[0-9a-fA-F]{3,8}$/.test(val)) {
        this._callback?.(val);
        this.close();
      }
    });
    hexInput.addEventListener('keydown', (e) => e.stopPropagation());
    hexRow.appendChild(hexLabel);
    hexRow.appendChild(hexInput);
    popover.appendChild(hexRow);

    // Position below anchor
    const rect = anchorEl.getBoundingClientRect();
    popover.style.top = (rect.bottom + 8) + 'px';
    popover.style.left = rect.left + 'px';

    document.body.appendChild(popover);
  }

  close() {
    if (this._popover) {
      this._popover.remove();
      this._popover = null;
    }
    this._isOpen = false;
  }
}
