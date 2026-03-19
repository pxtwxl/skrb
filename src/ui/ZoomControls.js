import { eventBus } from '../core/EventBus.js';

/**
 * Zoom controls — bottom-right zoom indicator + buttons.
 */
export class ZoomControls {
  constructor(container, canvasEngine) {
    this.container = container;
    this.canvasEngine = canvasEngine;
    this._build();
    this._listen();
  }

  _build() {
    this.container.innerHTML = `
      <button class="zoom-btn" id="zoom-out" title="Zoom Out (-)">−</button>
      <span class="zoom-level" id="zoom-level">100%</span>
      <button class="zoom-btn" id="zoom-in" title="Zoom In (+)">+</button>
      <button class="zoom-btn zoom-fit" id="zoom-fit" title="Reset Zoom">⊡</button>
    `;

    this.container.querySelector('#zoom-in').addEventListener('click', () => {
      this.canvasEngine.viewport.zoom = Math.min(10, this.canvasEngine.viewport.zoom * 1.2);
      this._updateDisplay();
      eventBus.emit('viewport:change', this.canvasEngine.viewport);
    });

    this.container.querySelector('#zoom-out').addEventListener('click', () => {
      this.canvasEngine.viewport.zoom = Math.max(0.1, this.canvasEngine.viewport.zoom / 1.2);
      this._updateDisplay();
      eventBus.emit('viewport:change', this.canvasEngine.viewport);
    });

    this.container.querySelector('#zoom-fit').addEventListener('click', () => {
      this.canvasEngine.viewport.zoom = 1;
      this.canvasEngine.viewport.x = 0;
      this.canvasEngine.viewport.y = 0;
      this._updateDisplay();
      eventBus.emit('viewport:change', this.canvasEngine.viewport);
    });
  }

  _listen() {
    eventBus.on('viewport:change', () => this._updateDisplay());
  }

  _updateDisplay() {
    const pct = Math.round(this.canvasEngine.viewport.zoom * 100);
    this.container.querySelector('#zoom-level').textContent = pct + '%';
  }
}
