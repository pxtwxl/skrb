import { eventBus } from '../core/EventBus.js';

// SVG Icons for tools
const ICONS = {
  select: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6"/></svg>`,
  rectangle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>`,
  ellipse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="12" rx="10" ry="7"/></svg>`,
  diamond: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l10 10-10 10L2 12z"/></svg>`,
  line: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="20" x2="20" y2="4"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="20" x2="20" y2="4"/><polyline points="10 4 20 4 20 14"/></svg>`,
  pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>`,
  text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9.5" y1="20" x2="14.5" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
  eraser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 20H7L3 16l8-8 9 9-4 4"/><line x1="6" y1="11" x2="13" y2="18"/></svg>`,
  hand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 11V5.5a2.5 2.5 0 0 0-5 0V11"/><path d="M9 11V6.5a2.5 2.5 0 0 0-5 0V15"/><path d="M4 15l2-3.5a2 2 0 0 1 3.5 1l.5.5V18"/><path d="M7 18h8a4 4 0 0 0 4-4v-3"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
};

const TOOL_GROUPS = [
  { name: 'select', label: 'Select (V)', shortcut: 'v' },
  'separator',
  { name: 'rectangle', label: 'Rectangle (R)', shortcut: 'r' },
  { name: 'ellipse', label: 'Ellipse (O)', shortcut: 'o' },
  { name: 'diamond', label: 'Diamond (D)', shortcut: 'd' },
  'separator',
  { name: 'line', label: 'Line (L)', shortcut: 'l' },
  { name: 'arrow', label: 'Arrow (A)', shortcut: 'a' },
  'separator',
  { name: 'pen', label: 'Pen (P)', shortcut: 'p' },
  { name: 'text', label: 'Text (T)', shortcut: 't' },
  { name: 'eraser', label: 'Eraser (E)', shortcut: 'e' },
  { name: 'hand', label: 'Hand (H)', shortcut: 'h' },
  'separator',
  { name: 'image', label: 'Import Image (I)', shortcut: 'i', action: 'import-image' },
  'separator',
  { name: 'settings', label: 'Board Settings', action: 'toggle-settings' },
  { name: 'download', label: 'Export', action: 'export' },
];

export class Toolbar {
  constructor(container) {
    this.container = container;
    this._activeToolName = 'select';
    this._build();
    this._listen();
  }

  _build() {
    this.container.innerHTML = '';

    // Logo / title
    const logo = document.createElement('div');
    logo.className = 'toolbar-logo';
    logo.innerHTML = `<span class="logo-icon">✦</span><span class="logo-text">Skrb</span>`;
    this.container.appendChild(logo);

    const divider = document.createElement('div');
    divider.className = 'toolbar-divider';
    this.container.appendChild(divider);

    for (const item of TOOL_GROUPS) {
      if (item === 'separator') {
        const sep = document.createElement('div');
        sep.className = 'toolbar-separator';
        this.container.appendChild(sep);
        continue;
      }

      const btn = document.createElement('button');
      btn.className = 'toolbar-btn';
      btn.id = `tool-${item.name}`;
      btn.innerHTML = ICONS[item.name] || '';
      btn.title = item.label;
      btn.dataset.tool = item.name;
      btn.dataset.action = item.action || '';

      if (item.name === this._activeToolName) {
        btn.classList.add('active');
      }

      btn.addEventListener('click', () => {
        if (item.action === 'import-image') {
          eventBus.emit('action:import-image');
        } else if (item.action === 'toggle-settings') {
          eventBus.emit('action:toggle-settings');
        } else if (item.action === 'export') {
          eventBus.emit('action:export');
        } else {
          eventBus.emit('tool:select', item.name);
        }
      });

      this.container.appendChild(btn);
    }
  }

  _listen() {
    eventBus.on('tool:change', (toolName) => {
      this._activeToolName = toolName;
      this.container.querySelectorAll('.toolbar-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === toolName);
      });
    });
  }
}
