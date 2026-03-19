import { eventBus } from './EventBus.js';

/**
 * Core canvas engine — manages the HTML5 canvas, viewport (zoom/pan),
 * coordinate transforms, background rendering, and the render loop.
 */
export class CanvasEngine {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');

    // Viewport state
    this.viewport = {
      x: 0,      // pan offset X (world coords of top-left)
      y: 0,
      zoom: 1,
    };

    // Background
    this.backgroundColor = '#1e1e2e';
    this.gridType = 'dots'; // 'dots' | 'lines' | 'none'
    this.gridSize = 20;
    this.gridColor = 'rgba(255,255,255,0.06)';

    // Elements to render (set externally)
    this.elements = [];

    // Render callbacks
    this._renderCallbacks = [];

    this._resize();
    window.addEventListener('resize', () => this._resize());

    // Start render loop
    this._animationFrameId = null;
    this._startRenderLoop();
  }

  _resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dpr = dpr;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
  }

  /** Convert screen pixel coords to world coords */
  toWorldCoords(screenX, screenY) {
    return {
      x: (screenX - this.width / 2) / this.viewport.zoom + this.viewport.x,
      y: (screenY - this.height / 2) / this.viewport.zoom + this.viewport.y,
    };
  }

  /** Convert world coords to screen pixel coords */
  toScreenCoords(worldX, worldY) {
    return {
      x: (worldX - this.viewport.x) * this.viewport.zoom + this.width / 2,
      y: (worldY - this.viewport.y) * this.viewport.zoom + this.height / 2,
    };
  }

  /** Apply viewport transform to context */
  applyViewportTransform() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.viewport.zoom, this.viewport.zoom);
    ctx.translate(-this.viewport.x, -this.viewport.y);
  }

  /** Zoom toward a screen point */
  zoomAtPoint(screenX, screenY, delta) {
    const worldBefore = this.toWorldCoords(screenX, screenY);
    const factor = delta > 0 ? 0.92 : 1.08;
    this.viewport.zoom = Math.max(0.1, Math.min(10, this.viewport.zoom * factor));
    const worldAfter = this.toWorldCoords(screenX, screenY);
    this.viewport.x += worldBefore.x - worldAfter.x;
    this.viewport.y += worldBefore.y - worldAfter.y;
    eventBus.emit('viewport:change', this.viewport);
  }

  /** Pan by screen-pixel delta */
  panBy(dx, dy) {
    this.viewport.x -= dx / this.viewport.zoom;
    this.viewport.y -= dy / this.viewport.zoom;
    eventBus.emit('viewport:change', this.viewport);
  }

  /** Register additional render callback (called after elements) */
  addRenderCallback(fn) {
    this._renderCallbacks.push(fn);
  }

  _startRenderLoop() {
    const loop = () => {
      this._render();
      this._animationFrameId = requestAnimationFrame(loop);
    };
    loop();
  }

  _render() {
    const ctx = this.ctx;

    // Clear
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.backgroundColor;
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw grid
    this._renderGrid();

    // Apply viewport and draw elements
    this.applyViewportTransform();

    // Render callbacks (elements, selection, etc.)
    for (const cb of this._renderCallbacks) {
      cb(ctx, this.viewport);
    }
  }

  _renderGrid() {
    if (this.gridType === 'none') return;

    const ctx = this.ctx;
    const zoom = this.viewport.zoom;
    const gridSize = this.gridSize;

    // Calculate visible world region
    const topLeft = this.toWorldCoords(0, 0);
    const bottomRight = this.toWorldCoords(this.width, this.height);

    const startX = Math.floor(topLeft.x / gridSize) * gridSize;
    const startY = Math.floor(topLeft.y / gridSize) * gridSize;
    const endX = Math.ceil(bottomRight.x / gridSize) * gridSize;
    const endY = Math.ceil(bottomRight.y / gridSize) * gridSize;

    this.applyViewportTransform();

    if (this.gridType === 'dots') {
      ctx.fillStyle = this.gridColor;
      const dotRadius = Math.max(1, 1.5 / zoom);
      for (let x = startX; x <= endX; x += gridSize) {
        for (let y = startY; y <= endY; y += gridSize) {
          ctx.beginPath();
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (this.gridType === 'lines') {
      ctx.strokeStyle = this.gridColor;
      ctx.lineWidth = 0.5 / zoom;
      ctx.beginPath();
      for (let x = startX; x <= endX; x += gridSize) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
      for (let y = startY; y <= endY; y += gridSize) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
      ctx.stroke();
    }
  }

  destroy() {
    if (this._animationFrameId) {
      cancelAnimationFrame(this._animationFrameId);
    }
    window.removeEventListener('resize', this._resize);
  }
}
