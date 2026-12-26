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

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t) {
  return t * t * t;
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
    roughness: 0.34,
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

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.64), frameMat);
  chassis.position.y = 0.16;
  drone.add(chassis);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.48), bodyMat);
  canopy.position.y = 0.24;
  drone.add(canopy);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.06), accentMat);
  nose.position.set(0, 0.21, 0.34);
  drone.add(nose);

  const skidGeom = new THREE.BoxGeometry(0.04, 0.03, 0.58);
  const strutGeom = new THREE.BoxGeometry(0.03, 0.14, 0.03);
  [-0.23, 0.23].forEach((sx) => {
    const skid = new THREE.Mesh(skidGeom, frameMat);
    skid.position.set(sx, 0.02, 0);
    drone.add(skid);
    [-0.16, 0.16].forEach((sz) => {
      const strut = new THREE.Mesh(strutGeom, frameMat);
      strut.position.set(sx, 0.09, sz);
      drone.add(strut);
    });
  });

  const armGeom = new THREE.BoxGeometry(0.06, 0.045, 0.94);
  const armA = new THREE.Mesh(armGeom, frameMat);
  armA.position.y = 0.17;
  armA.rotation.y = Math.PI / 4;
  drone.add(armA);

  const armB = new THREE.Mesh(armGeom, frameMat);
  armB.position.y = 0.17;
  armB.rotation.y = -Math.PI / 4;
  drone.add(armB);

  const motorGeom = new THREE.CylinderGeometry(0.055, 0.062, 0.08, 16);
  const bladeGeom = new THREE.BoxGeometry(0.48, 0.012, 0.048);
  const hubGeom = new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12);
  const discGeom = new THREE.RingGeometry(0.06, 0.25, 24);

  const motorOffsets = [
    [-0.37, 0.22, -0.37, 1],
    [0.37, 0.22, -0.37, -1],
    [-0.37, 0.22, 0.37, -1],
    [0.37, 0.22, 0.37, 1],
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
  grad.addColorStop(0.55, 'rgba(3, 5, 7, 0.45)');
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
  onProgressVisual,
}) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.15, 260);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090b);
  scene.fog = new THREE.FogExp2(0x07090b, 0.0046);

  const ambientLight = new THREE.AmbientLight(0xdce6e4, 1.4);
  scene.add(ambientLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
  keyLight.position.set(10, 22, 14);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  // Decodifica la nube real de Tlaquepaque en Viridis (menos puntos en movil)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(11000, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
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

    const h = Math.sin(srcIdx * 12.9898 + 78.233) * 43758.5453;
    seeds[i] = h - Math.floor(h);
  }

  const cloudGeom = new THREE.BufferGeometry();
  cloudGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  cloudGeom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const candX = meta.candidato_xyz_m[0];
  const candY = meta.candidato_xyz_m[2];
  const candZ = -meta.candidato_xyz_m[1];

  const planeNorm = meta.plano_suelo_three?.normal || [0, 1, 0];
  const planeOff = meta.plano_suelo_three?.offset ?? 0;
  const hP2 = meta.altura_suelo_m?.p2 ?? -0.26;
  const hP98 = meta.altura_suelo_m?.p98 ?? 16.02;

  const uniforms = {
    uCandXZ: { value: new THREE.Vector2(candX, candZ) },
    uDronePos: { value: new THREE.Vector3(candX, candY + 10.0, candZ) },
    uGroundNormal: { value: new THREE.Vector3(planeNorm[0], planeNorm[1], planeNorm[2]).normalize() },
    uGroundOffset: { value: planeOff },
    uHp2: { value: hP2 },
    uHp98: { value: hP98 },
    uWashStrength: { value: 0.0 },
    uFade: { value: 0.0 },
    uBaseSize: { value: isMobile ? 200.0 : 245.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };

  // Shader Viridis (0.2..1.0) con empuje de helices y desvanecimiento suave hacia fondo oscuro
  const cloudMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute float aSeed;
      uniform vec2 uCandXZ;
      uniform vec3 uDronePos;
      uniform vec3 uGroundNormal;
      uniform float uGroundOffset;
      uniform float uHp2;
      uniform float uHp98;
      uniform float uWashStrength;
      uniform float uFade;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      ${VIRIDIS_GLSL}

      void main() {
        vec3 pos = position;

        // Altura real sobre el plano del suelo en Viridis (tramo 0.2..1.0)
        float h = dot(pos, uGroundNormal) - uGroundOffset;
        float hNorm = clamp((h - uHp2) / max(0.001, uHp98 - uHp2), 0.0, 1.0);
        vec3 colViridis = viridisRange(hNorm);

        // Empuje radial bajo las helices durante aterrizaje y despegue
        vec2 droneDelta = pos.xz - uDronePos.xz;
        float droneDist = length(droneDelta);
        float droneAlt = max(0.0, uDronePos.y - pos.y);
        float wash = uWashStrength * exp(-(droneDist * droneDist) / 7.5) * exp(-droneAlt * 0.25);
        if (droneDist > 0.04 && wash > 0.001) {
          vec2 dir = droneDelta / droneDist;
          pos.xz += dir * wash * smoothstep(0.05, 0.55, droneDist) * 1.25;
        }

        // Desvanecimiento gradual desde los bordes hacia el centro al aterrizar
        float dist = length(pos.xz - uCandXZ);
        float edgeNorm = clamp(dist / 36.0, 0.0, 1.0);
        float front = 1.08 - uFade * 1.25;
        float dissolve = smoothstep(front - 0.18, front + 0.16, edgeNorm + (aSeed - 0.5) * 0.14);
        float activeFade = clamp(dissolve * uFade, 0.0, 1.0);

        pos.y += activeFade * (0.9 + aSeed * 4.2);

        float keepSparse = step(0.94, aSeed) * (1.0 - smoothstep(10.0, 26.0, dist));
        vAlpha = mix(1.0, mix(0.0, 0.16, keepSparse), activeFade);

        float luma = dot(colViridis, vec3(0.299, 0.587, 0.114));
        vColor = mix(colViridis, vec3(luma * 0.55, luma * 0.65, luma * 0.72), activeFade * 0.75);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float distCam = max(2.0, -mvPosition.z);
        float sizeScale = mix(1.0, 0.72, activeFade);
        gl_PointSize = clamp((uBaseSize * sizeScale * uPixelRatio) / distCam, 1.8, 12.0);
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
        float shade = 1.0 - smoothstep(0.30, 0.50, d) * 0.2;
        gl_FragColor = vec4(vColor * shade, vAlpha);
      }
    `,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });

  scene.add(new THREE.Points(cloudGeom, cloudMat));

  // Aro de aterrizaje discreto sobre el suelo
  const padGroup = new THREE.Group();
  padGroup.position.set(candX, candY + 0.05, candZ);

  const targetRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const targetRingGeom = new THREE.RingGeometry(
    meta.radio_total_m - 0.06,
    meta.radio_total_m + 0.05,
    64
  );
  const targetRingMesh = new THREE.Mesh(targetRingGeom, targetRingMat);
  targetRingMesh.rotation.x = -Math.PI / 2;
  padGroup.add(targetRingMesh);
  scene.add(padGroup);

  // Sombra real en el suelo
  const shadowTex = createSoftShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const shadowGeom = new THREE.PlaneGeometry(2.6, 2.6);
  const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(candX, candY + 0.03, candZ);
  scene.add(shadowMesh);

  const { drone, rotors, blurDiscMat } = buildDroneMesh();
  scene.add(drone);

  const camPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const camUp = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const padPos = new THREE.Vector3(candX, candY + 0.05, candZ);
  const flyOutTarget = new THREE.Vector3();

  let targetProgress = 0;
  let currentProgress = 0;
  let rotorAngle = 0;
  let rotorVelocity = 0;
  let rafId = 0;
  let disposed = false;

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

    // Secuencia 0 -> 100 % controlada por scroll (tambien al subir):
    // 0.00 -> 0.34: Nube en Viridis, dron desciende y aterriza con sombra en el suelo
    // 0.34 -> 0.60: La nube Viridis se desvanece suavemente hacia fondo oscuro
    // 0.56 -> 0.94: El dron despega hacia la camara, cruza la pantalla descubriendo Contacto y sale de cuadro
    // 0.94 -> 1.00: Dron fuera de cuadro, fondo oscuro limpio con Contacto al 100 %
    const landT = clamp01(p / 0.34);
    const landEase = easeInOutCubic(landT);
    const fadeT = clamp01((p - 0.34) / 0.26);
    const fadeEase = easeInOutCubic(fadeT);
    const takeoffT = clamp01((p - 0.56) / 0.37);
    const takeoffEase = Math.pow(takeoffT, 1.15);

    // Camara inclinada siguiendo el aterrizaje y luego fija mirando el punto de despegue
    const camDist = lerp(
      isMobile ? 25.0 : 21.5,
      isMobile ? 13.5 : 11.5,
      easeInOutCubic(clamp01(p / 0.52))
    );
    const camElev = lerp(0.54, 0.38, easeInOutCubic(clamp01(p / 0.58)));
    const camAzim = lerp(-0.34, -0.1, easeInOutCubic(clamp01(p / 0.62)));

    camPos.set(
      candX + camDist * Math.cos(camElev) * Math.sin(camAzim),
      candY + 0.8 + camDist * Math.sin(camElev),
      candZ + camDist * Math.cos(camElev) * Math.cos(camAzim)
    );
    lookTarget.set(
      candX,
      lerp(candY + 2.4, candY + 1.0, easeInOutCubic(clamp01(p / 0.52))),
      candZ
    );
    camera.position.copy(camPos);
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();

    // Trayectoria recta hacia el lente de la camara para cruzar la pantalla y salir de cuadro
    camDir.subVectors(camPos, padPos).normalize();
    camUp.set(0, 1, 0);
    flyOutTarget
      .copy(camPos)
      .addScaledVector(camDir, 1.6)
      .addScaledVector(camUp, 0.55);

    let dx;
    let dy;
    let dz;
    let spinPower;

    if (p < 0.56) {
      dx = lerp(candX - 2.6, candX, landEase);
      dy = lerp(candY + 5.2, candY + 0.05, landEase);
      dz = lerp(candZ - 1.8, candZ, landEase);
      const tiltEnv = Math.sin(landT * Math.PI);
      drone.rotation.set(tiltEnv * 0.16, lerp(-0.5, 0.2, landEase), -tiltEnv * 0.12);
      spinPower = 1 - easeOutCubic(clamp01((p - 0.28) / 0.08));
      drone.visible = true;
    } else {
      // Despegue directo hacia la camara: cruza grande por el centro y sale de cuadro en p >= 0.93
      const exitLift = Math.pow(clamp01((takeoffT - 0.72) / 0.28), 2.0) * 1.4;
      dx = lerp(candX, flyOutTarget.x, takeoffEase);
      dy = lerp(candY + 0.25, flyOutTarget.y, takeoffEase) + exitLift;
      dz = lerp(candZ, flyOutTarget.z, takeoffEase);
      drone.rotation.set(
        lerp(0.05, 0.34, Math.min(1, takeoffT * 1.2)),
        lerp(0.2, -0.08, takeoffT),
        Math.sin(takeoffT * Math.PI) * 0.06
      );
      spinPower = easeOutCubic(clamp01((p - 0.55) / 0.08));
      drone.visible = p < 0.93;
    }

    drone.position.set(dx, dy, dz);

    // Sombra en el suelo: visible durante aterrizaje y se desvanece junto con la nube / despegue
    const shadowVisible = 1 - Math.max(fadeEase, clamp01(takeoffT * 2.0));
    shadowMesh.position.set(dx, candY + 0.03, dz);
    shadowMesh.scale.setScalar(lerp(1.85, 0.85, landEase));
    shadowMat.opacity = lerp(0.18, 0.65, landEase) * shadowVisible;
    shadowMesh.visible = shadowMat.opacity > 0.01;

    targetRingMat.opacity = 0.85 * (1 - fadeEase);
    padGroup.visible = targetRingMat.opacity > 0.02;

    // Helices giran durante descenso y despegue; quietas cuando posado o fuera de cuadro
    blurDiscMat.opacity = drone.visible ? spinPower * 0.28 : 0;
    const scrollSpin = p < 0.56 ? landT * 26.0 : 26.0 + takeoffT * 42.0;
    const totalAngle = scrollSpin + rotorAngle;
    rotors.forEach((r) => {
      r.rotation.y = totalAngle * r.userData.dir;
    });

    // Empuje de helices + desvanecimiento Viridis en shader
    const proximity = clamp01(1 - Math.max(0, dy - candY) / 7.0);
    uniforms.uDronePos.value.set(dx, dy, dz);
    uniforms.uWashStrength.value = proximity * spinPower * (1 - fadeEase);
    uniforms.uFade.value = fadeEase;

    if (typeof onProgressVisual === 'function') {
      onProgressVisual(p);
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
      currentProgress += deltaP * 0.22;
      keepGoing = true;
    } else {
      currentProgress = targetProgress;
    }

    const inFlight = currentProgress < 0.34 || (currentProgress > 0.56 && currentProgress < 0.945);
    if (inFlight && rotorVelocity > 0.08) {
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
    if (clamped < 0.34 || (clamped > 0.56 && clamped < 0.945)) {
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
    targetRingGeom.dispose();
    targetRingMat.dispose();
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
