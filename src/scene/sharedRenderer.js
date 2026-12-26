import * as THREE from 'three';

let sharedRenderer = null;
let sharedAssetsPromise = null;
let activeSlotId = null;
let contextLostListeners = new Set();
const slots = new Map();

function ensureRenderer(isMobile) {
  if (sharedRenderer) return sharedRenderer;

  sharedRenderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance',
  });
  sharedRenderer.setClearColor(0x07090b, 1);

  sharedRenderer.domElement.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      contextLostListeners.forEach((fn) => {
        try {
          fn();
        } catch {
          // Ignora errores individuales de listeners
        }
      });
    },
    false
  );

  return sharedRenderer;
}

export function loadTlaquepaqueAssets() {
  if (!sharedAssetsPromise) {
    sharedAssetsPromise = Promise.all([
      fetch('./data/tlaquepaque-cloud.bin'),
      fetch('./data/tlaquepaque-meta.json'),
    ])
      .then(async ([binRes, metaRes]) => {
        if (!binRes.ok || !metaRes.ok) {
          throw new Error('No se pudo cargar la nube de puntos de Tlaquepaque.');
        }
        const [buffer, meta] = await Promise.all([binRes.arrayBuffer(), metaRes.json()]);
        return { buffer, meta };
      })
      .catch((err) => {
        sharedAssetsPromise = null;
        throw err;
      });
  }
  return sharedAssetsPromise;
}

export function registerSharedSlot({ id, container, isMobile, onResize, onContextLost }) {
  const renderer = ensureRenderer(isMobile);
  if (typeof onContextLost === 'function') {
    contextLostListeners.add(onContextLost);
  }

  slots.set(id, {
    id,
    container,
    isMobile,
    onResize,
    onContextLost,
  });

  if (!activeSlotId) {
    activateSharedSlot(id);
  }

  return renderer;
}

export function activateSharedSlot(id) {
  const slot = slots.get(id);
  if (!slot || !sharedRenderer) return false;

  const canvas = sharedRenderer.domElement;
  const changed = activeSlotId !== id || canvas.parentNode !== slot.container;
  activeSlotId = id;

  if (canvas.parentNode !== slot.container && slot.container) {
    slot.container.appendChild(canvas);
  }

  const w = slot.container?.clientWidth || window.innerWidth;
  const h = slot.container?.clientHeight || window.innerHeight;
  if (w > 0 && h > 0) {
    const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
    sharedRenderer.setPixelRatio(dpr);
    sharedRenderer.setSize(w, h, false);
    if (typeof slot.onResize === 'function') {
      slot.onResize(w, h, dpr);
    }
  }

  return changed;
}

export function isSharedSlotActive(id) {
  return activeSlotId === id && Boolean(sharedRenderer);
}

export function getSharedRenderer() {
  return sharedRenderer;
}

export function unregisterSharedSlot(id) {
  const slot = slots.get(id);
  if (!slot) return;
  if (slot.onContextLost) {
    contextLostListeners.delete(slot.onContextLost);
  }
  slots.delete(id);

  if (activeSlotId === id) {
    activeSlotId = null;
    const next = slots.keys().next();
    if (!next.done) {
      activateSharedSlot(next.value);
    } else if (sharedRenderer && sharedRenderer.domElement.parentNode) {
      sharedRenderer.domElement.parentNode.removeChild(sharedRenderer.domElement);
    }
  }
}
