import { getBoundingBox } from '../elements/Element.js';
import { eventBus } from '../core/EventBus.js';

/**
 * Select tool — click to select, drag to move, handles to resize/rotate,
 * shift+click for multi-select, drag in empty area for box-select.
 */
export class SelectTool {
  constructor(appState) {
    this.app = appState;
    this._dragging = false;
    this._dragType = null; // 'move' | 'resize' | 'rotate' | 'boxselect'
    this._startWorld = null;
    this._startPositions = null;
    this._resizeHandle = null;
    this._boxSelectRect = null;
  }

  getCursor() { return 'default'; }

  onPointerDown(e, world) {
    const { selection, elements, canvasEngine } = this.app;

    // Check if clicking on a resize/rotate handle of a selected element
    const selectedEls = selection.getSelectedElements(elements);
    if (selectedEls.length === 1) {
      const handle = selection.getHandleAtPoint(world.x, world.y, selectedEls[0], canvasEngine.viewport.zoom);
      if (handle !== null) {
        this._dragging = true;
        this._startWorld = { ...world };
        if (handle === 'rotate') {
          this._dragType = 'rotate';
          const bb = getBoundingBox(selectedEls[0]);
          this._rotateCenterX = bb.x + bb.width / 2;
          this._rotateCenterY = bb.y + bb.height / 2;
          this._rotateStartAngle = selectedEls[0].angle || 0;
        } else {
          this._dragType = 'resize';
          this._resizeHandle = handle;
          this._startBB = getBoundingBox(selectedEls[0]);
          this._startElPos = { 
            x: selectedEls[0].x, y: selectedEls[0].y, 
            width: selectedEls[0].width, height: selectedEls[0].height,
            fontSize: selectedEls[0].fontSize // Store font size for text scaling
          };
        }
        return;
      }
    }

    // Hit test
    const hit = selection.hitTest(world.x, world.y, elements);

    if (hit) {
      if (e.shiftKey) {
        selection.toggle(hit.id);
      } else if (!selection.isSelected(hit.id)) {
        selection.clear();
        selection.select(hit.id);
      }
      this._dragging = true;
      this._dragType = 'move';
      this._startWorld = { ...world };
      // Remember start positions
      const selected = selection.getSelectedElements(elements);
      this._startPositions = selected.map(el => ({
        id: el.id,
        x: el.x, y: el.y,
        points: el.points ? el.points.map(p => ({ ...p })) : null,
      }));
    } else {
      if (!e.shiftKey) selection.clear();
      // Start box select
      this._dragging = true;
      this._dragType = 'boxselect';
      this._startWorld = { ...world };
      this._boxSelectRect = { x: world.x, y: world.y, width: 0, height: 0 };
    }
  }

  onPointerMove(e, world) {
    if (!this._dragging) return;

    const { selection, elements } = this.app;

    if (this._dragType === 'move') {
      const dx = world.x - this._startWorld.x;
      const dy = world.y - this._startWorld.y;
      const selected = selection.getSelectedElements(elements);
      for (const el of selected) {
        const startPos = this._startPositions.find(p => p.id === el.id);
        if (!startPos) continue;
        if (el.type === 'line' || el.type === 'arrow' || el.type === 'freehand') {
          el.points = startPos.points.map(p => ({ x: p.x + dx, y: p.y + dy }));
        } else {
          el.x = startPos.x + dx;
          el.y = startPos.y + dy;
        }
      }
    } else if (this._dragType === 'resize') {
      this._handleResize(world);
    } else if (this._dragType === 'rotate') {
      this._handleRotate(world);
    } else if (this._dragType === 'boxselect') {
      this._boxSelectRect.width = world.x - this._startWorld.x;
      this._boxSelectRect.height = world.y - this._startWorld.y;
    }
  }

