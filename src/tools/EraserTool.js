/**
 * Eraser tool — click/drag to delete elements touched by cursor.
 */
export class EraserTool {
  constructor(appState) {
    this.app = appState;
    this._erasing = false;
    this._erasedIds = new Set();
  }

  getCursor() {
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23ff6b6b' stroke-width='2'%3E%3Crect x='3' y='3' width='18' height='18' rx='2'/%3E%3Cline x1='7' y1='7' x2='17' y2='17'/%3E%3Cline x1='17' y1='7' x2='7' y2='17'/%3E%3C/svg%3E") 12 12, auto`;
  }

  onPointerDown(e, world) {
    this._erasing = true;
    this._erasedIds.clear();
    this._tryErase(world);
  }

  onPointerMove(e, world) {
    if (!this._erasing) return;
    this._tryErase(world);
  }

  onPointerUp(e, world) {
    if (!this._erasing) return;
    this._erasing = false;
    if (this._erasedIds.size > 0) {
      this.app.pushHistory();
    }
    this._erasedIds.clear();
  }

  _tryErase(world) {
    const { selection, elements } = this.app;
    const hit = selection.hitTest(world.x, world.y, elements);
    if (hit && !this._erasedIds.has(hit.id)) {
      this._erasedIds.add(hit.id);
      selection.deselect(hit.id);
      const idx = elements.findIndex(el => el.id === hit.id);
      if (idx !== -1) {
        elements.splice(idx, 1);
      }
    }
  }

  onKeyDown(e) {}
}
