import { CanvasEngine } from './core/Canvas.js';
import { eventBus } from './core/EventBus.js';
import { Selection } from './core/Selection.js';
import { History } from './core/History.js';
import { Clipboard } from './core/Clipboard.js';

import { renderElement } from './elements/ElementRenderer.js';

import { ToolManager } from './tools/ToolManager.js';
import { SelectTool } from './tools/SelectTool.js';
import { RectangleTool } from './tools/RectangleTool.js';
import { EllipseTool } from './tools/EllipseTool.js';
import { DiamondTool } from './tools/DiamondTool.js';
import { LineTool } from './tools/LineTool.js';
import { ArrowTool } from './tools/ArrowTool.js';
import { PenTool } from './tools/PenTool.js';
import { TextTool } from './tools/TextTool.js';
import { EraserTool } from './tools/EraserTool.js';
import { HandTool } from './tools/HandTool.js';

import { Toolbar } from './ui/Toolbar.js';
import { PropertiesPanel } from './ui/PropertiesPanel.js';
import { BoardSettings } from './ui/BoardSettings.js';
import { ZoomControls } from './ui/ZoomControls.js';

import { ImageImport } from './io/ImageImport.js';
import { Export } from './io/Export.js';

/**
 * Skrb — Main Application
 */
class App {
  constructor() {
    // Canvas engine
    this.canvasEngine = new CanvasEngine(document.getElementById('drawing-canvas'));

    // State
    this.elements = [];
    this.selection = new Selection();
    this.history = new History();
    this.clipboard = new Clipboard();

    // Current drawing style defaults
    this.currentStyle = {
      strokeColor: '#e0e0e0',
      fillColor: 'transparent',
      strokeWidth: 2,
      strokeStyle: 'solid',
      opacity: 1,
      fontSize: 20,
    };

    // Tool manager
    this.toolManager = new ToolManager(this.canvasEngine);

    // Register tools
    const selectTool = new SelectTool(this);
    this.toolManager.register('select', selectTool);
    this.toolManager.register('rectangle', new RectangleTool(this));
    this.toolManager.register('ellipse', new EllipseTool(this));
    this.toolManager.register('diamond', new DiamondTool(this));
    this.toolManager.register('line', new LineTool(this));
    this.toolManager.register('arrow', new ArrowTool(this));
    this.toolManager.register('pen', new PenTool(this));
    this.toolManager.register('text', new TextTool(this));
    this.toolManager.register('eraser', new EraserTool(this));
    this.toolManager.register('hand', new HandTool(this));
    this.toolManager.setActiveTool('select');

    // UI
    new Toolbar(document.getElementById('toolbar'));
    new PropertiesPanel(document.getElementById('properties-panel'), this);
    new BoardSettings(document.getElementById('board-settings-panel'), this);
    new ZoomControls(document.getElementById('zoom-controls'), this.canvasEngine);

    // IO
    new ImageImport(this);
    new Export(this);

    // Render callback — draw elements + selection
    this.canvasEngine.addRenderCallback((ctx, viewport) => {
      // Draw all elements
      for (const el of this.elements) {
        renderElement(ctx, el);
      }

      // Draw selection overlay
      this.selection.renderSelectionOverlay(ctx, this.elements, viewport.zoom);

      // Draw select tool overlay (box select rectangle)
      if (selectTool.renderOverlay) {
        selectTool.renderOverlay(ctx, viewport.zoom);
      }
    });

    // Push initial history state
    this.pushHistory();

    // Event listeners
    this._setupEvents();
  }

  pushHistory() {
    this.history.pushState(this.elements);
  }

  _setupEvents() {
    // Tool switching via toolbar buttons
    eventBus.on('tool:select', (toolName) => {
      this.toolManager.setActiveTool(toolName);
    });

    // Keyboard shortcuts
    eventBus.on('keydown', (e) => {
      // Don't handle if typing in input fields
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      // Tool shortcuts
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const shortcuts = {
          'v': 'select', 'r': 'rectangle', 'o': 'ellipse', 'd': 'diamond',
          'l': 'line', 'a': 'arrow', 'p': 'pen', 't': 'text', 'e': 'eraser',
          'h': 'hand'
        };
        const tool = shortcuts[e.key.toLowerCase()];
        if (tool) {
          this.toolManager.setActiveTool(tool);
          return;
        }

        // Delete selected
        if (e.key === 'Delete' || e.key === 'Backspace') {
          this._deleteSelected();
          return;
        }

        // Image import
        if (e.key === 'i' || e.key === 'I') {
          eventBus.emit('action:import-image');
          return;
        }
      }

      // Ctrl shortcuts
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          this._undo();
        } else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
          e.preventDefault();
          this._redo();
        } else if (e.key === 'c') {
          e.preventDefault();
          this._copy();
        } else if (e.key === 'v') {
          e.preventDefault();
          this._paste();
        } else if (e.key === 'a') {
          e.preventDefault();
          this._selectAll();
        }
      }
    });
  }

  _deleteSelected() {
    const ids = this.selection.getSelectedIds();
    if (ids.length === 0) return;
    this.elements = this.elements.filter(el => !ids.includes(el.id));
    this.selection.clear();
    this.pushHistory();
  }

  _undo() {
    const state = this.history.undo();
    if (state) {
      this.elements.length = 0;
      this.elements.push(...state);
      this.selection.clear();
    }
  }

  _redo() {
    const state = this.history.redo();
    if (state) {
      this.elements.length = 0;
      this.elements.push(...state);
      this.selection.clear();
    }
  }

  _copy() {
    const selected = this.selection.getSelectedElements(this.elements);
    if (selected.length > 0) {
      this.clipboard.copy(selected);
    }
  }

  _paste() {
    const pasted = this.clipboard.paste(20);
    if (pasted.length > 0) {
      this.elements.push(...pasted);
      this.selection.clear();
      for (const el of pasted) {
        this.selection.select(el.id);
      }
      this.pushHistory();
    }
  }

  _selectAll() {
    this.selection.clear();
    for (const el of this.elements) {
      this.selection.select(el.id);
    }
  }
}

// Boot the application
window.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
