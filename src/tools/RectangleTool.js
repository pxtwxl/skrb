import { createRectangle } from '../elements/Element.js';

/**
 * Rectangle drawing tool — click+drag to create a rectangle.
 */
export class RectangleTool {
  constructor(appState) {
    this.app = appState;
    this._drawing = false;
    this._element = null;
    this._startWorld = null;
  }

  getCursor() { return 'crosshair'; }

  onPointerDown(e, world) {
    this.app.selection.clear();
    this._drawing = true;
    this._startWorld = { ...world };
    this._element = createRectangle({
      x: world.x, y: world.y,
      strokeColor: this.app.currentStyle.strokeColor,
      fillColor: this.app.currentStyle.fillColor,
      strokeWidth: this.app.currentStyle.strokeWidth,
      strokeStyle: this.app.currentStyle.strokeStyle,
      opacity: this.app.currentStyle.opacity,
    });
    this.app.elements.push(this._element);
  }

  onPointerMove(e, world) {
    if (!this._drawing || !this._element) return;
    this._element.width = world.x - this._startWorld.x;
    this._element.height = world.y - this._startWorld.y;
  }

  onPointerUp(e, world) {
    if (!this._drawing) return;
    this._drawing = false;
    // Remove if too small
    if (Math.abs(this._element.width) < 2 && Math.abs(this._element.height) < 2) {
      this.app.elements.pop();
    } else {
      // Normalize negative dimensions
      if (this._element.width < 0) {
        this._element.x += this._element.width;
        this._element.width = Math.abs(this._element.width);
      }
      if (this._element.height < 0) {
        this._element.y += this._element.height;
        this._element.height = Math.abs(this._element.height);
      }
      this.app.pushHistory();
      this.app.selection.select(this._element.id);
    }
    this._element = null;
    // Switch back to select tool after drawing
    this.app.toolManager.setActiveTool('select');
  }

  onKeyDown(e) {}
}
