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
  scene.fog = new THREE.FogExp2(0x07090b, 0.0052);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.4, 320);

  // Decodifica la nube binaria real de Tlaquepaque (orden determinista mezclado)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(12000, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const safeMask = new Float32Array(pointCount);

  const [minX, maxX] = meta.bounds.x;
  const [minY, maxY] = meta.bounds.y;
  const [minZ, maxZ] = meta.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  for (let i = 0; i < pointCount; i += 1) {
    const off = i * stride;
    const x = minX + (view.getUint16(off, true) / 65535) * spanX;
    const y = minY + (view.getUint16(off + 2, true) / 65535) * spanY;
    const z = minZ + (view.getUint16(off + 4, true) / 65535) * spanZ;

    // Sistema Three.js (Y hacia arriba): (x, z, -y)
    positions[i * 3] = x;
    positions[i * 3 + 1] = z;
    positions[i * 3 + 2] = -y;

    colors[i * 3] = view.getUint8(off + 6) / 255;
    colors[i * 3 + 1] = view.getUint8(off + 7) / 255;
    colors[i * 3 + 2] = view.getUint8(off + 8) / 255;

    const flags = view.getUint8(off + 9);
    safeMask[i] = flags & 1 ? 1.0 : 0.0;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSafe', new THREE.BufferAttribute(safeMask, 1));

  const uniforms = {
    uSafeBlend: { value: 0.0 },
    uBaseSize: { value: isMobile ? 210.0 : 255.0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSafe;
      uniform float uSafeBlend;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        // #2EE59D reservado exclusivamente al suelo seguro verificado
        vec3 safeGreen = vec3(0.180, 0.898, 0.616);
        vec3 dimmed = aColor * mix(1.0, 0.72, uSafeBlend * (1.0 - aSafe));
        vColor = mix(dimmed, safeGreen, uSafeBlend * aSafe * 0.62);

        float dist = max(3.5, -mvPosition.z);
        gl_PointSize = clamp((uBaseSize * uPixelRatio) / dist, 2.0, 14.0);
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

  const pointCloud = new THREE.Points(geometry, material);
  scene.add(pointCloud);

  // Huella de aterrizaje verificada en simulación (radio total 1.2 m = 2.4 m diámetro)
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
  footprintGroup.position.set(candX, candY + 0.08, candZ);
  footprintGroup.quaternion.copy(planeQuat);

  const fillMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fillGeom = new THREE.CircleGeometry(meta.radio_total_m, 64);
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
    meta.radio_total_m - 0.07,
    meta.radio_total_m + 0.05,
    64
  );
  const outerMesh = new THREE.Mesh(outerGeom, outerMat);
  outerMesh.rotation.x = -Math.PI / 2;
  outerMesh.position.y = 0.02;
  footprintGroup.add(outerMesh);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xe9ecea,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerGeom = new THREE.RingGeometry(
    meta.radio_uav_m - 0.03,
    meta.radio_uav_m + 0.03,
    48
  );
  const innerMesh = new THREE.Mesh(innerGeom, innerMat);
  innerMesh.rotation.x = -Math.PI / 2;
  innerMesh.position.y = 0.03;
  footprintGroup.add(innerMesh);

  scene.add(footprintGroup);

  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = 0;
  let disposed = false;

  function renderForProgress(p) {
    // Etapa A (0 -> 0.55): de vista cenital a oblicua sobre la calle de Tlaquepaque
    const tTilt = easeInOutCubic(clamp01(p / 0.55));
    // Etapa B (0.48 -> 1.0): descenso hacia la huella verificada en la plaza
    const tDescend = easeInOutCubic(clamp01((p - 0.48) / 0.52));

    // Desplaza el encuadre ligeramente a la derecha en escritorio para equilibrar el texto izquierdo
    const startTx = isMobile ? -1.0 : -7.5;
    const midTx = isMobile ? -0.5 : -3.5;
    const endTx = isMobile ? candX : candX - 1.4;

    const tx = lerp(lerp(startTx, midTx, tTilt), endTx, tDescend);
    const ty = lerp(lerp(0.6, 2.2, tTilt), candY + 0.4, tDescend);
    const tz = lerp(lerp(2.0, 4.5, tTilt), candZ, tDescend);

    const elevDeg = lerp(lerp(82, 33, tTilt), 25, tDescend);
    const azimDeg = lerp(lerp(0, -24, tTilt), -28, tDescend);
    const radius = lerp(lerp(isMobile ? 64 : 56, isMobile ? 54 : 47, tTilt), isMobile ? 16.5 : 13.0, tDescend);

    const er = THREE.MathUtils.degToRad(elevDeg);
    const ar = THREE.MathUtils.degToRad(azimDeg);

    camera.position.set(
      tx + radius * Math.cos(er) * Math.sin(ar),
      ty + radius * Math.sin(er),
      tz + radius * Math.cos(er) * Math.cos(ar)
    );
    camera.lookAt(tx, ty, tz);

    uniforms.uSafeBlend.value = easeInOutCubic(clamp01((p - 0.18) / 0.46));
    uniforms.uBaseSize.value = lerp(isMobile ? 215 : 255, isMobile ? 175 : 205, tDescend);

    const fpVis = easeInOutCubic(clamp01((p - 0.56) / 0.28));
    fillMat.opacity = fpVis * 0.28;
    outerMat.opacity = fpVis * 0.96;
    innerMat.opacity = fpVis * 0.88;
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

    currentProgress += delta * 0.16;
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
