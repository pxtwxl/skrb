import { createText } from '../elements/Element.js';

/**
 * Text tool — click to place a text element, opens inline textarea for editing.
 */
export class TextTool {
  constructor(appState) {
    this.app = appState;
    this._editing = false;
    this._element = null;
    this._textEditor = document.getElementById('text-editor');

    this._handleBlur = this._commitText.bind(this);
    this._handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        this._commitText();
      }
      e.stopPropagation(); // Don't let keypresses reach ToolManager
    };
  }

  getCursor() { return 'text'; }

  onPointerDown(e, world) {
    if (this._editing) {
      this._commitText();
      return;
    }

    this.app.selection.clear();

    this._element = createText({
      x: world.x, y: world.y,
      fontSize: this.app.currentStyle.fontSize || 20,
      fillColor: this.app.currentStyle.strokeColor,
      opacity: this.app.currentStyle.opacity,
      textAlign: this.app.currentStyle.textAlign || 'left',
    });

    this._editing = true;

    // Position and show the textarea overlay
    const screen = this.app.canvasEngine.toScreenCoords(world.x, world.y);
    const editor = this._textEditor;
    editor.value = '';
    editor.style.left = screen.x + 'px';
    editor.style.top = screen.y + 'px';
    editor.style.width = 'auto';
    editor.style.height = 'auto';
    editor.style.fontSize = (this._element.fontSize * this.app.canvasEngine.viewport.zoom) + 'px';
    editor.style.color = this._element.fillColor;
    editor.style.fontFamily = this._element.fontFamily;
    editor.style.textAlign = this._element.textAlign;
    editor.classList.remove('hidden');
    setTimeout(() => {
      editor.focus();
    }, 10);

    editor.addEventListener('blur', this._handleBlur);
    editor.addEventListener('keydown', this._handleKeyDown);
  }

  editElement(el, e, world) {
    if (this._editing) {
      this._commitText();
    }
    
    this._element = el;
    this._editing = true;
    
    const screen = this.app.canvasEngine.toScreenCoords(el.x, el.y);
    const editor = this._textEditor;
    editor.value = el.text;
    editor.style.left = screen.x + 'px';
    editor.style.top = screen.y + 'px';
    editor.style.width = 'auto';
    editor.style.height = 'auto';
    editor.style.fontSize = (el.fontSize * this.app.canvasEngine.viewport.zoom) + 'px';
    editor.style.color = el.fillColor || el.strokeColor;
    editor.style.fontFamily = el.fontFamily;
    editor.style.textAlign = el.textAlign || 'left';
    
    editor.classList.remove('hidden');
    setTimeout(() => {
      editor.focus();
      editor.selectionStart = editor.value.length;
    }, 10);

    editor.addEventListener('blur', this._handleBlur);
    editor.addEventListener('keydown', this._handleKeyDown);
  }

  _commitText() {
    const editor = this._textEditor;
    editor.removeEventListener('blur', this._handleBlur);
    editor.removeEventListener('keydown', this._handleKeyDown);
    editor.classList.add('hidden');

    const text = editor.value.trim();
    if (text && this._element) {
      this._element.text = text;
      this._element._measured = false; // Trigger re-measuring bounds
      if (!this.app.elements.includes(this._element)) {
        this.app.elements.push(this._element);
      }
      this.app.pushHistory();
      this.app.selection.select(this._element.id);
    } else if (!text && this._element && this.app.elements.includes(this._element)) {
      // Remove text element if text is cleared out
      this.app.elements = this.app.elements.filter(e => e !== this._element);
      this.app.pushHistory();
      this.app.selection.clear();
    }

    this._element = null;
    this._editing = false;
    this.app.toolManager.setActiveTool('select');
  }

  onPointerMove(e, world) {}
  onPointerUp(e, world) {}
  onKeyDown(e) {}

  onDeactivate() {
    if (this._editing) {
      this._commitText();
    }
  }
}
