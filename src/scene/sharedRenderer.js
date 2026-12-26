import * as THREE from 'three';

let sharedRenderer = null;
const sharedAssetsByTier = new Map();
let activeSlotId = null;
const contextLostListeners = new Set();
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

// Carga 250,000 puntos reales en escritorio (hd) y 34,000 en movil (sd) sin duplicar descargas
export function loadTlaquepaqueAssets(isMobile = false) {
  const tier = isMobile ? 'sd' : 'hd';
  if (!sharedAssetsByTier.has(tier)) {
    const promise = fetch('./data/tlaquepaque-meta.json')
      .then(async (metaRes) => {
        if (!metaRes.ok) {
          throw new Error('No se pudieron cargar los metadatos de la nube.');
        }
        const meta = await metaRes.json();
        const useHd = !isMobile && Boolean(meta.hd && meta.hd.archivo);
        const binUrl = useHd ? meta.hd.archivo : './data/tlaquepaque-cloud.bin';
        const binRes = await fetch(binUrl);
        if (!binRes.ok) {
          throw new Error('No se pudo cargar la nube de puntos de Tlaquepaque.');
        }
        const buffer = await binRes.arrayBuffer();
        return { buffer, meta, isHd: useHd };
      })
      .catch((err) => {
        sharedAssetsByTier.delete(tier);
        throw err;
      });
    sharedAssetsByTier.set(tier, promise);
  }
  return sharedAssetsByTier.get(tier);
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
