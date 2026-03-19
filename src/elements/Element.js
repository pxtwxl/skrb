let _idCounter = 0;

/** Generate unique element ID */
export function generateId() {
  return `el_${Date.now()}_${_idCounter++}`;
}

/**
 * Base element structure. All elements are plain objects for easy
 * serialization and cloning. Type-specific properties are merged in.
 */
export function createBaseElement(type, overrides = {}) {
  return {
    id: generateId(),
    type,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    angle: 0,        // rotation in radians
    strokeColor: '#e0e0e0',
    fillColor: 'transparent',
    strokeWidth: 2,
    strokeStyle: 'solid', // 'solid' | 'dashed' | 'dotted'
    opacity: 1,
    isSelected: false,
    ...overrides,
  };
}

/* ---- Shape Elements ---- */

export function createRectangle(overrides = {}) {
  return createBaseElement('rectangle', {
    borderRadius: 0,
    ...overrides,
  });
}

export function createEllipse(overrides = {}) {
  return createBaseElement('ellipse', overrides);
}

export function createDiamond(overrides = {}) {
  return createBaseElement('diamond', overrides);
}

/* ---- Line / Arrow ---- */

export function createLine(overrides = {}) {
  return createBaseElement('line', {
    points: [],     // [{x, y}, ...]
    ...overrides,
  });
}

export function createArrow(overrides = {}) {
  return createBaseElement('arrow', {
    points: [],
    arrowHeadSize: 14,
    ...overrides,
  });
}

/* ---- Freehand ---- */

export function createFreehand(overrides = {}) {
  return createBaseElement('freehand', {
    points: [],     // high-resolution point array
    ...overrides,
  });
}

/* ---- Text ---- */

export function createText(overrides = {}) {
  return createBaseElement('text', {
    text: '',
    fontSize: 20,
    fontFamily: 'Inter, sans-serif',
    textAlign: 'left',
    fillColor: '#e0e0e0',
    strokeColor: 'transparent',
    strokeWidth: 0,
    ...overrides,
  });
}

/* ---- Image ---- */

export function createImage(overrides = {}) {
  return createBaseElement('image', {
    imageData: null,    // HTMLImageElement or ObjectURL
    _imageEl: null,     // cached HTMLImageElement
    naturalWidth: 0,
    naturalHeight: 0,
    ...overrides,
  });
}

/* ---- Utility ---- */

export function deepCloneElement(el) {
  const clone = JSON.parse(JSON.stringify(el));
  clone.id = generateId();
  // Image elements need special handling — image object can't be JSON-serialized
  if (el.type === 'image' && el._imageEl) {
    clone._imageEl = el._imageEl;
    clone.imageData = el.imageData;
  }
  return clone;
}

export function getBoundingBox(el) {
  if (el.type === 'line' || el.type === 'arrow' || el.type === 'freehand') {
    if (!el.points || el.points.length === 0) {
      return { x: el.x, y: el.y, width: 0, height: 0 };
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of el.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }
  // Text — compute from font metrics
  if (el.type === 'text') {
    return { x: el.x, y: el.y, width: el.width || 100, height: el.height || el.fontSize * 1.4 };
  }
  return { x: el.x, y: el.y, width: el.width, height: el.height };
}
