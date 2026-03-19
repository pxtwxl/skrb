import { eventBus } from '../core/EventBus.js';

/**
 * Manages tool registration, activation, and event routing.
 */
export class ToolManager {
  constructor(canvasEngine) {
    this.canvasEngine = canvasEngine;
    this.tools = {};
    this.activeTool = null;
    this.activeToolName = 'select';

    this._isPanning = false;
    this._panStart = null;
    this._spaceDown = false;

    this._setupEvents();
  }

  register(name, tool) {
    this.tools[name] = tool;
  }

  setActiveTool(name) {
    if (this.activeTool && this.activeTool.onDeactivate) {
      this.activeTool.onDeactivate();
    }
    this.activeToolName = name;
    this.activeTool = this.tools[name];
    if (this.activeTool && this.activeTool.onActivate) {
      this.activeTool.onActivate();
    }
    this.canvasEngine.canvas.style.cursor = this.activeTool?.getCursor?.() || 'default';
    eventBus.emit('tool:change', name);
  }

  _setupEvents() {
    const canvas = this.canvasEngine.canvas;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      // Pan if Middle/Right click, Space is held, OR the 'hand' tool is active
      const isHandTool = this.activeToolName === 'hand' && e.button === 0;
      if (e.button === 1 || e.button === 2 || (this._spaceDown && e.button === 0) || isHandTool) {
        this._isPanning = true;
        this._panStart = { x: e.clientX, y: e.clientY };
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      if (this.activeTool?.onPointerDown) {
        const world = this.canvasEngine.toWorldCoords(e.clientX, e.clientY);
        this.activeTool.onPointerDown(e, world);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (this._isPanning) {
        const dx = e.clientX - this._panStart.x;
        const dy = e.clientY - this._panStart.y;
        this.canvasEngine.panBy(dx, dy);
        this._panStart = { x: e.clientX, y: e.clientY };
        return;
      }
      if (this.activeTool?.onPointerMove) {
        const world = this.canvasEngine.toWorldCoords(e.clientX, e.clientY);
        this.activeTool.onPointerMove(e, world);
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (this._isPanning) {
        this._isPanning = false;
        canvas.style.cursor = this.activeTool?.getCursor?.() || 'default';
        return;
      }
      if (this.activeTool?.onPointerUp) {
        const world = this.canvasEngine.toWorldCoords(e.clientX, e.clientY);
        this.activeTool.onPointerUp(e, world);
      }
    });

    canvas.addEventListener('dblclick', (e) => {
      if (this.activeTool?.onDoubleClick) {
        const world = this.canvasEngine.toWorldCoords(e.clientX, e.clientY);
        this.activeTool.onDoubleClick(e, world);
      }
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.canvasEngine.zoomAtPoint(e.clientX, e.clientY, e.deltaY);
    }, { passive: false });

    // Keyboard events
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        this._spaceDown = true;
        canvas.style.cursor = 'grab';
      }
      if (this.activeTool?.onKeyDown) {
        this.activeTool.onKeyDown(e);
      }
      eventBus.emit('keydown', e);
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this._spaceDown = false;
        canvas.style.cursor = this.activeTool?.getCursor?.() || 'default';
      }
    });

    // Drag and drop images
    canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        for (const file of files) {
          if (file.type.startsWith('image/')) {
            const world = this.canvasEngine.toWorldCoords(e.clientX, e.clientY);
            eventBus.emit('image:drop', { file, worldX: world.x, worldY: world.y });
          }
        }
      }
    });
  }
}
