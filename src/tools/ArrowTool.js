import { createArrow } from '../elements/Element.js';

/**
 * Arrow tool — click+drag to create a line with an arrowhead.
 */
export class ArrowTool {
  constructor(appState) {
    this.app = appState;
    this._drawing = false;
    this._element = null;
  }

  getCursor() { return 'crosshair'; }

  onPointerDown(e, world) {
    this.app.selection.clear();
    this._drawing = true;
    this._element = createArrow({
      points: [{ x: world.x, y: world.y }, { x: world.x, y: world.y }],
      strokeColor: this.app.currentStyle.strokeColor,
      strokeWidth: this.app.currentStyle.strokeWidth,
      strokeStyle: this.app.currentStyle.strokeStyle,
      opacity: this.app.currentStyle.opacity,
    });
    this.app.elements.push(this._element);
  }

  onPointerMove(e, world) {
    if (!this._drawing || !this._element) return;
    this._element.points[1] = { x: world.x, y: world.y };
  }

  onPointerUp(e, world) {
    if (!this._drawing) return;
    this._drawing = false;
    const p = this._element.points;
    const dist = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y);
    if (dist < 2) {
      this.app.elements.pop();
    } else {
      this.app.pushHistory();
      this.app.selection.select(this._element.id);
    }
    this._element = null;
    this.app.toolManager.setActiveTool('select');
  }

  onKeyDown(e) {}
}