  onPointerUp(e, world) {
    if (!this._dragging) return;

    if (this._dragType === 'boxselect' && this._boxSelectRect) {
      const { selection, elements } = this.app;
      const hits = selection.getElementsInRect(elements, this._boxSelectRect);
      for (const el of hits) {
        selection.select(el.id);
      }
      this._boxSelectRect = null;
    }

    if (this._dragType === 'move' || this._dragType === 'resize' || this._dragType === 'rotate') {
      this.app.pushHistory();
    }

    this._dragging = false;
    this._dragType = null;
    this._startWorld = null;
    this._startPositions = null;
  }

  _handleResize(world) {
    const { selection, elements } = this.app;
    const selected = selection.getSelectedElements(elements);
    if (selected.length !== 1) return;
    const el = selected[0];
    const h = this._resizeHandle;
    const start = this._startElPos;
    const dx = world.x - this._startWorld.x;
    const dy = world.y - this._startWorld.y;

    // Top-left=0, Top-right=1, Bottom-right=2, Bottom-left=3
    // Top-center=4, Right-center=5, Bottom-center=6, Left-center=7
    switch (h) {
      case 0: // TL
        el.x = start.x + dx; el.y = start.y + dy;
        el.width = start.width - dx; el.height = start.height - dy;
        break;
      case 1: // TR
        el.y = start.y + dy;
        el.width = start.width + dx; el.height = start.height - dy;
        break;
      case 2: // BR
        el.width = start.width + dx; el.height = start.height + dy;
        break;
      case 3: // BL
        el.x = start.x + dx;
        el.width = start.width - dx; el.height = start.height + dy;
        break;
      case 4: // TC
        el.y = start.y + dy; el.height = start.height - dy;
        break;
      case 5: // RC
        el.width = start.width + dx;
        break;
      case 6: // BC
        el.height = start.height + dy;
        break;
      case 7: // LC
        el.x = start.x + dx; el.width = start.width - dx;
        break;
    }

    if (el.type === 'text' && start.fontSize) {
      let ratio = 1;
      if (h === 4 || h === 6) { // TC, BC - Scale by height
        ratio = el.height / start.height;
      } else if (h === 5 || h === 7) { // RC, LC - Scale by width
        ratio = el.width / start.width;
      } else { // Corners
        ratio = Math.max(el.width / start.width, el.height / start.height);
      }
      
      ratio = Math.max(0.1, Math.abs(ratio));
      el.fontSize = Math.max(4, start.fontSize * ratio);
      el._measured = false; // Force re-measuring text bounds on next render
    }
  }

  _handleRotate(world) {
    const { selection, elements } = this.app;
    const selected = selection.getSelectedElements(elements);
    if (selected.length !== 1) return;
    const el = selected[0];
    const startAngle = Math.atan2(this._startWorld.y - this._rotateCenterY, this._startWorld.x - this._rotateCenterX);
    const currentAngle = Math.atan2(world.y - this._rotateCenterY, world.x - this._rotateCenterX);
    el.angle = this._rotateStartAngle + (currentAngle - startAngle);
  }

  onDoubleClick(e, world) {
    const { selection, elements } = this.app;
    // Check if double-clicked on a text element
    const hit = selection.hitTest(world.x, world.y, elements);
    if (hit && hit.type === 'text') {
      selection.clear();
      selection.select(hit.id);
      
      // Activate Text tool and tell it to edit this element
      this.app.toolManager.setActiveTool('text');
      if (this.app.toolManager.activeTool.editElement) {
        this.app.toolManager.activeTool.editElement(hit, e, world);
      }
    }
  }

  onKeyDown(e) {}

  /** Render box-select rectangle if active */
  renderOverlay(ctx, zoom) {
    if (this._boxSelectRect && this._dragType === 'boxselect') {
      ctx.save();
      ctx.strokeStyle = '#6c8aff';
      ctx.fillStyle = 'rgba(108, 138, 255, 0.08)';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      const r = this._boxSelectRect;
      ctx.fillRect(r.x, r.y, r.width, r.height);
      ctx.strokeRect(r.x, r.y, r.width, r.height);
      ctx.restore();
    }
  }
}
