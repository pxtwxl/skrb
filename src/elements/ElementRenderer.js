/**
 * Renders elements to the canvas 2D context.
 */

export function renderElement(ctx, el) {
  ctx.save();
  ctx.globalAlpha = el.opacity;

  // For text, we absolutely MUST measure width/height before rotating
  // so the center of rotation (cx, cy) is correct.
  if (el.type === 'text' && (!el._measured || el.width === undefined)) {
    measureTextElement(ctx, el);
  }

  // Apply rotation around element center
  if (el.angle && el.type !== 'freehand' && el.type !== 'line' && el.type !== 'arrow') {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate(el.angle);
    ctx.translate(-cx, -cy);
  }

  // Stroke style
  applyStrokeStyle(ctx, el);

  switch (el.type) {
    case 'rectangle': renderRectangle(ctx, el); break;
    case 'ellipse':   renderEllipse(ctx, el);   break;
    case 'diamond':   renderDiamond(ctx, el);    break;
    case 'line':      renderLine(ctx, el);       break;
    case 'arrow':     renderArrow(ctx, el);      break;
    case 'freehand':  renderFreehand(ctx, el);   break;
    case 'text':      renderText(ctx, el);       break;
    case 'image':     renderImage(ctx, el);      break;
  }

  ctx.restore();
}

function applyStrokeStyle(ctx, el) {
  ctx.strokeStyle = el.strokeColor;
  ctx.fillStyle = el.fillColor;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (el.strokeStyle === 'dashed') {
    ctx.setLineDash([el.strokeWidth * 4, el.strokeWidth * 3]);
  } else if (el.strokeStyle === 'dotted') {
    ctx.setLineDash([el.strokeWidth, el.strokeWidth * 2]);
  } else {
    ctx.setLineDash([]);
  }
}

/* ---- Shape Renderers ---- */

function renderRectangle(ctx, el) {
  const r = el.borderRadius || 0;
  ctx.beginPath();
  if (r > 0) {
    ctx.moveTo(el.x + r, el.y);
    ctx.lineTo(el.x + el.width - r, el.y);
    ctx.quadraticCurveTo(el.x + el.width, el.y, el.x + el.width, el.y + r);
    ctx.lineTo(el.x + el.width, el.y + el.height - r);
    ctx.quadraticCurveTo(el.x + el.width, el.y + el.height, el.x + el.width - r, el.y + el.height);
    ctx.lineTo(el.x + r, el.y + el.height);
    ctx.quadraticCurveTo(el.x, el.y + el.height, el.x, el.y + el.height - r);
    ctx.lineTo(el.x, el.y + r);
    ctx.quadraticCurveTo(el.x, el.y, el.x + r, el.y);
  } else {
    ctx.rect(el.x, el.y, el.width, el.height);
  }
  ctx.closePath();
  if (el.fillColor && el.fillColor !== 'transparent') ctx.fill();
  if (el.strokeWidth > 0 && el.strokeColor !== 'transparent') ctx.stroke();
}

function renderEllipse(ctx, el) {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rx = Math.abs(el.width) / 2;
  const ry = Math.abs(el.height) / 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
  if (el.fillColor && el.fillColor !== 'transparent') ctx.fill();
  if (el.strokeWidth > 0 && el.strokeColor !== 'transparent') ctx.stroke();
}

function renderDiamond(ctx, el) {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.beginPath();
  ctx.moveTo(cx, el.y);
  ctx.lineTo(el.x + el.width, cy);
  ctx.lineTo(cx, el.y + el.height);
  ctx.lineTo(el.x, cy);
  ctx.closePath();
  if (el.fillColor && el.fillColor !== 'transparent') ctx.fill();
  if (el.strokeWidth > 0 && el.strokeColor !== 'transparent') ctx.stroke();
}

function renderLine(ctx, el) {
  if (!el.points || el.points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(el.points[0].x, el.points[0].y);
  for (let i = 1; i < el.points.length; i++) {
    ctx.lineTo(el.points[i].x, el.points[i].y);
  }
  ctx.stroke();
}

function renderArrow(ctx, el) {
  if (!el.points || el.points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(el.points[0].x, el.points[0].y);
  for (let i = 1; i < el.points.length; i++) {
    ctx.lineTo(el.points[i].x, el.points[i].y);
  }
  ctx.stroke();

  // Arrowhead at last point
  const last = el.points[el.points.length - 1];
  const prev = el.points[el.points.length - 2];
  const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
  const headSize = el.arrowHeadSize || 14;

  ctx.beginPath();
  ctx.moveTo(last.x, last.y);
  ctx.lineTo(
    last.x - headSize * Math.cos(angle - Math.PI / 6),
    last.y - headSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(last.x, last.y);
  ctx.lineTo(
    last.x - headSize * Math.cos(angle + Math.PI / 6),
    last.y - headSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
}

function renderFreehand(ctx, el) {
  if (!el.points || el.points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(el.points[0].x, el.points[0].y);

  // Smooth freehand with quadratic curves
  for (let i = 1; i < el.points.length - 1; i++) {
    const midX = (el.points[i].x + el.points[i + 1].x) / 2;
    const midY = (el.points[i].y + el.points[i + 1].y) / 2;
    ctx.quadraticCurveTo(el.points[i].x, el.points[i].y, midX, midY);
  }
  // Last point
  const last = el.points[el.points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function measureTextElement(ctx, el) {
  if (!el.text) return;
  ctx.font = `${el.fontSize}px ${el.fontFamily}`;
  const lines = el.text.split('\n');
  const lineHeight = el.fontSize * 1.4;
  let maxW = 0;
  for (const line of lines) {
    const m = ctx.measureText(line);
    if (m.width > maxW) maxW = m.width;
  }
  el.width = maxW;
  el.height = lines.length * lineHeight;
  el._measured = true;
}

function renderText(ctx, el) {
  if (!el.text) return;
  ctx.font = `${el.fontSize}px ${el.fontFamily}`;
  ctx.fillStyle = el.fillColor || el.strokeColor;
  ctx.textAlign = el.textAlign || 'left';
  ctx.textBaseline = 'top';

  const lines = el.text.split('\n');
  const lineHeight = el.fontSize * 1.4;

  let drawX = el.x;
  if (el.textAlign === 'center') {
    drawX = el.x + (el.width || 0) / 2;
  } else if (el.textAlign === 'right') {
    drawX = el.x + (el.width || 0);
  }

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], drawX, el.y + i * lineHeight);
  }
}

function renderImage(ctx, el) {
  if (!el._imageEl) return;
  try {
    ctx.drawImage(el._imageEl, el.x, el.y, el.width, el.height);
  } catch (e) {
    // Image not loaded yet
  }
  // Draw border if stroke is set
  if (el.strokeWidth > 0 && el.strokeColor !== 'transparent') {
    ctx.strokeRect(el.x, el.y, el.width, el.height);
  }
}
