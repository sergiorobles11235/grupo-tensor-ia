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

function viridis(t) {
  const stops = [
    [0.267, 0.005, 0.329],
    [0.283, 0.141, 0.458],
    [0.254, 0.265, 0.530],
    [0.207, 0.372, 0.553],
    [0.164, 0.471, 0.558],
    [0.128, 0.567, 0.551],
    [0.135, 0.659, 0.518],
    [0.267, 0.749, 0.441],
    [0.478, 0.821, 0.318],
    [0.741, 0.873, 0.150],
    [0.993, 0.906, 0.144],
  ];
  const u = clamp01(t) * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(u));
  const f = u - idx;
  return [
    lerp(stops[idx][0], stops[idx + 1][0], f),
    lerp(stops[idx][1], stops[idx + 1][1], f),
    lerp(stops[idx][2], stops[idx + 1][2], f),
  ];
}

function riskToRgb(r, cls) {
  if (cls === 0 && r <= 0.35) {
    // Suelo seguro en #2EE59D
    return [0.180, 0.898, 0.616];
  }
  if (r <= 0.55) {
    const k = clamp01((r - 0.35) / 0.20);
    return [0.96, 0.65 - k * 0.32, 0.08];
  }
  return [0.94, 0.24, 0.22];
}

export function createTlaquepaqueDescent({
  container,
  buffer,
  meta,
  isMobile,
  onReady,
  onContextLost,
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

  // Decodifica los 4 canales reales de Tlaquepaque (RGB, elevación Z, clase GPF, riesgo semántico)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(12000, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colRgb = new Float32Array(pointCount * 3);
  const colElev = new Float32Array(pointCount * 3);
  const colGpf = new Float32Array(pointCount * 3);
  const colRisk = new Float32Array(pointCount * 3);
  const sizeBoost = new Float32Array(pointCount);

  const [minX, maxX] = meta.bounds.x;
  const [minY, maxY] = meta.bounds.y;
  const [minZ, maxZ] = meta.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;
  const zLow = meta.z_p2_m ?? minZ;
  const zHigh = meta.z_p98_m ?? maxZ;
  const zSpan = Math.max(0.01, zHigh - zLow);

  for (let i = 0; i < pointCount; i += 1) {
    const off = i * stride;
    const x = minX + (view.getUint16(off, true) / 65535) * spanX;
    const y = minY + (view.getUint16(off + 2, true) / 65535) * spanY;
    const z = minZ + (view.getUint16(off + 4, true) / 65535) * spanZ;

    // Sistema Three.js (Y hacia arriba): (x, z, -y)
    positions[i * 3] = x;
    positions[i * 3 + 1] = z;
    positions[i * 3 + 2] = -y;

    colRgb[i * 3] = view.getUint8(off + 6) / 255;
    colRgb[i * 3 + 1] = view.getUint8(off + 7) / 255;
    colRgb[i * 3 + 2] = view.getUint8(off + 8) / 255;

    const ev = viridis((z - zLow) / zSpan);
    colElev[i * 3] = ev[0];
    colElev[i * 3 + 1] = ev[1];
    colElev[i * 3 + 2] = ev[2];

    const flags = view.getUint8(off + 9);
    const cls = flags & 3;
    const risk = ((flags >> 2) & 63) / 63;

    if (cls === 2) {
      // Irregularidades 3-sigma
      colGpf[i * 3] = 0.91;
      colGpf[i * 3 + 1] = 0.47;
      colGpf[i * 3 + 2] = 0.65;
      sizeBoost[i] = 1.45;
    } else if (cls === 1) {
      // Obstáculos elevados 3D
      colGpf[i * 3] = 0.92;
      colGpf[i * 3 + 1] = 0.43;
      colGpf[i * 3 + 2] = 0.12;
      sizeBoost[i] = 1.05;
    } else {
      // Suelo firme en verde #2EE59D
      colGpf[i * 3] = 0.180;
      colGpf[i * 3 + 1] = 0.898;
      colGpf[i * 3 + 2] = 0.616;
      sizeBoost[i] = 0.96;
    }

    const rk = riskToRgb(risk, cls);
    colRisk[i * 3] = rk[0];
    colRisk[i * 3 + 1] = rk[1];
    colRisk[i * 3 + 2] = rk[2];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColRgb', new THREE.BufferAttribute(colRgb, 3));
  geometry.setAttribute('aColElev', new THREE.BufferAttribute(colElev, 3));
  geometry.setAttribute('aColGpf', new THREE.BufferAttribute(colGpf, 3));
  geometry.setAttribute('aColRisk', new THREE.BufferAttribute(colRisk, 3));
  geometry.setAttribute('aBoost', new THREE.BufferAttribute(sizeBoost, 1));

  const uniforms = {
    uWrgb: { value: 1.0 },
    uWelev: { value: 0.0 },
    uWgpf: { value: 0.0 },
    uWrisk: { value: 0.0 },
    uBaseSize: { value: isMobile ? 210.0 : 250.0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColRgb;
      attribute vec3 aColElev;
      attribute vec3 aColGpf;
      attribute vec3 aColRisk;
      attribute float aBoost;
      uniform float uWrgb;
      uniform float uWelev;
      uniform float uWgpf;
      uniform float uWrisk;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float wSum = max(0.0001, uWrgb + uWelev + uWgpf + uWrisk);
        vColor = (aColRgb * uWrgb + aColElev * uWelev + aColGpf * uWgpf + aColRisk * uWrisk) / wSum;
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

  // Huella de aterrizaje verificada en simulación (diámetro 2.4 m con margen, dron 1.2 m)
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

  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = 0;
  let disposed = false;

  function computeCloseRadius() {
    // Acerca la cámara para que la huella de 2.4 m ocupe ~1/3 del ancho del viewport
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const halfTanV = Math.tan(vFovRad / 2);
    const footprintDiameter = meta.radio_total_m * 2;
    const widthFraction = camera.aspect < 0.85 ? 0.38 : 0.33;
    const safeAspect = Math.max(0.45, camera.aspect);
    return footprintDiameter / (2 * halfTanV * safeAspect * widthFraction);
  }

  function renderForProgress(p) {
    const closeR = computeCloseRadius();
    const startTx = camera.aspect < 0.85 ? -1.0 : -7.0;

    // 5 hitos de cámara ligados a las 4 fases + acercamiento final a la huella:
    // 0.00 -> 0.28: Reconstrucción (cenital -> oblicua)
    // 0.28 -> 0.48: Elevación (órbita lateral)
    // 0.48 -> 0.66: Suelo y obstáculos
    // 0.66 -> 0.84: Riesgo y aproximación a la plaza
    // 0.84 -> 1.00: Acercamiento final (huella ~1/3 del ancho, centrada y despejada)
    let tx;
    let ty;
    let tz;
    let elevDeg;
    let azimDeg;
    let radius;

    if (p < 0.28) {
      const k = easeInOutCubic(p / 0.28);
      tx = lerp(startTx, -2.5, k);
      ty = lerp(0.5, 2.6, k);
      tz = lerp(2.0, 2.5, k);
      elevDeg = lerp(82, 34, k);
      azimDeg = lerp(0, -24, k);
      radius = lerp(camera.aspect < 0.85 ? 64 : 56, camera.aspect < 0.85 ? 56 : 48, k);
    } else if (p < 0.48) {
      const k = easeInOutCubic((p - 0.28) / 0.20);
      tx = lerp(-2.5, -1.0, k);
      ty = lerp(2.6, 3.2, k);
      tz = lerp(2.5, 3.5, k);
      elevDeg = lerp(34, 30, k);
      azimDeg = lerp(-24, 20, k);
      radius = lerp(camera.aspect < 0.85 ? 56 : 48, camera.aspect < 0.85 ? 54 : 46, k);
    } else if (p < 0.66) {
      const k = easeInOutCubic((p - 0.48) / 0.18);
      tx = lerp(-1.0, candX * 0.45, k);
      ty = lerp(3.2, 2.0, k);
      tz = lerp(3.5, candZ * 0.52, k);
      elevDeg = lerp(30, 35, k);
      azimDeg = lerp(20, -10, k);
      radius = lerp(camera.aspect < 0.85 ? 54 : 46, camera.aspect < 0.85 ? 46 : 38, k);
    } else if (p < 0.84) {
      const k = easeInOutCubic((p - 0.66) / 0.18);
      tx = lerp(candX * 0.45, candX, k);
      ty = lerp(2.0, candY + 0.4, k);
      tz = lerp(candZ * 0.52, candZ, k);
      elevDeg = lerp(35, 36, k);
      azimDeg = lerp(-10, -22, k);
      radius = lerp(camera.aspect < 0.85 ? 46 : 38, Math.max(closeR * 2.2, 18), k);
    } else {
      const k = easeInOutCubic((p - 0.84) / 0.16);
      tx = candX;
      ty = lerp(candY + 0.4, candY + 0.08, k);
      tz = candZ;
      elevDeg = lerp(36, 40, k);
      azimDeg = lerp(-22, -16, k);
      radius = lerp(Math.max(closeR * 2.2, 18), closeR, k);
    }

    const er = THREE.MathUtils.degToRad(elevDeg);
    const ar = THREE.MathUtils.degToRad(azimDeg);

    camera.position.set(
      tx + radius * Math.cos(er) * Math.sin(ar),
      ty + radius * Math.sin(er),
      tz + radius * Math.cos(er) * Math.cos(ar)
    );
    camera.lookAt(tx, ty, tz);

    // Mezcla suave entre los 4 modos reales de color
    const tElevIn = easeInOutCubic(clamp01((p - 0.25) / 0.08));
    const tGpfIn = easeInOutCubic(clamp01((p - 0.45) / 0.08));
    const tRiskIn = easeInOutCubic(clamp01((p - 0.63) / 0.08));
    const tFinalRgb = easeInOutCubic(clamp01((p - 0.84) / 0.12));

    uniforms.uWrgb.value = (1 - tElevIn) + tFinalRgb * 0.62;
    uniforms.uWelev.value = tElevIn * (1 - tGpfIn);
    uniforms.uWgpf.value = tGpfIn * (1 - tRiskIn);
    uniforms.uWrisk.value = tRiskIn * (1 - tFinalRgb * 0.62);
    uniforms.uBaseSize.value = lerp(isMobile ? 210 : 250, isMobile ? 115 : 105, easeInOutCubic(clamp01((p - 0.72) / 0.28)));

    const fpVis = easeInOutCubic(clamp01((p - 0.74) / 0.16));
    fillMat.opacity = fpVis * 0.26;
    outerMat.opacity = fpVis * 0.96;
    innerMat.opacity = fpVis * 0.90;
    footprintGroup.visible = fpVis > 0.01;

    renderer.render(scene, camera);
  }

  function step() {
    rafId = 0;
    if (disposed) return;

    const delta = targetProgress - currentProgress;
    if (Math.abs(delta) < 0.0008) {
      currentProgress = targetProgress;
      renderForProgress(currentProgress);
      return;
    }

    currentProgress += delta * 0.18;
    renderForProgress(currentProgress);
    rafId = requestAnimationFrame(step);
  }

  function setProgress(next) {
    targetProgress = clamp01(next);
    if (!rafId && !disposed) {
      rafId = requestAnimationFrame(step);
    }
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
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost, false);
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    setProgress,
    resize,
    dispose,
  };
}
