import * as THREE from 'three';

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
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
  isMobile,
  onReady,
  onContextLost,
  onDetectionsFrame,
}) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x07090b, 1);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  container.appendChild(renderer.domElement);

  const handleContextLost = (event) => {
    event.preventDefault();
    if (typeof onContextLost === 'function') {
      onContextLost();
    }
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090b);
  scene.fog = new THREE.FogExp2(0x07090b, 0.0046);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 320);

  // Decodifica la nube real de Tlaquepaque (solo color real y suelo/obstáculos; sin elevación)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(12000, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colRgb = new Float32Array(pointCount * 3);
  const colGpf = new Float32Array(pointCount * 3);
  const sizeBoost = new Float32Array(pointCount);
  const pointSafe = new Uint8Array(pointCount);

  const [minX, maxX] = meta.bounds.x;
  const [minY, maxY] = meta.bounds.y;
  const [minZ, maxZ] = meta.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  // Malla espacial XZ (1.2 m por celda) para raycasting limitado sin recorrer toda la nube
  const cellSize = 1.2;
  const spatialGrid = new Map();

  for (let i = 0; i < pointCount; i += 1) {
    const off = i * stride;
    const x = minX + (view.getUint16(off, true) / 65535) * spanX;
    const y = minY + (view.getUint16(off + 2, true) / 65535) * spanY;
    const z = minZ + (view.getUint16(off + 4, true) / 65535) * spanZ;

    // Sistema Three.js (Y hacia arriba): (x, z, -y)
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
    const isSafe = cls === 0 && risk <= 0.35;
    pointSafe[i] = isSafe ? 1 : 0;

    if (cls === 2) {
      colGpf[i * 3] = 0.91;
      colGpf[i * 3 + 1] = 0.47;
      colGpf[i * 3 + 2] = 0.65;
      sizeBoost[i] = 1.45;
    } else if (cls === 1) {
      colGpf[i * 3] = 0.92;
      colGpf[i * 3 + 1] = 0.43;
      colGpf[i * 3 + 2] = 0.12;
      sizeBoost[i] = 1.05;
    } else {
      colGpf[i * 3] = 0.180;
      colGpf[i * 3 + 1] = 0.898;
      colGpf[i * 3 + 2] = 0.616;
      sizeBoost[i] = 0.96;
    }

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

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColRgb', new THREE.BufferAttribute(colRgb, 3));
  geometry.setAttribute('aColGpf', new THREE.BufferAttribute(colGpf, 3));
  geometry.setAttribute('aBoost', new THREE.BufferAttribute(sizeBoost, 1));

  const uniforms = {
    uWgpf: { value: 0.0 },
    uBaseSize: { value: isMobile ? 210.0 : 250.0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColRgb;
      attribute vec3 aColGpf;
      attribute float aBoost;
      uniform float uWgpf;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vColor = mix(aColRgb, aColGpf, uWgpf);
        float boost = mix(1.0, aBoost, uWgpf);
        float dist = max(2.2, -mvPosition.z);
        gl_PointSize = clamp((uBaseSize * boost * uPixelRatio) / dist, 2.0, 12.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float shade = 1.0 - smoothstep(0.30, 0.50, d) * 0.22;
        gl_FragColor = vec4(vColor * shade, 1.0);
      }
    `,
    transparent: false,
    depthTest: true,
  });

  scene.add(new THREE.Points(geometry, material));

  // Huella de aterrizaje verificada en simulación (momento 3)
  const candX = meta.candidato_xyz_m[0];
  const candY = meta.candidato_xyz_m[2];
  const candZ = -meta.candidato_xyz_m[1];

  const normalVec = new THREE.Vector3(
    meta.normal_local_xyz[0],
    meta.normal_local_xyz[2],
    -meta.normal_local_xyz[1]
  ).normalize();
  const planeQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    normalVec
  );

  const footprintGroup = new THREE.Group();
  footprintGroup.position.set(candX, candY + 0.06, candZ);
  footprintGroup.quaternion.copy(planeQuat);

  const fillMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fillGeom = new THREE.CircleGeometry(meta.radio_total_m, 72);
  const fillMesh = new THREE.Mesh(fillGeom, fillMat);
  fillMesh.rotation.x = -Math.PI / 2;
  footprintGroup.add(fillMesh);

  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const outerGeom = new THREE.RingGeometry(
    meta.radio_total_m - 0.05,
    meta.radio_total_m + 0.04,
    72
  );
  const outerMesh = new THREE.Mesh(outerGeom, outerMat);
  outerMesh.rotation.x = -Math.PI / 2;
  outerMesh.position.y = 0.015;
  footprintGroup.add(outerMesh);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xe9ecea,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerGeom = new THREE.RingGeometry(
    meta.radio_uav_m - 0.025,
    meta.radio_uav_m + 0.025,
    64
  );
  const innerMesh = new THREE.Mesh(innerGeom, innerMat);
  innerMesh.rotation.x = -Math.PI / 2;
  innerMesh.position.y = 0.025;
  footprintGroup.add(innerMesh);

  scene.add(footprintGroup);

  // Mira de aterrizaje interactiva (radio 1.2 m) en fase "suelo y obstáculos"
  const reticleRadius = 1.2;
  const reticleGroup = new THREE.Group();
  reticleGroup.visible = false;

  const reticleFillMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleFillGeom = new THREE.CircleGeometry(reticleRadius, 64);
  const reticleFillMesh = new THREE.Mesh(reticleFillGeom, reticleFillMat);
  reticleFillMesh.rotation.x = -Math.PI / 2;
  reticleFillMesh.position.y = 0.14;
  reticleGroup.add(reticleFillMesh);

  // Halo oscuro para contrastar el anillo verde sobre puntos verdes densos
  const reticleHaloMat = new THREE.MeshBasicMaterial({
    color: 0x07090b,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleHaloGeom = new THREE.RingGeometry(
    reticleRadius - 0.18,
    reticleRadius + 0.18,
    64
  );
  const reticleHaloMesh = new THREE.Mesh(reticleHaloGeom, reticleHaloMat);
  reticleHaloMesh.rotation.x = -Math.PI / 2;
  reticleHaloMesh.position.y = 0.17;
  reticleGroup.add(reticleHaloMesh);

  const reticleRingMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleRingGeom = new THREE.RingGeometry(
    reticleRadius - 0.08,
    reticleRadius + 0.07,
    64
  );
  const reticleRingMesh = new THREE.Mesh(reticleRingGeom, reticleRingMat);
  reticleRingMesh.rotation.x = -Math.PI / 2;
  reticleRingMesh.position.y = 0.2;
  reticleGroup.add(reticleRingMesh);

  const reticleCenterMat = new THREE.MeshBasicMaterial({
    color: 0xe9ecea,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reticleCenterGeom = new THREE.RingGeometry(0.11, 0.19, 32);
  const reticleCenterMesh = new THREE.Mesh(reticleCenterGeom, reticleCenterMat);
  reticleCenterMesh.rotation.x = -Math.PI / 2;
  reticleCenterMesh.position.y = 0.22;
  reticleGroup.add(reticleCenterMesh);

  scene.add(reticleGroup);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const rayHit = new THREE.Vector3();
  const samplePoint = new THREE.Vector3();
  const reticleTarget = new THREE.Vector3(candX, candY, candZ);
  const reticleCurrent = new THREE.Vector3(candX, candY, candZ);
  let reticleHasPointer = false;
  let reticleSafe = true;

  // Proyección 3D -> 2D de detecciones semánticas reales en momento "color real"
  const rawDetections = Array.isArray(meta.detecciones) ? meta.detecciones : [];
  const tempVec = new THREE.Vector3();

  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = 0;
  let disposed = false;

  function isReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function pickSurfaceLimited(clientX, clientY) {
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

    // Marcha acotada a lo largo del rayo consultando solo celdas de la malla espacial XZ
    const visited = new Set();
    const minT = 2;
    const maxT = 130;
    const stepT = 1.6;
    const maxRayDistSq = 1.15 * 1.15;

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

    // Evalúa únicamente las 3x3 celdas alrededor del punto elegido (radio 1.2 m)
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

    const minPts = isMobile ? 3 : 8;
    const isSafe = totalInRadius >= minPts && unsafeInRadius === 0;
    const surfaceY = totalInRadius > 0 ? sumY / totalInRadius : bestY;

    reticleTarget.set(bestX, surfaceY, bestZ);
    if (!reticleHasPointer || isReducedMotion()) {
      reticleCurrent.copy(reticleTarget);
    }
    reticleHasPointer = true;
    reticleSafe = isSafe;

    const hex = isSafe ? 0x2ee59d : 0xf97316;
    reticleRingMat.color.setHex(hex);
    reticleFillMat.color.setHex(hex);

    scheduleFrame();
  }

  function computeCloseRadius() {
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const halfTanV = Math.tan(vFovRad / 2);
    const footprintDiameter = meta.radio_total_m * 2;
    const widthFraction = camera.aspect < 0.85 ? 0.38 : 0.33;
    const safeAspect = Math.max(0.45, camera.aspect);
    return footprintDiameter / (2 * halfTanV * safeAspect * widthFraction);
  }

  function emitDetections(p) {
    if (typeof onDetectionsFrame !== 'function') return;

    // Activas en "color real" tras salir el titular (0.18..0.44), desaparecen antes de la mira (0.45)
    const active = p >= 0.17 && p <= 0.445;
    if (!active || rawDetections.length === 0) {
      onDetectionsFrame(null);
      return;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const mobileView = w < 768;
    const subset = mobileView ? rawDetections.filter((d) => d.movil).slice(0, 2) : rawDetections.slice(0, 4);
    const fadeOut = 1 - easeInOutCubic(clamp01((p - 0.39) / 0.055));

    const projected = subset.map((det, idx) => {
      const startP = mobileView ? 0.19 + idx * 0.065 : 0.18 + idx * 0.036;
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

      return {
        id: det.id,
        etiqueta: det.etiqueta,
        isSafe: det.id === 'suelo_libre',
        visible: anyInFront && vis > 0.02,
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

  function renderForProgress(p) {
    const closeR = computeCloseRadius();
    const startTx = camera.aspect < 0.85 ? -1.0 : -7.0;

    // 3 momentos limpios:
    // 0.00 -> 0.44: Color real (cenital -> oblicua con detecciones 3D)
    // 0.44 -> 0.74: Suelo y obstáculos (encuadre amplio para mira interactiva 1.2 m)
    // 0.74 -> 1.00: Huella de aterrizaje (acercamiento final ~1/3 del ancho)
    let tx;
    let ty;
    let tz;
    let elevDeg;
    let azimDeg;
    let radius;

    if (p < 0.44) {
      const k = easeInOutCubic(p / 0.44);
      tx = lerp(startTx, -1.5, k);
      ty = lerp(0.5, 2.4, k);
      tz = lerp(2.0, 2.8, k);
      elevDeg = lerp(82, 34, k);
      azimDeg = lerp(0, -22, k);
      radius = lerp(camera.aspect < 0.85 ? 64 : 56, camera.aspect < 0.85 ? 52 : 44, k);
    } else if (p < 0.74) {
      const k = easeInOutCubic((p - 0.44) / 0.30);
      tx = lerp(-1.5, candX * 0.5, k);
      ty = lerp(2.4, 1.4, k);
      tz = lerp(2.8, candZ * 0.55, k);
      elevDeg = lerp(34, 38, k);
      azimDeg = lerp(-22, -10, k);
      radius = lerp(camera.aspect < 0.85 ? 52 : 44, camera.aspect < 0.85 ? 42 : 34, k);
    } else {
      const k = easeInOutCubic((p - 0.74) / 0.26);
      tx = lerp(candX * 0.5, candX, k);
      ty = lerp(1.4, candY + 0.08, k);
      tz = lerp(candZ * 0.55, candZ, k);
      elevDeg = lerp(38, 40, k);
      azimDeg = lerp(-10, -16, k);
      radius = lerp(camera.aspect < 0.85 ? 42 : 34, closeR, k);
    }

    const er = THREE.MathUtils.degToRad(elevDeg);
    const ar = THREE.MathUtils.degToRad(azimDeg);

    camera.position.set(
      tx + radius * Math.cos(er) * Math.sin(ar),
      ty + radius * Math.sin(er),
      tz + radius * Math.cos(er) * Math.cos(ar)
    );
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();

    // Transición suave entre Color real (0) -> Suelo y obstáculos (1) -> Huella (0.35)
    const gpfIn = easeInOutCubic(clamp01((p - 0.40) / 0.10));
    const gpfOut = easeInOutCubic(clamp01((p - 0.74) / 0.16));
    uniforms.uWgpf.value = gpfIn * (1 - gpfOut * 0.65);
    uniforms.uBaseSize.value = lerp(
      isMobile ? 210 : 250,
      isMobile ? 115 : 105,
      easeInOutCubic(clamp01((p - 0.70) / 0.30))
    );

    // Huella verificada (momento 3)
    const fpVis = easeInOutCubic(clamp01((p - 0.72) / 0.14));
    fillMat.opacity = fpVis * 0.26;
    outerMat.opacity = fpVis * 0.96;
    innerMat.opacity = fpVis * 0.90;
    footprintGroup.visible = fpVis > 0.01;

    // Mira interactiva (solo durante fase suelo y obstáculos: 0.45..0.74)
    const reticlePhase = p >= 0.44 && p <= 0.75;
    reticleGroup.visible = reticlePhase && reticleHasPointer;
    if (reticleGroup.visible) {
      reticleGroup.position.copy(reticleCurrent);
    }

    renderer.render(scene, camera);
    emitDetections(p);
  }

  function step() {
    rafId = 0;
    if (disposed) return;

    const deltaP = targetProgress - currentProgress;
    let keepGoing = false;

    if (Math.abs(deltaP) >= 0.0008) {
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
        reticleCurrent.lerp(reticleTarget, 0.18);
        keepGoing = true;
      }
    }

    renderForProgress(currentProgress);
    if (keepGoing) {
      rafId = requestAnimationFrame(step);
    }
  }

  function scheduleFrame() {
    if (!rafId && !disposed) {
      rafId = requestAnimationFrame(step);
    }
  }

  function setProgress(next) {
    targetProgress = clamp01(next);
    scheduleFrame();
  }

  function setPointer(clientX, clientY) {
    if (currentProgress < 0.44 || currentProgress > 0.75) return;
    pickSurfaceLimited(clientX, clientY);
  }

  function clearPointer() {
    reticleHasPointer = false;
    scheduleFrame();
  }

  function resize() {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2));
    uniforms.uPixelRatio.value = renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    renderForProgress(currentProgress);
  }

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
    fillGeom.dispose();
    fillMat.dispose();
    outerGeom.dispose();
    outerMat.dispose();
    innerGeom.dispose();
    innerMat.dispose();
    reticleHaloGeom.dispose();
    reticleHaloMat.dispose();
    reticleRingGeom.dispose();
    reticleRingMat.dispose();
    reticleFillGeom.dispose();
    reticleFillMat.dispose();
    reticleCenterGeom.dispose();
    reticleCenterMat.dispose();
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost, false);
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    setProgress,
    setPointer,
    clearPointer,
    resize,
    dispose,
    getReticleSafe: () => reticleSafe,
  };
}
