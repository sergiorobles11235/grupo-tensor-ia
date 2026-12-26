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
    metalness: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x263137,
    roughness: 0.5,
    metalness: 0.65,
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xe9ecea });
  const blurDiscMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.26,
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
  const blurDiscs = [];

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
    blurDiscs.push(disc);
  });

  // Escala visual limpia para lectura clara sobre la nube de 1.2 m
  drone.scale.setScalar(1.35);

  return { drone, rotors, blurDiscMat };
}

export function createContactoDroneScene({
  container,
  buffer,
  meta,
  isMobile,
  onReady,
  onContextLost,
  onTouchdownChange,
}) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || 360;
  const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.15, 220);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090b);
  scene.fog = new THREE.FogExp2(0x07090b, 0.0085);

  // Iluminacion sobria para modelar el dron 3D
  scene.add(new THREE.AmbientLight(0xdce6e4, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
  keyLight.position.set(8, 18, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // Decodifica la nube real de Tlaquepaque (menos puntos en movil)
  const totalPoints = meta.puntos;
  const pointCount = isMobile ? Math.min(9500, totalPoints) : totalPoints;
  const stride = meta.stride_bytes;
  const view = new DataView(buffer);

  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);

  const [minX, maxX] = meta.bounds.x;
  const [minY, maxY] = meta.bounds.y;
  const [minZ, maxZ] = meta.bounds.z;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  // Muestreo uniforme en movil para conservar cobertura espacial completa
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

    const r = view.getUint8(off + 6) / 255;
    const g = view.getUint8(off + 7) / 255;
    const b = view.getUint8(off + 8) / 255;
    const flags = view.getUint8(off + 9);
    const cls = flags & 3;

    // Conserva color real suavemente teñido hacia verde en suelo firme para lectura clara
    if (cls === 0) {
      colors[i * 3] = lerp(r, 0.18, 0.28);
      colors[i * 3 + 1] = lerp(g, 0.9, 0.28);
      colors[i * 3 + 2] = lerp(b, 0.62, 0.28);
    } else {
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
  }

  const cloudGeom = new THREE.BufferGeometry();
  cloudGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  cloudGeom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const candX = meta.candidato_xyz_m[0];
  const candY = meta.candidato_xyz_m[2];
  const candZ = -meta.candidato_xyz_m[1];

  const uniforms = {
    uDronePos: { value: new THREE.Vector3(candX, candY + 8.5, candZ) },
    uWashStrength: { value: 0.0 },
    uWashRadius: { value: 2.7 },
    uSpinPhase: { value: 0.0 },
    uBaseSize: { value: isMobile ? 165.0 : 195.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };

  // Shader de nube con empuje radial por flujo de helices (downwash)
  const cloudMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      uniform vec3 uDronePos;
      uniform float uWashStrength;
      uniform float uWashRadius;
      uniform float uSpinPhase;
      uniform float uBaseSize;
      uniform float uPixelRatio;
      varying vec3 vColor;

      void main() {
        vec3 pos = position;
        vec2 delta = pos.xz - uDronePos.xz;
        float dist = length(delta);
        float alt = max(0.0, uDronePos.y - pos.y);

        // Las helices apartan radialmente los puntos cercanos durante el descenso
        float radialFalloff = exp(-(dist * dist) / (uWashRadius * uWashRadius));
        float altFactor = exp(-alt * 0.26);
        float push = uWashStrength * radialFalloff * altFactor;

        if (dist > 0.03 && push > 0.001) {
          vec2 dir = delta / dist;
          vec2 swirl = vec2(-dir.y, dir.x);
          float pushMag = push * smoothstep(0.05, 0.55, dist) * 1.45;
          pos.xz += dir * pushMag + swirl * (push * 0.28 * sin(uSpinPhase + dist * 2.0));
          pos.y -= push * 0.14;
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float distCam = max(1.8, -mvPosition.z);
        gl_PointSize = clamp((uBaseSize * uPixelRatio) / distCam, 2.0, 11.0);
        vColor = mix(aColor, vec3(0.18, 0.90, 0.62), clamp(push * 0.45, 0.0, 0.35));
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

  scene.add(new THREE.Points(cloudGeom, cloudMat));

  // Dron 3D
  const { drone, rotors, blurDiscMat } = buildDroneMesh();
  scene.add(drone);

  // Anillo verde que se expande al tocar suelo
  const padGroup = new THREE.Group();
  padGroup.position.set(candX, candY + 0.05, candZ);

  const ringFillMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringFillGeom = new THREE.CircleGeometry(meta.radio_total_m, 64);
  const ringFillMesh = new THREE.Mesh(ringFillGeom, ringFillMat);
  ringFillMesh.rotation.x = -Math.PI / 2;
  padGroup.add(ringFillMesh);

  const ringStrokeMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringStrokeGeom = new THREE.RingGeometry(
    meta.radio_total_m - 0.08,
    meta.radio_total_m + 0.06,
    64
  );
  const ringStrokeMesh = new THREE.Mesh(ringStrokeGeom, ringStrokeMat);
  ringStrokeMesh.rotation.x = -Math.PI / 2;
  ringStrokeMesh.position.y = 0.02;
  padGroup.add(ringStrokeMesh);

  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0x2ee59d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRingGeom = new THREE.RingGeometry(
    meta.radio_total_m - 0.04,
    meta.radio_total_m + 0.05,
    64
  );
  const pulseRingMesh = new THREE.Mesh(pulseRingGeom, pulseRingMat);
  pulseRingMesh.rotation.x = -Math.PI / 2;
  pulseRingMesh.position.y = 0.025;
  padGroup.add(pulseRingMesh);

  scene.add(padGroup);

  const lookTarget = new THREE.Vector3();
  let targetProgress = 0;
  let currentProgress = 0;
  let rotorAngle = 0;
  let rafId = 0;
  let disposed = false;
  let lastTouchdown = false;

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

    // Descenso de 0.0 -> 0.84; asentamiento y expansion de anillo verde 0.84 -> 1.0
    const descentT = clamp01(p / 0.84);
    const descentEase = easeInOutCubic(descentT);
    const touchT = clamp01((p - 0.84) / 0.16);
    const touchEase = easeOutCubic(touchT);

    // Trayectoria organica del dron hacia la huella verificada
    const dx = lerp(candX - 2.4, candX, descentEase);
    const dy = lerp(candY + 8.6, candY + 0.05, descentEase);
    const dz = lerp(candZ - 2.0, candZ, descentEase);
    drone.position.set(dx, dy, dz);

    // Inclinacion sutil durante aproximacion que se nivela antes de tocar
    const tiltEnv = Math.sin(descentT * Math.PI);
    drone.rotation.set(tiltEnv * 0.16, lerp(-0.45, 0.25, descentEase), -tiltEnv * 0.12);

    // Velocidad de helices: giran durante el descenso y se detienen al tocar
    const spinPower = 1 - easeOutCubic(clamp01((p - 0.78) / 0.12));
    blurDiscMat.opacity = spinPower * 0.28;
    rotors.forEach((r) => {
      r.rotation.y = rotorAngle * r.userData.dir;
    });

    // Empuje de helices sobre los puntos cercanos (crece al acercarse al suelo y cede al detenerse)
    const proximity = clamp01(1 - (dy - candY) / 6.2);
    const wash = proximity * spinPower;
    uniforms.uDronePos.value.set(dx, dy, dz);
    uniforms.uWashStrength.value = wash;
    uniforms.uSpinPhase.value = rotorAngle * 0.35;

    // Camara que sigue al dron en su descenso y abre suavemente la vista al tocar
    const camDist = lerp(isMobile ? 7.6 : 6.4, isMobile ? 5.6 : 4.7, descentEase);
    const camElev = lerp(0.55, 0.68, descentEase);
    const camAzim = lerp(-0.55, -0.22, descentEase);
    camera.position.set(
      dx + camDist * Math.cos(camElev) * Math.sin(camAzim),
      dy + camDist * Math.sin(camElev) + 0.8,
      dz + camDist * Math.cos(camElev) * Math.cos(camAzim)
    );
    lookTarget.set(dx, lerp(dy, candY + 0.25, 0.45), dz);
    camera.lookAt(lookTarget);

    // Anillo verde expansivo al tocar suelo
    const ringScale = lerp(0.2, 1.0, touchEase);
    ringFillMesh.scale.setScalar(ringScale);
    ringStrokeMesh.scale.setScalar(ringScale);
    ringFillMat.opacity = touchEase * 0.24;
    ringStrokeMat.opacity = touchEase * 0.96;

    const pulseScale = lerp(0.85, 1.55, touchEase);
    pulseRingMesh.scale.setScalar(pulseScale);
    pulseRingMat.opacity = Math.sin(touchT * Math.PI) * 0.75;
    padGroup.visible = touchT > 0.01;

    const isTouchdown = p >= 0.86;
    if (isTouchdown !== lastTouchdown) {
      lastTouchdown = isTouchdown;
      if (typeof onTouchdownChange === 'function') {
        onTouchdownChange(isTouchdown);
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
    if (Math.abs(deltaP) >= 0.0008) {
      currentProgress += deltaP * 0.16;
      keepGoing = true;
    } else {
      currentProgress = targetProgress;
    }

    const spinPower = 1 - easeOutCubic(clamp01((currentProgress - 0.78) / 0.12));
    if (spinPower > 0.01) {
      rotorAngle += dt * (28 * spinPower);
      keepGoing = true;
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
    scheduleFrame();
  }

  function setProgress(next) {
    targetProgress = clamp01(next);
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
    ringFillGeom.dispose();
    ringFillMat.dispose();
    ringStrokeGeom.dispose();
    ringStrokeMat.dispose();
    pulseRingGeom.dispose();
    pulseRingMat.dispose();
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
  };
}
