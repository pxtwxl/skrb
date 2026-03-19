import { createFreehand } from '../elements/Element.js';

/**
 * Pen (freehand) tool — records point stream while dragging.
 */
export class PenTool {
  constructor(appState) {
    this.app = appState;
    this._drawing = false;
    this._element = null;
  }

  getCursor() { return 'crosshair'; }

  onPointerDown(e, world) {
    this.app.selection.clear();
    this._drawing = true;
    this._element = createFreehand({
      points: [{ x: world.x, y: world.y }],
      strokeColor: this.app.currentStyle.strokeColor,
      strokeWidth: this.app.currentStyle.strokeWidth,
      opacity: this.app.currentStyle.opacity,
    });
    this.app.elements.push(this._element);
  }

  onPointerMove(e, world) {
    if (!this._drawing || !this._element) return;
    // Throttle points — only add if moved enough
    const lastP = this._element.points[this._element.points.length - 1];
    const dist = Math.hypot(world.x - lastP.x, world.y - lastP.y);
    if (dist > 2) {
      this._element.points.push({ x: world.x, y: world.y });
    }
  }

  onPointerUp(e, world) {
    if (!this._drawing) return;
    this._drawing = false;
    if (this._element.points.length < 3) {
      this.app.elements.pop();
    } else {
      this.app.pushHistory();
    }
    this._element = null;
    // Don't switch back to select for pen — user may want to keep drawing
  }

  onKeyDown(e) {}
}
