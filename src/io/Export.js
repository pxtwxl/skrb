import { renderElement } from '../elements/ElementRenderer.js';
import { getBoundingBox } from '../elements/Element.js';
import { eventBus } from '../core/EventBus.js';

/**
 * Export utilities — PNG and SVG export.
 */
export class Export {
  constructor(appState) {
    this.app = appState;

    eventBus.on('action:export-png', () => this.exportPNG());
    eventBus.on('action:export-svg', () => this.exportSVG());
    eventBus.on('action:export', () => this.exportPNG());
  }

  /**
   * Helper to trigger download flawlessly.
   * Uses Native File System API if available, otherwise falls back to anchor click.
   */
  async _triggerDownload(blob, filename) {
    // 1. Modern approach: Native File System API (Chrome, Edge, Opera)
    if (window.showSaveFilePicker) {
      try {
        const isPNG = filename.endsWith('.png');
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: isPNG ? 'PNG Image' : 'SVG Vector Image',
            accept: isPNG ? { 'image/png': ['.png'] } : { 'image/svg+xml': ['.svg'] },
          }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        return; // Success!
      } catch (err) {
        // If the user cancelled the save dialog, just return. 
        // Otherwise, fall through to the fallback.
        if (err.name === 'AbortError') return;
      }
    }

    // 2. Fallback approach (Firefox, Safari, or if Native API fails)
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  exportPNG() {
    const elements = this.app.elements;
    if (elements.length === 0) return;

    const { x, y, width, height } = this._getContentBounds(elements);
    const padding = 20; // Extra space around elements
    const w = width + padding * 2;
    const h = height + padding * 2;

    const offscreen = document.createElement('canvas');
    // Using 2x scale for higher resolution
    offscreen.width = w * 2;
    offscreen.height = h * 2;
    const ctx = offscreen.getContext('2d');
    ctx.scale(2, 2);

    // Background fill
    ctx.fillStyle = this.app.canvasEngine.backgroundColor;
    ctx.fillRect(0, 0, w, h);

    // Translate so the drawn content is exactly in the center of the bounding box
    ctx.translate(padding - x, padding - y);

    for (const el of elements) {
      renderElement(ctx, el);
    }

    // Export as Blob
    offscreen.toBlob((blob) => {
      if (!blob) return;
      this._triggerDownload(blob, 'Skrb-export.png');
    }, 'image/png');
  }

  exportSVG() {
    const elements = this.app.elements;
    if (elements.length === 0) return;

    const { x, y, width, height } = this._getContentBounds(elements);
    const padding = 20;
    const w = width + padding * 2;
    const h = height + padding * 2;

    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
    svgContent += `<rect width="${w}" height="${h}" fill="${this.app.canvasEngine.backgroundColor}"/>`;
    svgContent += `<g transform="translate(${padding - x}, ${padding - y})">`;

    for (const el of elements) {
      svgContent += this._elementToSVG(el);
    }

    svgContent += '</g></svg>';

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    this._triggerDownload(blob, 'Skrb-export.svg');
  }

