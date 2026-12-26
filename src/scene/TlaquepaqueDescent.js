import * as THREE from 'three';
import {
  activateSharedSlot,
  isSharedSlotActive,
  registerSharedSlot,
  unregisterSharedSlot,
} from './sharedRenderer';
import { VIRIDIS_GLSL } from './viridisGlsl';

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createTlaquepaqueDescent({
  container,
  buffer,
  meta,
  isHd,
  isMobile,
  onReady,
  onContextLost,
  onDetectionsFrame,
  onReticleFrame,
}) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090b);
  scene.fog = new THREE.FogExp2(0x07090b, 0.0034);

  const overlayScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.5, 340);

  // Usa los 250,000 puntos reales en escritorio y conserva los 34,000 en movil
  const spec = isHd && meta.hd ? meta.hd : meta;
  const pointCount = spec.puntos;
  const stride = spec.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colRgb = new Float32Array(pointCount * 3);
  const pointSafe = new Uint8Array(pointCount);

  const [minX, maxX] = spec.bounds.x;
  const [minY, maxY] = spec.bounds.y;
  const [minZ, maxZ] = spec.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  // Malla espacial XZ (1.2 m) para raycasting rapido; muestreo 1:3 en 250k para mantener <0.1 ms
  const cellSize = 1.2;
  const spatialGrid = new Map();
  const gridStride = pointCount > 80000 ? 3 : 1;

  for (let i = 0; i < pointCount; i += 1) {
    const off = i * stride;
    const x = minX + (view.getUint16(off, true) / 65535) * spanX;
    const y = minY + (view.getUint16(off + 2, true) / 65535) * spanY;
    const z = minZ + (view.getUint16(off + 4, true) / 65535) * spanZ;

    const tx = x;
    const ty = z;
    const tz = -y;
    positions[i * 3] = tx;
    positions[i * 3 + 1] = ty;
    positions[i * 3 + 2] = tz;

    colRgb[i * 3] = view.getUint8(off + 6) / 255;
    colRgb[i * 3 + 1] = view.getUint8(off + 7) / 255;
    colRgb[i * 3 + 2] = view.getUint8(off + 8) / 255;

    const flags = view.getUint8(off + 9);
    const cls = flags & 3;
    const risk = ((flags >> 2) & 63) / 63;
    pointSafe[i] = cls === 0 && risk <= 0.35 ? 1 : 0;

    if (i % gridStride === 0) {
      const gx = Math.floor(tx / cellSize);
      const gz = Math.floor(tz / cellSize);
      const key = `${gx},${gz}`;
      let bucket = spatialGrid.get(key);
      if (!bucket) {
        bucket = [];
        spatialGrid.set(key, bucket);
      }
      bucket.push(i);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColRgb', new THREE.BufferAttribute(colRgb, 3));

  // Plano del suelo ajustado por SVD; escala Viridis fija de 0 a 4 m (todo >= 4 m en amarillo)
  const planeNorm = meta.plano_suelo_three?.normal || [0, 1, 0];
  const planeOff = meta.plano_suelo_three?.offset ?? 0;

  // Caja envolvente robusta (percentiles 2-98) para centrar sin sesgo por puntos aislados
  const robCenter = meta.bbox_robusta_three?.centro || [-1.31, 7.74, -0.5];
  const robSize = meta.bbox_robusta_three?.tamano || [53.02, 18.33, 27.73];
  const centerX = robCenter[0];
  const centerY = robCenter[1] * 0.38;
  const centerZ = robCenter[2];

  // Puntos mas finos en 250k escritorio sin dejar huecos; mas densos en 34k movil
  const basePointSize = isHd ? 148.0 : isMobile ? 215.0 : 235.0;
  const maxPointPx = isHd ? 6.8 : 11.5;

  const uniforms = {
    uWHeight: { value: 0.0 },
    uGroundNormal: { value: new THREE.Vector3(planeNorm[0], planeNorm[1], planeNorm[2]).normalize() },
    uGroundOffset: { value: planeOff },
    uHMax: { value: 4.0 },
    uBaseSize: { value: basePointSize },
    uMaxSize: { value: maxPointPx },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColRgb;
      uniform float uWHeight;
      uniform vec3 uGroundNormal;
      uniform float uGroundOffset;
      uniform float uHMax;
      uniform float uBaseSize;
      uniform float uMaxSize;
      uniform float uPixelRatio;
      varying vec3 vColor;

      ${VIRIDIS_GLSL}

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float h = dot(position, uGroundNormal) - uGroundOffset;
        // Viridis de 0 a 4 m sobre el suelo; todo lo mas alto queda saturado en amarillo
        float hNorm = clamp(h / max(0.001, uHMax), 0.0, 1.0);
        vec3 colViridis = viridisRange(hNorm);

        vColor = mix(aColRgb, colViridis, uWHeight);

        float dist = max(2.2, -mvPosition.z);
        gl_PointSize = clamp((uBaseSize * uPixelRatio) / dist, 1.65, uMaxSize * uPixelRatio);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float shade = 1.0 - smoothstep(0.34, 0.50, d) * 0.14;
        gl_FragColor = vec4(vColor * shade, 1.0);
      }
    `,
    transparent: false,
    depthTest: true,
  });

  scene.add(new THREE.Points(geometry, material));

  // Eye-Dome Lighting (EDL) mas marcado en bordes de obstaculos (solo escritorio; apagado en movil)
  const useEdl = !isMobile;
  let edlTarget = null;
  let edlScene = null;
  let edlCamera = null;
  let edlMat = null;
  let edlQuadGeom = null;

  if (useEdl) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rtW = Math.max(1, Math.floor(width * dpr));
    const rtH = Math.max(1, Math.floor(height * dpr));
    const depthTex = new THREE.DepthTexture(rtW, rtH);
    depthTex.format = THREE.DepthFormat;
    depthTex.type = THREE.UnsignedIntType;
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;

    edlTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      depthTexture: depthTex,
    });

    edlCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    edlScene = new THREE.Scene();
    edlQuadGeom = new THREE.PlaneGeometry(2, 2);
    edlMat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: edlTarget.texture },
        tDepth: { value: depthTex },
        uResolution: { value: new THREE.Vector2(rtW, rtH) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uEdlStrength: { value: 2.75 },
        uRadius: { value: 1.7 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uEdlStrength;
        uniform float uRadius;
        varying vec2 vUv;

        float linearDepth(float d) {
          float z = d * 2.0 - 1.0;
          return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
        }

        void main() {
          vec4 base = texture2D(tColor, vUv);
          float d0 = texture2D(tDepth, vUv).r;
          if (d0 >= 0.9999) {
            gl_FragColor = base;
            return;
          }

          float z0 = log2(max(0.001, linearDepth(d0)));
          vec2 stepUv = uRadius / uResolution;
          float sum = 0.0;

          vec2 offsets[8];
          offsets[0] = vec2( 1.0,  0.0);
          offsets[1] = vec2(-1.0,  0.0);
          offsets[2] = vec2( 0.0,  1.0);
          offsets[3] = vec2( 0.0, -1.0);
          offsets[4] = vec2( 0.707,  0.707);
          offsets[5] = vec2(-0.707,  0.707);
          offsets[6] = vec2( 0.707, -0.707);
          offsets[7] = vec2(-0.707, -0.707);

          for (int i = 0; i < 8; i++) {
            float dn = texture2D(tDepth, vUv + offsets[i] * stepUv).r;
            if (dn < 0.9999) {
              float zn = log2(max(0.001, linearDepth(dn)));
              sum += max(0.0, z0 - zn);
            }
          }

          // Sombreado EDL acentuado en los bordes de obstaculos sin abrir huecos
          float shade = exp(-uEdlStrength * (sum * 0.125) * 6.5);
          gl_FragColor = vec4(base.rgb * clamp(shade, 0.28, 1.0), 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    edlScene.add(new THREE.Mesh(edlQuadGeom, edlMat));
  }

  // Mira del cursor en el momento de altura: blanco continuo ("Zona segura") o rojo discontinuo ("No segura")
  const reticleRadius = 1.25;
  const reticleGroup = new THREE.Group();
  reticleGroup.visible = false;

  const reticleHaloMat = new THREE.MeshBasicMaterial({
    color: 0x07090b,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleHaloGeom = new THREE.RingGeometry(
    reticleRadius - 0.2,
    reticleRadius + 0.2,
    64
  );
  const reticleHaloMesh = new THREE.Mesh(reticleHaloGeom, reticleHaloMat);
  reticleHaloMesh.rotation.x = -Math.PI / 2;
  reticleHaloMesh.position.y = 0.18;
  reticleGroup.add(reticleHaloMesh);

  const reticleRingUniforms = {
    uSafe: { value: 1.0 },
  };
  const reticleRingMat = new THREE.ShaderMaterial({
    uniforms: reticleRingUniforms,
    vertexShader: `
      varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uSafe;
      varying vec2 vLocal;
      void main() {
        float angle = atan(vLocal.y, vLocal.x);
        float dash = step(0.42, fract((angle / 6.2831853 + 0.5) * 16.0));
        if (uSafe < 0.5 && dash < 0.5) discard;
        vec3 col = uSafe > 0.5 ? vec3(0.98, 0.99, 0.99) : vec3(0.96, 0.28, 0.28);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleRingGeom = new THREE.RingGeometry(
    reticleRadius - 0.09,
    reticleRadius + 0.09,
    72
  );
  const reticleRingMesh = new THREE.Mesh(reticleRingGeom, reticleRingMat);
  reticleRingMesh.rotation.x = -Math.PI / 2;
  reticleRingMesh.position.y = 0.22;
  reticleGroup.add(reticleRingMesh);

  overlayScene.add(reticleGroup);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const rayHit = new THREE.Vector3();
  const samplePoint = new THREE.Vector3();
  const reticleTarget = new THREE.Vector3(centerX, 0, centerZ);
  const reticleCurrent = new THREE.Vector3(centerX, 0, centerZ);
  let reticleHasPointer = false;
  let reticleSafe = true;

  const rawDetections = Array.isArray(meta.detecciones) ? meta.detecciones : [];
  const tempVec = new THREE.Vector3();

  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = 0;
  let disposed = false;
  let renderer = null;

  function isReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function pickSurfaceLimited(clientX, clientY) {
    if (!renderer || !isSharedSlotActive('hero')) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const ray = raycaster.ray;
    let bestDistSq = Infinity;
    let bestX = 0;
    let bestY = 0;
    let bestZ = 0;
    let foundOnCloud = false;

    const visited = new Set();
    const minT = 2;
    const maxT = 150;
    const stepT = 1.6;
    const maxRayDistSq = 1.25 * 1.25;

    for (let t = minT; t <= maxT; t += stepT) {
      const rx = ray.origin.x + ray.direction.x * t;
      const ry = ray.origin.y + ray.direction.y * t;
      const rz = ray.origin.z + ray.direction.z * t;

      if (ry < minZ - 2.0 || ry > maxZ + 2.0) continue;
      if (rx < minX - 2.0 || rx > maxX + 2.0 || rz < -maxY - 2.0 || rz > -minY + 2.0) continue;

      const gx = Math.floor(rx / cellSize);
      const gz = Math.floor(rz / cellSize);
      const key = `${gx},${gz}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const bucket = spatialGrid.get(key);
      if (!bucket) continue;

      for (let b = 0; b < bucket.length; b += 1) {
        const idx = bucket[b];
        const px = positions[idx * 3];
        const py = positions[idx * 3 + 1];
        const pz = positions[idx * 3 + 2];
        samplePoint.set(px, py, pz);
        const dSq = ray.distanceSqToPoint(samplePoint);
        if (dSq < maxRayDistSq && dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = px;
          bestY = py;
          bestZ = pz;
          foundOnCloud = true;
        }
      }
      if (foundOnCloud && bestDistSq < 0.35) break;
    }

    if (!foundOnCloud) {
      if (!ray.intersectPlane(groundPlane, rayHit)) return;
      bestX = rayHit.x;
      bestY = 0;
      bestZ = rayHit.z;
    }

    const cgx = Math.floor(bestX / cellSize);
    const cgz = Math.floor(bestZ / cellSize);
    const rSq = reticleRadius * reticleRadius;
    let totalInRadius = 0;
    let unsafeInRadius = 0;
    let sumY = 0;

    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const bucket = spatialGrid.get(`${cgx + dx},${cgz + dz}`);
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b += 1) {
          const idx = bucket[b];
          const px = positions[idx * 3];
          const pz = positions[idx * 3 + 2];
          const ddx = px - bestX;
          const ddz = pz - bestZ;
          if (ddx * ddx + ddz * ddz <= rSq) {
            totalInRadius += 1;
            sumY += positions[idx * 3 + 1];
            if (pointSafe[idx] === 0) {
              unsafeInRadius += 1;
            }
          }
        }
      }
    }

    const minPts = isMobile ? 4 : 10;
    const isSafe = totalInRadius >= minPts && unsafeInRadius === 0;
    const surfaceY = totalInRadius > 0 ? sumY / totalInRadius : bestY;

    reticleTarget.set(bestX, surfaceY, bestZ);
    if (!reticleHasPointer || isReducedMotion()) {
      reticleCurrent.copy(reticleTarget);
    }
    reticleHasPointer = true;
    reticleSafe = isSafe;
    reticleRingUniforms.uSafe.value = isSafe ? 1.0 : 0.0;

    scheduleFrame();
  }

  function computeSweepDistances() {
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const halfTanV = Math.tan(vFovRad / 2);
    const aspect = Math.max(0.45, camera.aspect);
    const halfTanH = halfTanV * aspect;

    // Cenital exacta: encuadra la nube completa centrada en su caja envolvente robusta
    const halfW = robSize[0] * 0.54;
    const halfD = robSize[2] * 0.56;
    const zenithH = halfW / halfTanH;
    const zenithV = halfD / halfTanV;

    if (aspect < 0.85) {
      const zDist = Math.min(84, Math.max(62, zenithH * 0.52));
      return { zenithDist: zDist, sweepDist: zDist * 0.84 };
    }
    const zDist = Math.max(48, Math.min(62, Math.max(zenithH * 0.98, zenithV * 1.12)));
    return { zenithDist: zDist, sweepDist: zDist * 0.88 };
  }

  function emitDetections(p) {
    if (typeof onDetectionsFrame !== 'function') return;

    const active = p >= 0.18 && p <= 0.525;
    if (!active || rawDetections.length === 0) {
      onDetectionsFrame(null);
      return;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const mobileView = w < 768;
    const subset = mobileView
      ? rawDetections.filter((d) => d.movil).slice(0, 2)
      : rawDetections.slice(0, 4);
    const fadeOut = 1 - easeInOutCubic(clamp01((p - 0.46) / 0.06));

    const projected = subset.map((det, idx) => {
      const startP = mobileView ? 0.2 + idx * 0.065 : 0.19 + idx * 0.04;
      const appear = easeInOutCubic(clamp01((p - startP) / 0.055));
      const vis = appear * fadeOut;

      const [cx3, cy3, cz3] = det.xyz_three;
      const [hx, hy, hz] = det.half_size;

      let minSx = Infinity;
      let maxSx = -Infinity;
      let minSy = Infinity;
      let maxSy = -Infinity;
      let anyInFront = false;

      for (let sx = -1; sx <= 1; sx += 2) {
        for (let sy = -1; sy <= 1; sy += 2) {
          for (let sz = -1; sz <= 1; sz += 2) {
            tempVec.set(cx3 + sx * hx, cy3 + sy * hy, cz3 + sz * hz).project(camera);
            if (tempVec.z <= 1) anyInFront = true;
            const px = (tempVec.x * 0.5 + 0.5) * w;
            const py = (-tempVec.y * 0.5 + 0.5) * h;
            if (px < minSx) minSx = px;
            if (px > maxSx) maxSx = px;
            if (py < minSy) minSy = py;
            if (py > maxSy) maxSy = py;
          }
        }
      }

      tempVec.set(cx3, cy3, cz3).project(camera);
      const ax = (tempVec.x * 0.5 + 0.5) * w;
      const ay = (-tempVec.y * 0.5 + 0.5) * h;
      const bw = Math.max(26, Math.min(180, maxSx - minSx));
      const bh = Math.max(22, Math.min(130, maxSy - minSy));

      const [ox, oy] = det.offset_px || [32, -28];
      const lx = Math.max(24, Math.min(w - 138, ax + ox));
      const ly = Math.max(88, Math.min(h - 150, ay + oy));
      const inFrame = ax > 16 && ax < w - 16 && ay > 78 && ay < h - 120;

      return {
        id: det.id,
        etiqueta: det.etiqueta,
        isSafe: det.id === 'suelo_libre',
        visible: anyInFront && inFrame && vis > 0.02,
        progress: appear,
        opacity: vis,
        ax,
        ay,
        bw,
        bh,
        lx,
        ly,
      };
    });

    onDetectionsFrame(projected);
  }

  function emitReticle(reticleVisible) {
    if (typeof onReticleFrame !== 'function') return;
    if (!reticleVisible) {
      onReticleFrame(null);
      return;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    tempVec.copy(reticleCurrent).add(new THREE.Vector3(0, 0.35, 0)).project(camera);
    const sx = (tempVec.x * 0.5 + 0.5) * w;
    const sy = (-tempVec.y * 0.5 + 0.5) * h;
    onReticleFrame({
      visible: tempVec.z <= 1,
      safe: reticleSafe,
      x: Math.max(24, Math.min(w - 148, sx + 22)),
      y: Math.max(84, Math.min(h - 120, sy - 32)),
    });
  }

  function renderForProgress(p) {
    if (!renderer || !isSharedSlotActive('hero')) return;

    // 1. Empieza en vista cenital exacta (89.4 deg) centrada en la caja envolvente robusta
    // 2. Con el scroll baja a vista inclinada (32 deg) y barre girando 120 grados (0 -> -120 deg)
    const { zenithDist, sweepDist } = computeSweepDistances();
    const dropEase = easeOutQuad(clamp01(p / 0.65));
    const orbitEase = easeInOutCubic(p);

    const elevDeg = lerp(89.4, 32.0, dropEase);
    const azimDeg = lerp(0.0, -120.0, orbitEase);
    const radius = lerp(zenithDist, sweepDist, dropEase);

    const er = THREE.MathUtils.degToRad(elevDeg);
    const ar = THREE.MathUtils.degToRad(azimDeg);

    camera.position.set(
      centerX + radius * Math.cos(er) * Math.sin(ar),
      centerY + radius * Math.sin(er),
      centerZ + radius * Math.cos(er) * Math.cos(ar)
    );
    camera.lookAt(centerX, centerY, centerZ);
    camera.updateMatrixWorld();

    // Dos momentos: Color real (0) -> Altura en Viridis 0..4 m (1)
    uniforms.uWHeight.value = easeInOutCubic(clamp01((p - 0.5) / 0.12));

    const reticlePhase = p >= 0.54;
    const showReticle = reticlePhase && reticleHasPointer;
    reticleGroup.visible = showReticle;
    if (showReticle) {
      reticleGroup.position.copy(reticleCurrent);
    }

    if (useEdl && edlTarget && edlScene && edlCamera) {
      renderer.setRenderTarget(edlTarget);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      renderer.setRenderTarget(null);
      renderer.render(edlScene, edlCamera);

      if (showReticle) {
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(overlayScene, camera);
        renderer.autoClear = true;
      }
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      if (showReticle) {
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(overlayScene, camera);
        renderer.autoClear = true;
      }
    }

    emitDetections(p);
    emitReticle(showReticle);
  }

  function step() {
    rafId = 0;
    if (disposed || !isSharedSlotActive('hero')) return;

    const deltaP = targetProgress - currentProgress;
    let keepGoing = false;

    if (Math.abs(deltaP) >= 0.0006) {
      currentProgress += deltaP * 0.2;
      keepGoing = true;
    } else {
      currentProgress = targetProgress;
    }

    if (reticleHasPointer) {
      const distReticle = reticleCurrent.distanceTo(reticleTarget);
      if (isReducedMotion() || distReticle < 0.01) {
        reticleCurrent.copy(reticleTarget);
      } else {
        reticleCurrent.lerp(reticleTarget, 0.2);
        keepGoing = true;
      }
    }

    renderForProgress(currentProgress);
    if (keepGoing) {
      rafId = requestAnimationFrame(step);
    }
  }

  function scheduleFrame() {
    if (!rafId && !disposed && isSharedSlotActive('hero')) {
      rafId = requestAnimationFrame(step);
    }
  }

  function activate() {
    if (disposed) return;
    activateSharedSlot('hero');
    renderForProgress(currentProgress);
    if (Math.abs(targetProgress - currentProgress) >= 0.0006) {
      scheduleFrame();
    }
  }

  function setProgress(next) {
    targetProgress = clamp01(next);
    scheduleFrame();
  }

  function setPointer(clientX, clientY) {
    if (currentProgress < 0.54) return;
    pickSurfaceLimited(clientX, clientY);
  }

  function clearPointer() {
    reticleHasPointer = false;
    scheduleFrame();
  }

  function resize() {
    if (disposed || !isSharedSlotActive('hero')) return;
    activateSharedSlot('hero');
    renderForProgress(currentProgress);
  }

  renderer = registerSharedSlot({
    id: 'hero',
    container,
    isMobile,
    onResize: (w, h, dpr) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      uniforms.uPixelRatio.value = dpr;
      if (useEdl && edlTarget && edlMat) {
        const rtW = Math.max(1, Math.floor(w * dpr));
        const rtH = Math.max(1, Math.floor(h * dpr));
        edlTarget.setSize(rtW, rtH);
        edlMat.uniforms.uResolution.value.set(rtW, rtH);
      }
      renderForProgress(currentProgress);
    },
    onContextLost,
  });

  activateSharedSlot('hero');
  renderForProgress(0);
  if (typeof onReady === 'function') {
    onReady();
  }

  function dispose() {
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    geometry.dispose();
    material.dispose();
    reticleHaloGeom.dispose();
    reticleHaloMat.dispose();
    reticleRingGeom.dispose();
    reticleRingMat.dispose();
    if (edlTarget) edlTarget.dispose();
    if (edlQuadGeom) edlQuadGeom.dispose();
    if (edlMat) edlMat.dispose();
    unregisterSharedSlot('hero');
  }

  return {
    activate,
    setProgress,
    setPointer,
    clearPointer,
    resize,
    dispose,
    getReticleSafe: () => reticleSafe,
  };
}
