import { deepCloneElement } from '../elements/Element.js';
import { eventBus } from './EventBus.js';

/**
 * Clipboard for copy/paste/delete of elements.
 */
export class Clipboard {
  constructor() {
    this._buffer = [];
  }

  copy(elements) {
    this._buffer = elements.map(el => deepCloneElement(el));
  }

  paste(offset = 20) {
    if (this._buffer.length === 0) return [];
    const pasted = this._buffer.map(el => {
      const clone = deepCloneElement(el);
      // Offset position
      if (clone.x !== undefined) clone.x += offset;
      if (clone.y !== undefined) clone.y += offset;
      if (clone.points) {
        clone.points = clone.points.map(p => ({ x: p.x + offset, y: p.y + offset }));
      }
      return clone;
    });
    return pasted;
  }

  hasContent() {
    return this._buffer.length > 0;
  }
}
