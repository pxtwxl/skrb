import { getBoundingBox } from '../elements/Element.js';
import { eventBus } from './EventBus.js';

/**
 * Selection system — hit testing, bounding boxes, resize handles, rotation.
 */
export class Selection {
  constructor() {
    this.selectedIds = new Set();
    this.handleSize = 8;
  }

  get count() { return this.selectedIds.size; }
  get isEmpty() { return this.selectedIds.size === 0; }

  select(id) {
    this.selectedIds.add(id);
    eventBus.emit('selection:change', this.getSelectedIds());
  }

  deselect(id) {
    this.selectedIds.delete(id);
    eventBus.emit('selection:change', this.getSelectedIds());
  }

  toggle(id) {
    if (this.selectedIds.has(id)) this.deselect(id);
    else this.select(id);
  }

  clear() {
    if (this.selectedIds.size === 0) return;
    this.selectedIds.clear();
    eventBus.emit('selection:change', []);
  }

  isSelected(id) {
    return this.selectedIds.has(id);
  }

  getSelectedIds() {
    return Array.from(this.selectedIds);
  }

  getSelectedElements(elements) {
    return elements.filter(el => this.selectedIds.has(el.id));
  }

  /** Hit-test a world coordinate against all elements. Returns the topmost hit element or null. */
  hitTest(worldX, worldY, elements) {
    // Iterate in reverse (topmost first)
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (this._hitTestElement(worldX, worldY, el)) {
        return el;
      }
    }
    return null;
  }

  _hitTestElement(wx, wy, el) {
    const tolerance = Math.max(el.strokeWidth / 2, 4);

    switch (el.type) {
      case 'rectangle':
      case 'image':
        return this._hitTestRect(wx, wy, el, tolerance);
      case 'ellipse':
        return this._hitTestEllipse(wx, wy, el, tolerance);
      case 'diamond':
        return this._hitTestDiamond(wx, wy, el, tolerance);
      case 'line':
      case 'arrow':
        return this._hitTestPolyline(wx, wy, el.points, tolerance);
      case 'freehand':
        return this._hitTestPolyline(wx, wy, el.points, tolerance + 4);
      case 'text': {
        const bb = getBoundingBox(el);
        return wx >= bb.x - tolerance && wx <= bb.x + bb.width + tolerance &&
               wy >= bb.y - tolerance && wy <= bb.y + bb.height + tolerance;
      }
      default:
        return false;
    }
  }

  _hitTestRect(wx, wy, el, tol) {
    const x = Math.min(el.x, el.x + el.width);
    const y = Math.min(el.y, el.y + el.height);
    const w = Math.abs(el.width);
    const h = Math.abs(el.height);

    // If filled, check inside
    if (el.fillColor && el.fillColor !== 'transparent') {
      return wx >= x - tol && wx <= x + w + tol && wy >= y - tol && wy <= y + h + tol;
    }
    // Otherwise check edges only
    const onTop    = wy >= y - tol && wy <= y + tol && wx >= x - tol && wx <= x + w + tol;
    const onBottom = wy >= y + h - tol && wy <= y + h + tol && wx >= x - tol && wx <= x + w + tol;
    const onLeft   = wx >= x - tol && wx <= x + tol && wy >= y - tol && wy <= y + h + tol;
    const onRight  = wx >= x + w - tol && wx <= x + w + tol && wy >= y - tol && wy <= y + h + tol;
    return onTop || onBottom || onLeft || onRight;
  }

  _hitTestEllipse(wx, wy, el, tol) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const rx = Math.abs(el.width) / 2;
    const ry = Math.abs(el.height) / 2;
    if (rx === 0 || ry === 0) return false;
    const dx = wx - cx;
    const dy = wy - cy;
    const dist = (dx * dx) / ((rx + tol) * (rx + tol)) + (dy * dy) / ((ry + tol) * (ry + tol));

    if (el.fillColor && el.fillColor !== 'transparent') return dist <= 1;
    const distInner = (dx * dx) / (Math.max(0, rx - tol) ** 2 || 1) + (dy * dy) / (Math.max(0, ry - tol) ** 2 || 1);
    return dist <= 1 && distInner >= 1;
  }

  _hitTestDiamond(wx, wy, el, tol) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const hw = Math.abs(el.width) / 2 + tol;
    const hh = Math.abs(el.height) / 2 + tol;
    if (hw === 0 || hh === 0) return false;
    const d = Math.abs(wx - cx) / hw + Math.abs(wy - cy) / hh;
    if (el.fillColor && el.fillColor !== 'transparent') return d <= 1;
    const hwI = Math.max(0, Math.abs(el.width) / 2 - tol);
    const hhI = Math.max(0, Math.abs(el.height) / 2 - tol);
    const dI = (hwI === 0 || hhI === 0) ? 2 : Math.abs(wx - cx) / hwI + Math.abs(wy - cy) / hhI;
    return d <= 1 && dI >= 1;
  }

  _hitTestPolyline(wx, wy, points, tol) {
    if (!points || points.length < 2) return false;
    for (let i = 1; i < points.length; i++) {
      const d = distToSegment(wx, wy, points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
      if (d <= tol) return true;
    }
    return false;
  }

  /** Get the resize handle under the cursor, or null. Returns handle index 0-7 (corners, then edges), or 'rotate'. */
  getHandleAtPoint(worldX, worldY, el, zoom) {
    const bb = getBoundingBox(el);
    const hs = this.handleSize / zoom;
    const handles = this._getHandlePositions(bb);
    for (let i = 0; i < handles.length; i++) {
      const h = handles[i];
      if (Math.abs(worldX - h.x) <= hs && Math.abs(worldY - h.y) <= hs) {
        return i;
      }
    }
    // Rotation handle
    const rotHandle = { x: bb.x + bb.width / 2, y: bb.y - 25 / zoom };
    if (Math.abs(worldX - rotHandle.x) <= hs * 1.5 && Math.abs(worldY - rotHandle.y) <= hs * 1.5) {
      return 'rotate';
    }
    return null;
  }

  _getHandlePositions(bb) {
    const { x, y, width: w, height: h } = bb;
    return [
      { x: x,     y: y },         // 0: top-left
      { x: x + w, y: y },         // 1: top-right
      { x: x + w, y: y + h },     // 2: bottom-right
      { x: x,     y: y + h },     // 3: bottom-left
      { x: x + w / 2, y: y },     // 4: top-center
      { x: x + w, y: y + h / 2 }, // 5: right-center
      { x: x + w / 2, y: y + h }, // 6: bottom-center
      { x: x, y: y + h / 2 },     // 7: left-center
    ];
  }

  /** Render selection overlays for selected elements */
  renderSelectionOverlay(ctx, elements, zoom) {
    const selected = elements.filter(el => this.selectedIds.has(el.id));
    if (selected.length === 0) return;

    const hs = this.handleSize / zoom;   // handle half-size in world coords
    ctx.save();
    ctx.strokeStyle = '#6c8aff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 1.5 / zoom;
    ctx.setLineDash([]);

    for (const el of selected) {
      const bb = getBoundingBox(el);

      // Bounding box
      ctx.strokeRect(bb.x, bb.y, bb.width, bb.height);

      // Handles
      const handles = this._getHandlePositions(bb);
      for (const h of handles) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(h.x - hs / 2, h.y - hs / 2, hs, hs);
        ctx.strokeRect(h.x - hs / 2, h.y - hs / 2, hs, hs);
      }

      // Rotation handle
      const rotX = bb.x + bb.width / 2;
      const rotY = bb.y - 25 / zoom;
      ctx.beginPath();
      ctx.moveTo(bb.x + bb.width / 2, bb.y);
      ctx.lineTo(rotX, rotY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rotX, rotY, hs * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = '#6c8aff';
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Check if a world point is inside a selection box rectangle */
  isInsideBounds(wx, wy, bounds) {
    return wx >= bounds.x && wx <= bounds.x + bounds.width &&
           wy >= bounds.y && wy <= bounds.y + bounds.height;
  }

  /** Get all elements that intersect a selection rectangle */
  getElementsInRect(elements, rect) {
    const rx = Math.min(rect.x, rect.x + rect.width);
    const ry = Math.min(rect.y, rect.y + rect.height);
    const rw = Math.abs(rect.width);
    const rh = Math.abs(rect.height);

    return elements.filter(el => {
      const bb = getBoundingBox(el);
      return !(bb.x + bb.width < rx || bb.x > rx + rw || bb.y + bb.height < ry || bb.y > ry + rh);
    });
  }
}

/* ---- Geometry Helpers ---- */

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
