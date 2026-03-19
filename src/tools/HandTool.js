/**
 * Hand tool for panning across the canvas.
 * The actual panning logic (mouse drag) is intercepted and handled by ToolManager.js,
 * so this class just provides the correct cursor and empty hooks.
 */
export class HandTool {
  constructor(appState) {
    this.app = appState;
  }

  getCursor() {
    return 'grab';
  }

  onPointerDown(e, world) {}
  onPointerMove(e, world) {}
  onPointerUp(e, world) {}
  onDoubleClick(e, world) {}
  onKeyDown(e) {}
}
