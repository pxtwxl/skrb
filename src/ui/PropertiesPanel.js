import { eventBus } from '../core/EventBus.js';
import { ColorPicker } from './ColorPicker.js';

/**
 * Properties panel — appears when elements are selected.
 * Controls: stroke color, fill color, stroke width, stroke style, opacity, font size.
 */
export class PropertiesPanel {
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
        <span class="panel-title">Properties</span>
        <button class="panel-close-btn" id="close-properties">×</button>
      </div>
      <div class="panel-body">
        <div class="prop-group">
          <label class="prop-label">Stroke</label>
          <button class="color-btn" id="prop-stroke-color"><span class="color-preview"></span></button>
        </div>
        <div class="prop-group">
          <label class="prop-label">Fill</label>
          <button class="color-btn" id="prop-fill-color"><span class="color-preview"></span></button>
        </div>
        <div class="prop-group">
          <label class="prop-label">Stroke Width</label>
          <input type="range" id="prop-stroke-width" min="1" max="20" value="2" class="prop-slider" />
          <span class="prop-value" id="prop-stroke-width-val">2</span>
        </div>
        <div class="prop-group">
          <label class="prop-label">Stroke Style</label>
          <select id="prop-stroke-style" class="prop-select">
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
          </select>
        </div>
        <div class="prop-group">
          <label class="prop-label">Opacity</label>
          <input type="range" id="prop-opacity" min="0" max="100" value="100" class="prop-slider" />
          <span class="prop-value" id="prop-opacity-val">100%</span>
        </div>
        <div class="prop-group prop-font-group hidden" id="prop-font-group">
          <label class="prop-label">Font Size</label>
          <input type="range" id="prop-font-size" min="10" max="72" value="20" class="prop-slider" />
          <span class="prop-value" id="prop-font-size-val">20</span>
        </div>
        <div class="prop-group prop-text-align-group hidden" id="prop-text-align-group">
          <label class="prop-label">Text Align</label>
          <div class="text-align-buttons">
            <button class="align-btn" data-align="left" title="Left Align">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <button class="align-btn" data-align="center" title="Center Align">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <button class="align-btn" data-align="right" title="Right Align">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;

    // Close
    this.container.querySelector('#close-properties').addEventListener('click', () => this.hide());

    // Stroke color
    this.container.querySelector('#prop-stroke-color').addEventListener('click', (e) => {
      const selected = this._getSelected();
      const current = selected.length ? selected[0].strokeColor : this.app.currentStyle.strokeColor;
      this.colorPicker.open(e.currentTarget, current, (color) => {
        this.app.currentStyle.strokeColor = color;
        for (const el of selected) el.strokeColor = color;
        this._updateUI();
        this.app.pushHistory();
      });
    });

    // Fill color
    this.container.querySelector('#prop-fill-color').addEventListener('click', (e) => {
      const selected = this._getSelected();
      const current = selected.length ? selected[0].fillColor : this.app.currentStyle.fillColor;
      this.colorPicker.open(e.currentTarget, current, (color) => {
        this.app.currentStyle.fillColor = color;
        for (const el of selected) el.fillColor = color;
        this._updateUI();
        this.app.pushHistory();
      });
    });

    // Stroke width
    const swSlider = this.container.querySelector('#prop-stroke-width');
    swSlider.addEventListener('input', () => {
      const val = parseInt(swSlider.value);
      this.container.querySelector('#prop-stroke-width-val').textContent = val;
      this.app.currentStyle.strokeWidth = val;
      for (const el of this._getSelected()) el.strokeWidth = val;
    });
    swSlider.addEventListener('change', () => this.app.pushHistory());

    // Stroke style
    const ssSelect = this.container.querySelector('#prop-stroke-style');
    ssSelect.addEventListener('change', () => {
      this.app.currentStyle.strokeStyle = ssSelect.value;
      for (const el of this._getSelected()) el.strokeStyle = ssSelect.value;
      this.app.pushHistory();
    });

    // Opacity
    const opSlider = this.container.querySelector('#prop-opacity');
    opSlider.addEventListener('input', () => {
      const val = parseInt(opSlider.value);
      this.container.querySelector('#prop-opacity-val').textContent = val + '%';
      this.app.currentStyle.opacity = val / 100;
      for (const el of this._getSelected()) el.opacity = val / 100;
    });
    opSlider.addEventListener('change', () => this.app.pushHistory());

    // Font size
    const fsSlider = this.container.querySelector('#prop-font-size');
    fsSlider.addEventListener('input', () => {
      const val = parseInt(fsSlider.value);
      this.container.querySelector('#prop-font-size-val').textContent = val;
      this.app.currentStyle.fontSize = val;
      for (const el of this._getSelected()) {
        if (el.type === 'text') { el.fontSize = val; el._measured = false; }
      }
    });
    fsSlider.addEventListener('change', () => this.app.pushHistory());

    // Text Alignment
    this.container.querySelectorAll('.align-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const align = btn.dataset.align;
        this.app.currentStyle.textAlign = align;
        for (const el of this._getSelected()) {
          if (el.type === 'text') {
            el.textAlign = align;
          }
        }
        this._updateUI();
        this.app.pushHistory();
      });
    });
  }

  _listen() {
    eventBus.on('selection:change', (ids) => {
      if (ids.length > 0) {
        this.show();
        this._updateUI();
      } else {
        this.hide();
      }
    });
  }

  _getSelected() {
    return this.app.selection.getSelectedElements(this.app.elements);
  }

  _updateUI() {
    const selected = this._getSelected();
    if (selected.length === 0) return;
    const el = selected[0];

    // Stroke color preview
    const strokePreview = this.container.querySelector('#prop-stroke-color .color-preview');
    strokePreview.style.backgroundColor = el.strokeColor === 'transparent' ? '' : el.strokeColor;
    if (el.strokeColor === 'transparent') strokePreview.classList.add('transparent');
    else strokePreview.classList.remove('transparent');

    // Fill color preview
    const fillPreview = this.container.querySelector('#prop-fill-color .color-preview');
    fillPreview.style.backgroundColor = el.fillColor === 'transparent' ? '' : el.fillColor;
    if (el.fillColor === 'transparent') fillPreview.classList.add('transparent');
    else fillPreview.classList.remove('transparent');

    // Stroke width
    this.container.querySelector('#prop-stroke-width').value = el.strokeWidth;
    this.container.querySelector('#prop-stroke-width-val').textContent = el.strokeWidth;

    // Stroke style
    this.container.querySelector('#prop-stroke-style').value = el.strokeStyle;

    // Opacity
    this.container.querySelector('#prop-opacity').value = Math.round(el.opacity * 100);
    this.container.querySelector('#prop-opacity-val').textContent = Math.round(el.opacity * 100) + '%';

    // Font size & alignment (only for text)
    const fontGroup = this.container.querySelector('#prop-font-group');
    const alignGroup = this.container.querySelector('#prop-text-align-group');
    if (el.type === 'text') {
      fontGroup.classList.remove('hidden');
      alignGroup.classList.remove('hidden');
      this.container.querySelector('#prop-font-size').value = el.fontSize;
      this.container.querySelector('#prop-font-size-val').textContent = el.fontSize;
      
      this.container.querySelectorAll('.align-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.align === (el.textAlign || 'left'));
      });
    } else {
      fontGroup.classList.add('hidden');
      alignGroup.classList.add('hidden');
    }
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
