import { eventBus } from '../core/EventBus.js';
import { ColorPicker } from './ColorPicker.js';

/**
 * Board settings panel — background color, grid style, export options.
 */
export class BoardSettings {
  constructor(container, appState) {
    this.container = container;
    this.app = appState;
    this.colorPicker = new ColorPicker();
    this._visible = false;

    this._build();
    this._listen();
  }

  _build() {
    this.container.innerHTML = `
      <div class="panel-header">
        <span class="panel-title">Board Settings</span>
        <button class="panel-close-btn" id="close-board-settings">×</button>
      </div>
      <div class="panel-body">
        <div class="prop-group">
          <label class="prop-label">Background Color</label>
          <button class="color-btn" id="board-bg-color"><span class="color-preview"></span></button>
        </div>
        <div class="prop-group">
          <label class="prop-label">Grid Style</label>
          <select id="board-grid-style" class="prop-select">
            <option value="dots">Dots</option>
            <option value="lines">Lines</option>
            <option value="none">None</option>
          </select>
        </div>
        <div class="prop-group">
          <label class="prop-label">Grid Size</label>
          <input type="range" id="board-grid-size" min="10" max="60" value="20" class="prop-slider" />
          <span class="prop-value" id="board-grid-size-val">20</span>
        </div>
        <div class="settings-separator"></div>
        <div class="prop-group">
          <label class="prop-label">Export</label>
          <div class="export-buttons">
            <button class="settings-btn" id="export-png">Export PNG</button>
            <button class="settings-btn" id="export-svg">Export SVG</button>
          </div>
        </div>
        <div class="settings-separator"></div>
        <div class="prop-group">
          <label class="prop-label">Canvas</label>
          <div class="export-buttons">
            <button class="settings-btn danger" id="clear-canvas">Clear All</button>
          </div>
        </div>
      </div>
    `;

    // Close
    this.container.querySelector('#close-board-settings').addEventListener('click', () => this.hide());

    // Background color
    const bgBtn = this.container.querySelector('#board-bg-color');
    const bgPreview = bgBtn.querySelector('.color-preview');
    bgPreview.style.backgroundColor = this.app.canvasEngine.backgroundColor;

    bgBtn.addEventListener('click', (e) => {
      this.colorPicker.open(e.currentTarget, this.app.canvasEngine.backgroundColor, (color) => {
        this.app.canvasEngine.backgroundColor = color;
        bgPreview.style.backgroundColor = color;
      });
    });

    // Grid style
    const gridSelect = this.container.querySelector('#board-grid-style');
    gridSelect.value = this.app.canvasEngine.gridType;
    gridSelect.addEventListener('change', () => {
      this.app.canvasEngine.gridType = gridSelect.value;
    });

    // Grid size
    const gridSlider = this.container.querySelector('#board-grid-size');
    gridSlider.value = this.app.canvasEngine.gridSize;
    gridSlider.addEventListener('input', () => {
      const val = parseInt(gridSlider.value);
      this.container.querySelector('#board-grid-size-val').textContent = val;
      this.app.canvasEngine.gridSize = val;
    });

    // Exports
    this.container.querySelector('#export-png').addEventListener('click', () => {
      eventBus.emit('action:export-png');
    });
    this.container.querySelector('#export-svg').addEventListener('click', () => {
      eventBus.emit('action:export-svg');
    });

    // Clear
    this.container.querySelector('#clear-canvas').addEventListener('click', () => {
      if (confirm('Clear all elements from the canvas?')) {
        this.app.elements.length = 0;
        this.app.selection.clear();
        this.app.pushHistory();
      }
    });
  }

  _listen() {
    eventBus.on('action:toggle-settings', () => {
      if (this._visible) this.hide();
      else this.show();
    });
  }

  show() {
    this.container.classList.remove('hidden');
    this._visible = true;
  }

  hide() {
    this.container.classList.add('hidden');
    this._visible = false;
    this.colorPicker.close();
  }
}
