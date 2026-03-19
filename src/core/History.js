import { eventBus } from './EventBus.js';

/**
 * Undo / Redo history using state snapshots.
 */
export class History {
  constructor(maxSize = 100) {
    this._stack = [];
    this._pointer = -1;
    this._maxSize = maxSize;
  }

  /** Push a snapshot (deep clone of elements array) */
  pushState(elements) {
    // Truncate any redo states
    this._stack = this._stack.slice(0, this._pointer + 1);

    // Snapshot — strip image elements' _imageEl (not serializable) and reattach after
    const snapshot = JSON.parse(JSON.stringify(elements, (key, val) => {
      if (key === '_imageEl') return undefined;
      return val;
    }));

    this._stack.push({ elements: snapshot, imageRefs: this._extractImageRefs(elements) });

    if (this._stack.length > this._maxSize) {
      this._stack.shift();
    }
    this._pointer = this._stack.length - 1;
    eventBus.emit('history:change', { canUndo: this.canUndo, canRedo: this.canRedo });
  }

  get canUndo() { return this._pointer > 0; }
  get canRedo() { return this._pointer < this._stack.length - 1; }

  undo() {
    if (!this.canUndo) return null;
    this._pointer--;
    eventBus.emit('history:change', { canUndo: this.canUndo, canRedo: this.canRedo });
    return this._restoreSnapshot(this._stack[this._pointer]);
  }

  redo() {
    if (!this.canRedo) return null;
    this._pointer++;
    eventBus.emit('history:change', { canUndo: this.canUndo, canRedo: this.canRedo });
    return this._restoreSnapshot(this._stack[this._pointer]);
  }

  _extractImageRefs(elements) {
    const refs = {};
    for (const el of elements) {
      if (el.type === 'image' && el._imageEl) {
        refs[el.id] = el._imageEl;
      }
    }
    return refs;
  }

  _restoreSnapshot(snapshot) {
    const elements = JSON.parse(JSON.stringify(snapshot.elements));
    // Reattach image refs
    for (const el of elements) {
      if (el.type === 'image' && snapshot.imageRefs[el.id]) {
        el._imageEl = snapshot.imageRefs[el.id];
      }
    }
    return elements;
  }
}
