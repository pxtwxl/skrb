import { createImage } from '../elements/Element.js';
import { eventBus } from '../core/EventBus.js';

/**
 * Image import — file input and drag & drop support.
 */
export class ImageImport {
  constructor(appState) {
    this.app = appState;
    this._input = document.getElementById('image-import-input');

    this._input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) this._loadImage(file);
      this._input.value = '';
    });

    eventBus.on('action:import-image', () => {
      this._input.click();
    });

    eventBus.on('image:drop', ({ file, worldX, worldY }) => {
      this._loadImage(file, worldX, worldY);
    });
  }

  _loadImage(file, worldX, worldY) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 400;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxSize || h > maxSize) {
          const ratio = Math.min(maxSize / w, maxSize / h);
          w *= ratio;
          h *= ratio;
        }

        const cx = worldX ?? this.app.canvasEngine.viewport.x;
        const cy = worldY ?? this.app.canvasEngine.viewport.y;

        const element = createImage({
          x: cx - w / 2,
          y: cy - h / 2,
          width: w,
          height: h,
          _imageEl: img,
          imageData: e.target.result,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        });

        this.app.elements.push(element);
        this.app.pushHistory();
        this.app.selection.clear();
        this.app.selection.select(element.id);
        this.app.toolManager.setActiveTool('select');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}