  _getContentBounds(elements) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const el of elements) {
      const bb = getBoundingBox(el);
      let left, right, top, bottom;

      if (el.angle && el.type !== 'freehand' && el.type !== 'line' && el.type !== 'arrow') {
        const cx = el.x + bb.width / 2;
        const cy = el.y + bb.height / 2;
        const corners = [
          { x: el.x, y: el.y },
          { x: el.x + bb.width, y: el.y },
          { x: el.x, y: el.y + bb.height },
          { x: el.x + bb.width, y: el.y + bb.height }
        ];

        let rMinX = Infinity, rMinY = Infinity, rMaxX = -Infinity, rMaxY = -Infinity;
        const cos = Math.cos(el.angle);
        const sin = Math.sin(el.angle);
        for (const pt of corners) {
          const rx = cx + (pt.x - cx) * cos - (pt.y - cy) * sin;
          const ry = cy + (pt.x - cx) * sin + (pt.y - cy) * cos;
          if (rx < rMinX) rMinX = rx;
          if (ry < rMinY) rMinY = ry;
          if (rx > rMaxX) rMaxX = rx;
          if (ry > rMaxY) rMaxY = ry;
        }
        left = rMinX; right = rMaxX; top = rMinY; bottom = rMaxY;
      } else {
        left = Math.min(bb.x, bb.x + bb.width);
        right = Math.max(bb.x, bb.x + bb.width);
        top = Math.min(bb.y, bb.y + bb.height);
        bottom = Math.max(bb.y, bb.y + bb.height);
      }

      const padding = el.strokeWidth || 2;

      if (left - padding < minX) minX = left - padding;
      if (top - padding < minY) minY = top - padding;
      if (right + padding > maxX) maxX = right + padding;
      if (bottom + padding > maxY) maxY = bottom + padding;
    }

    // Fallback if elements length is 0 or all elements were invalid
    if (minX === Infinity) {
      return { x: 0, y: 0, width: 800, height: 600 };
    }

    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  _elementToSVG(el) {
    const strokeDash = el.strokeStyle === 'dashed' ? `stroke-dasharray="${el.strokeWidth * 4} ${el.strokeWidth * 3}"` :
      el.strokeStyle === 'dotted' ? `stroke-dasharray="${el.strokeWidth} ${el.strokeWidth * 2}"` : '';

    // Handle transform (rotation)
    let transformAttr = '';
    if (el.angle && el.type !== 'freehand' && el.type !== 'line' && el.type !== 'arrow') {
      const cx = el.x + (el.width || 0) / 2;
      const cy = el.y + (el.height || 0) / 2;
      const angleDeg = el.angle * (180 / Math.PI);
      transformAttr = `transform="rotate(${angleDeg} ${cx} ${cy})"`;
    }

    const common = `stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" fill="${el.fillColor}" opacity="${el.opacity}" ${strokeDash} ${transformAttr}`;

    switch (el.type) {
      case 'rectangle': {
        const x = Math.min(el.x, el.x + el.width);
        const y = Math.min(el.y, el.y + el.height);
        return `<rect x="${x}" y="${y}" width="${Math.abs(el.width)}" height="${Math.abs(el.height)}" rx="${el.borderRadius || 0}" ${common}/>`;
      }
      case 'ellipse': {
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        return `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(el.width) / 2}" ry="${Math.abs(el.height) / 2}" ${common}/>`;
      }
      case 'diamond': {
        const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
        const x = Math.min(el.x, el.x + el.width);
        const y = Math.min(el.y, el.y + el.height);
        const w = Math.abs(el.width);
        const h = Math.abs(el.height);
        return `<polygon points="${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}" ${common}/>`;
      }
      case 'line':
      case 'arrow': {
        if (!el.points || el.points.length < 2) return '';
        let d = `M ${el.points[0].x} ${el.points[0].y}`;
        for (let i = 1; i < el.points.length; i++) d += ` L ${el.points[i].x} ${el.points[i].y}`;
        let svg = `<path d="${d}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}" ${strokeDash}/>`;
        if (el.type === 'arrow' && el.points.length >= 2) {
          const last = el.points[el.points.length - 1];
          const prev = el.points[el.points.length - 2];
          const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
          const hs = el.arrowHeadSize || 14;
          const x1 = last.x - hs * Math.cos(angle - Math.PI / 6);
          const y1 = last.y - hs * Math.sin(angle - Math.PI / 6);
          const x2 = last.x - hs * Math.cos(angle + Math.PI / 6);
          const y2 = last.y - hs * Math.sin(angle + Math.PI / 6);
          svg += `<path d="M ${last.x} ${last.y} L ${x1} ${y1} M ${last.x} ${last.y} L ${x2} ${y2}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}"/>`;
        }
        return svg;
      }
      case 'freehand': {
        if (!el.points || el.points.length < 2) return '';
        let d = `M ${el.points[0].x} ${el.points[0].y}`;
        for (let i = 1; i < el.points.length; i++) d += ` L ${el.points[i].x} ${el.points[i].y}`;
        return `<path d="${d}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" opacity="${el.opacity}" stroke-linecap="round" stroke-linejoin="round" ${transformAttr}/>`;
      }
      case 'text':
        return `<text x="${el.x}" y="${el.y + el.fontSize}" font-size="${el.fontSize}" font-family="${el.fontFamily}" fill="${el.fillColor}" opacity="${el.opacity}" ${transformAttr}>${this._escapeXml(el.text)}</text>`;
      case 'image':
        if (el.imageData) {
          const x = Math.min(el.x, el.x + (el.width || 0));
          const y = Math.min(el.y, el.y + (el.height || 0));
          return `<image x="${x}" y="${y}" width="${Math.abs(el.width || 0)}" height="${Math.abs(el.height || 0)}" href="${el.imageData}" opacity="${el.opacity}" ${transformAttr}/>`;
        }
        return '';
      default:
        return '';
    }
  }

  _escapeXml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
