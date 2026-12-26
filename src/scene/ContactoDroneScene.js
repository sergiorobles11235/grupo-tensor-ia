import * as THREE from 'three';
import {
  activateSharedSlot,
  isSharedSlotActive,
  registerSharedSlot,
  unregisterSharedSlot,
} from './sharedRenderer';

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function buildDroneMesh() {
  const drone = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe9ecea,
    roughness: 0.35,
    metalness: 0.22,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x263137,
    roughness: 0.48,
    metalness: 0.62,
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xe9ecea });
  const blurDiscMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Cuerpo central
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.62), frameMat);
  chassis.position.y = 0.16;
  drone.add(chassis);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.46), bodyMat);
  canopy.position.y = 0.24;
  drone.add(canopy);

  // Indicador frontal naranja
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), accentMat);
  nose.position.set(0, 0.21, 0.33);
  drone.add(nose);

  // Tren de aterrizaje
  const skidGeom = new THREE.BoxGeometry(0.04, 0.03, 0.56);
  const strutGeom = new THREE.BoxGeometry(0.03, 0.14, 0.03);
  [-0.22, 0.22].forEach((sx) => {
    const skid = new THREE.Mesh(skidGeom, frameMat);
    skid.position.set(sx, 0.02, 0);
    drone.add(skid);
    [-0.16, 0.16].forEach((sz) => {
      const strut = new THREE.Mesh(strutGeom, frameMat);
      strut.position.set(sx, 0.09, sz);
      drone.add(strut);
    });
  });

  // 4 brazos diagonales, motores y helices
  const armGeom = new THREE.BoxGeometry(0.06, 0.045, 0.92);
  const armA = new THREE.Mesh(armGeom, frameMat);
  armA.position.y = 0.17;
  armA.rotation.y = Math.PI / 4;
  drone.add(armA);

  const armB = new THREE.Mesh(armGeom, frameMat);
  armB.position.y = 0.17;
  armB.rotation.y = -Math.PI / 4;
  drone.add(armB);

  const motorGeom = new THREE.CylinderGeometry(0.055, 0.062, 0.08, 16);
  const bladeGeom = new THREE.BoxGeometry(0.46, 0.012, 0.045);
  const hubGeom = new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12);
  const discGeom = new THREE.RingGeometry(0.06, 0.24, 24);

  const motorOffsets = [
    [-0.36, 0.22, -0.36, 1],
    [0.36, 0.22, -0.36, -1],
    [-0.36, 0.22, 0.36, -1],
    [0.36, 0.22, 0.36, 1],
  ];

  const rotors = [];
  motorOffsets.forEach(([mx, my, mz, dir]) => {
    const motor = new THREE.Mesh(motorGeom, frameMat);
    motor.position.set(mx, my - 0.02, mz);
    drone.add(motor);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(mx, my + 0.03, mz);
    rotorGroup.userData.dir = dir;

    const blade1 = new THREE.Mesh(bladeGeom, bladeMat);
    const blade2 = new THREE.Mesh(bladeGeom, bladeMat);
    blade2.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(hubGeom, accentMat);
    rotorGroup.add(blade1, blade2, hub);
    drone.add(rotorGroup);
    rotors.push(rotorGroup);

    const disc = new THREE.Mesh(discGeom, blurDiscMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(mx, my + 0.025, mz);
    drone.add(disc);
  });

  // Escala legible sobre la plaza completa de Tlaquepaque
  drone.scale.setScalar(1.65);

  return { drone, rotors, blurDiscMat };
}

function createSoftShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 5, 7, 0.92)');
  grad.addColorStop(0.55, 'rgba(3, 5, 7, 0.48)');
  grad.addColorStop(1, 'rgba(3, 5, 7, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createContactoDroneScene({
  container,
  buffer,
  meta,
  isMobile,
  onReady,
  onContextLost,
  onPhaseChange,
}) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.2, 260);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090b);
  scene.fog = new THREE.FogExp2(0x07090b, 0.0052);

  // Iluminacion para el dron 3D
  const ambientLight = new THREE.AmbientLight(0xdce6e4, 1.35);
  scene.add(ambientLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
  keyLight.position.set(10, 22, 12);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  // Decodifica la nube real de Tlaquepaque en color real (menos puntos en movil)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(11000, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const seeds = new Float32Array(pointCount);

  const [minX, maxX] = meta.bounds.x;
  const [minY, maxY] = meta.bounds.y;
  const [minZ, maxZ] = meta.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  const stepIdx = totalPoints / pointCount;
  for (let i = 0; i < pointCount; i += 1) {
    const srcIdx = Math.min(totalPoints - 1, Math.floor(i * stepIdx));
    const off = srcIdx * stride;
    const x = minX + (view.getUint16(off, true) / 65535) * spanX;
    const y = minY + (view.getUint16(off + 2, true) / 65535) * spanY;
    const z = minZ + (view.getUint16(off + 4, true) / 65535) * spanZ;

    positions[i * 3] = x;
    positions[i * 3 + 1] = z;
    positions[i * 3 + 2] = -y;

    colors[i * 3] = view.getUint8(off + 6) / 255;
    colors[i * 3 + 1] = view.getUint8(off + 7) / 255;
    colors[i * 3 + 2] = view.getUint8(off + 8) / 255;

    // Semilla determinista [0, 1) por punto para elevacion organica y constelacion tenue final
    const h = Math.sin(srcIdx * 12.9898 + 78.233) * 43758.5453;
    seeds[i] = h - Math.floor(h);
  }

  const cloudGeom = new THREE.BufferGeometry();
  cloudGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  cloudGeom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  cloudGeom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const candX = meta.candidato_xyz_m[0];
  const candY = meta.candidato_xyz_m[2];
  const candZ = -meta.candidato_xyz_m[1];

  const uniforms = {
    uCandXZ: { value: new THREE.Vector2(candX, candZ) },
    uDronePos: { value: new THREE.Vector3(candX, candY + 11.0, candZ) },
    uWashStrength: { value: 0.0 },
    uWaveRadius: { value: -2.0 },
    uWaveActive: { value: 0.0 },
    uDegrade: { value: 0.0 },
    uBaseSize: { value: isMobile ? 195.0 : 235.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };

  // Shader GPU: color real -> empuje de helices -> onda verde -> desaturacion, elevacion y desvanecimiento bordes->centro
  const cloudMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSeed;
      uniform vec2 uCandXZ;
      uniform vec3 uDronePos;
      uniform float uWashStrength;
      uniform float uWaveRadius;
      uniform float uWaveActive;
      uniform float uDegrade;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 pos = position;

        // 1. Empuje radial bajo las helices durante el descenso
        vec2 droneDelta = pos.xz - uDronePos.xz;
        float droneDist = length(droneDelta);
        float droneAlt = max(0.0, uDronePos.y - pos.y);
        float wash = uWashStrength * exp(-(droneDist * droneDist) / 7.2) * exp(-droneAlt * 0.24);
        if (droneDist > 0.04 && wash > 0.001) {
          vec2 dir = droneDelta / droneDist;
          pos.xz += dir * wash * smoothstep(0.05, 0.55, droneDist) * 1.35;
        }

        // 2. Onda expansiva verde desde la zona de aterrizaje
        float dist = length(pos.xz - uCandXZ);
        float maxR = 36.0;
        float edgeNorm = clamp(dist / maxR, 0.0, 1.0);

        // La onda barre hacia afuera; tras su paso los puntos pierden color
        float waveBand = uWaveActive * exp(-pow((dist - uWaveRadius) / 1.45, 2.0));
        float wavePassed = uWaveActive * smoothstep(uWaveRadius + 1.6, uWaveRadius - 1.2, dist);

        // 3. Degradacion de los bordes hacia el centro: pierden color, se elevan y se desvanecen
        float front = 1.08 - uDegrade * 1.24;
        float dissolve = smoothstep(front - 0.18, front + 0.16, edgeNorm + (aSeed - 0.5) * 0.14);
        float activeDissolve = clamp(max(dissolve * uDegrade, dissolve * wavePassed), 0.0, 1.0);

        // Los puntos se elevan conforme se degradan
        float rise = activeDissolve * (1.2 + aSeed * 5.6) + waveBand * 0.42;
        pos.y += rise;

        // Conserva pocos puntos tenues (~7%) en el fondo oscuro final
        float keepAmbient = step(0.925, aSeed) * (1.0 - smoothstep(10.0, 28.0, dist));
        float finalAlpha = mix(1.0, mix(0.0, 0.24, keepAmbient), activeDissolve);
        finalAlpha = clamp(finalAlpha + waveBand * 0.55, 0.0, 1.0);

        // Perdida gradual de color hacia tono frio oscuro + destello verde en el frente de onda
        float luma = dot(aColor, vec3(0.299, 0.587, 0.114));
        vec3 desat = vec3(luma * 0.58, luma * 0.66, luma * 0.72);
        float colorLoss = clamp(wavePassed * 0.75 + uDegrade * 0.65, 0.0, 1.0);
        vec3 baseCol = mix(aColor, desat, colorLoss);
        baseCol = mix(baseCol, vec3(0.18, 0.90, 0.62), clamp(waveBand * 0.9, 0.0, 0.9));

        vColor = baseCol;
        vAlpha = finalAlpha;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float distCam = max(2.2, -mvPosition.z);
        float sizeScale = mix(1.0, 0.68, activeDissolve);
        gl_PointSize = clamp((uBaseSize * sizeScale * uPixelRatio) / distCam, 1.8, 11.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.02) discard;
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float shade = 1.0 - smoothstep(0.28, 0.50, d) * 0.24;
        gl_FragColor = vec4(vColor * shade, vAlpha);
      }
    `,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });

  scene.add(new THREE.Points(cloudGeom, cloudMat));

  // Marcador de zona de aterrizaje sobre la plaza
  const padGroup = new THREE.Group();
  padGroup.position.set(candX, candY + 0.05, candZ);

  const targetFillMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const targetFillGeom = new THREE.CircleGeometry(meta.radio_total_m, 64);
  const targetFillMesh = new THREE.Mesh(targetFillGeom, targetFillMat);
  targetFillMesh.rotation.x = -Math.PI / 2;
  padGroup.add(targetFillMesh);

  const targetRingMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const targetRingGeom = new THREE.RingGeometry(
    meta.radio_total_m - 0.07,
    meta.radio_total_m + 0.05,
    64
  );
  const targetRingMesh = new THREE.Mesh(targetRingGeom, targetRingMat);
  targetRingMesh.rotation.x = -Math.PI / 2;
  targetRingMesh.position.y = 0.015;
  padGroup.add(targetRingMesh);

  // Onda verde expansiva a pantalla completa al tocar suelo
  const waveRingMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waveRingGeom = new THREE.RingGeometry(0.86, 1.0, 96);
  const waveRingMesh = new THREE.Mesh(waveRingGeom, waveRingMat);
  waveRingMesh.rotation.x = -Math.PI / 2;
  waveRingMesh.position.y = 0.05;
  padGroup.add(waveRingMesh);

  const waveTrailMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waveTrailGeom = new THREE.RingGeometry(0.68, 0.86, 96);
  const waveTrailMesh = new THREE.Mesh(waveTrailGeom, waveTrailMat);
  waveTrailMesh.rotation.x = -Math.PI / 2;
  waveTrailMesh.position.y = 0.035;
  padGroup.add(waveTrailMesh);

  scene.add(padGroup);

  // Sombra real proyectada en el suelo bajo el dron
  const shadowTex = createSoftShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const shadowGeom = new THREE.PlaneGeometry(2.6, 2.6);
  const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(candX, candY + 0.03, candZ);
  scene.add(shadowMesh);

  // Dron 3D
  const { drone, rotors, blurDiscMat } = buildDroneMesh();
  scene.add(drone);

  const lookTarget = new THREE.Vector3();
  let targetProgress = 0;
  let currentProgress = 0;
  let rotorAngle = 0;
  let rotorVelocity = 0;
  let rafId = 0;
  let disposed = false;
  let lastPhase = '';

  const renderer = registerSharedSlot({
    id: 'contacto',
    container,
    isMobile,
    onResize: (w, h, dpr) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      uniforms.uPixelRatio.value = dpr;
      renderForProgress(currentProgress);
    },
    onContextLost,
  });

  function renderForProgress(p) {
    if (disposed || !isSharedSlotActive('contacto')) return;

    // Fases sincronizadas con el scroll (tambien al subir):
    // 0.00 -> 0.42: Vista inclinada de la plaza en color real; dron marca zona y desciende con sombra
    // 0.42 -> 0.78: Al tocar, onda verde se expande por toda la pantalla y degrada bordes->centro
    // 0.78 -> 1.00: Fondo oscuro con pocos puntos tenues, dron posado y formulario limpio
    const descentT = clamp01(p / 0.42);
    const descentEase = easeInOutCubic(descentT);
    const waveT = clamp01((p - 0.42) / 0.36);
    const waveEase = easeOutCubic(waveT);
    const degradeT = clamp01((p - 0.45) / 0.37);
    const degradeEase = easeInOutCubic(degradeT);
    const settleT = clamp01((p - 0.74) / 0.22);

    // Trayectoria organica del dron hacia la huella en la plaza
    const dx = lerp(candX - 3.6, candX, descentEase);
    const dy = lerp(candY + 10.8, candY + 0.05, descentEase);
    const dz = lerp(candZ - 2.6, candZ, descentEase);
    drone.position.set(dx, dy, dz);

    const tiltEnv = Math.sin(descentT * Math.PI);
    drone.rotation.set(tiltEnv * 0.16, lerp(-0.55, 0.32, descentEase), -tiltEnv * 0.12);

    // Sombra en el suelo: se concentra y oscurece conforme baja el dron
    shadowMesh.position.set(dx, candY + 0.03, dz);
    shadowMesh.scale.setScalar(lerp(1.9, 0.85, descentEase));
    shadowMat.opacity = lerp(0.18, 0.68, descentEase) * (1 - settleT * 0.35);

    // Helices giran en el descenso y se detienen al tocar
    const spinPower = 1 - easeOutCubic(clamp01((p - 0.36) / 0.07));
    blurDiscMat.opacity = spinPower * 0.26;
    const totalAngle = descentT * 28.0 + rotorAngle;
    rotors.forEach((r) => {
      r.rotation.y = totalAngle * r.userData.dir;
    });

    // Empuje de helices en shader durante aproximacion
    const proximity = clamp01(1 - (dy - candY) / 7.2);
    uniforms.uDronePos.value.set(dx, dy, dz);
    uniforms.uWashStrength.value = proximity * spinPower;

    // Onda verde expansiva + degradacion shader bordes -> centro
    const waveRadius = waveT > 0.001 ? lerp(1.0, 32.0, waveEase) : -2.0;
    uniforms.uWaveRadius.value = waveRadius;
    uniforms.uWaveActive.value = waveT > 0.001 ? 1.0 : 0.0;
    uniforms.uDegrade.value = degradeEase;

    if (waveT > 0.001 && waveT < 0.995) {
      waveRingMesh.visible = true;
      waveTrailMesh.visible = true;
      waveRingMesh.scale.setScalar(waveRadius);
      waveTrailMesh.scale.setScalar(Math.max(0.6, waveRadius * 0.9));
      const waveAlpha = Math.sin(waveT * Math.PI);
      waveRingMat.opacity = Math.min(1, waveAlpha * 1.15);
      waveTrailMat.opacity = waveAlpha * 0.34;
    } else {
      waveRingMesh.visible = false;
      waveTrailMesh.visible = false;
    }

    // Marcador de suelo: brillante al aterrizar, luego tenue para no distraer del formulario
    targetRingMat.opacity = lerp(0.88, 0.28, settleT);
    targetFillMat.opacity = lerp(0.15, 0.05, settleT);

    // Atenua la luz del dron cuando entra el formulario para mantener alto contraste
    ambientLight.intensity = lerp(1.35, 0.72, settleT);
    keyLight.intensity = lerp(1.75, 0.82, settleT);

    // Camara inclinada en color real reconociendo la plaza -> sigue el aterrizaje -> calma final
    const camDist = lerp(
      isMobile ? 28.0 : 24.0,
      isMobile ? 16.0 : 13.5,
      easeInOutCubic(clamp01(p / 0.56))
    );
    const camElev = lerp(0.56, 0.48, descentEase);
    const camAzim = lerp(-0.34, -0.18, easeInOutCubic(clamp01(p / 0.72)));

    const focusX = lerp(candX - 1.2, candX + (isMobile ? 0.0 : 1.4), settleT);
    const focusY = lerp(dy * 0.45 + 1.4, candY + 0.6, descentEase);
    const focusZ = lerp(candZ - 2.2, candZ - 0.6, descentEase);

    camera.position.set(
      focusX + camDist * Math.cos(camElev) * Math.sin(camAzim),
      focusY + camDist * Math.sin(camElev),
      focusZ + camDist * Math.cos(camElev) * Math.cos(camAzim)
    );
    lookTarget.set(focusX, focusY, focusZ);
    camera.lookAt(lookTarget);

    let nextPhase = 'approach';
    if (p >= 0.78) {
      nextPhase = 'form';
    } else if (p >= 0.64) {
      nextPhase = 'safe';
    } else if (p >= 0.42) {
      nextPhase = 'wave';
    }
    if (nextPhase !== lastPhase) {
      lastPhase = nextPhase;
      if (typeof onPhaseChange === 'function') {
        onPhaseChange(nextPhase);
      }
    }

    renderer.render(scene, camera);
  }

  let lastTime = performance.now();
  function step(now) {
    rafId = 0;
    if (disposed || !isSharedSlotActive('contacto')) return;

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const deltaP = targetProgress - currentProgress;
    let keepGoing = false;

    if (Math.abs(deltaP) >= 0.0005) {
      currentProgress += deltaP * 0.2;
      keepGoing = true;
    } else {
      currentProgress = targetProgress;
    }

    // Inercia corta de helices solo en vuelo; cuando se detiene el scroll o aterriza, deja de renderizar
    if (currentProgress < 0.42 && rotorVelocity > 0.08) {
      rotorAngle += dt * rotorVelocity;
      rotorVelocity *= Math.pow(0.08, dt);
      keepGoing = true;
    } else {
      rotorVelocity = 0;
    }

    renderForProgress(currentProgress);
    if (keepGoing) {
      rafId = requestAnimationFrame(step);
    }
  }

  function scheduleFrame() {
    if (!rafId && !disposed && isSharedSlotActive('contacto')) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }
  }

  function activate() {
    if (disposed) return;
    activateSharedSlot('contacto');
    renderForProgress(currentProgress);
    if (Math.abs(targetProgress - currentProgress) >= 0.0005) {
      scheduleFrame();
    }
  }

  function setProgress(next) {
    const clamped = clamp01(next);
    if (Math.abs(clamped - targetProgress) < 0.0002) return;
    if (clamped < 0.42) {
      rotorVelocity = 16;
    }
    targetProgress = clamped;
    scheduleFrame();
  }

  function resize() {
    if (disposed || !isSharedSlotActive('contacto')) return;
    activateSharedSlot('contacto');
    renderForProgress(currentProgress);
  }

  if (typeof onReady === 'function') {
    onReady();
  }

  function dispose() {
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    cloudGeom.dispose();
    cloudMat.dispose();
    targetFillGeom.dispose();
    targetFillMat.dispose();
    targetRingGeom.dispose();
    targetRingMat.dispose();
    waveRingGeom.dispose();
    waveRingMat.dispose();
    waveTrailGeom.dispose();
    waveTrailMat.dispose();
    shadowGeom.dispose();
    shadowMat.dispose();
    shadowTex.dispose();
    drone.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    unregisterSharedSlot('contacto');
  }

  return {
    activate,
    setProgress,
    resize,
    dispose,
    isIdle: () => rafId === 0,
  };
}
