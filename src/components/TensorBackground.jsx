import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makeRand(seedInit = 1337) {
  let state = seedInit >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Construye el volumen tensorial 3D estructurado (retícula + filamentos + atmósfera + aristas)
 * que acompaña de forma continua todo el recorrido de la página.
 */
function buildTensorGeometry(count) {
  const rand = makeRand(202604);
  const { sin, cos, sqrt } = Math;

  const tensorPos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);

  // Nodos principales de la retícula tensorial para aristas cristalinas
  const nx = 9;
  const ny = 5;
  const nz = 9;
  const sx = 54;
  const sy = 50;
  const sz = 54;
  const latticeNodes = [];
  const idxOf = (ix, iy, iz) => (iy * nz + iz) * nx + ix;

  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        latticeNodes.push([
          (ix - (nx - 1) / 2) * sx,
          (iy - (ny - 1) / 2) * sy,
          (iz - (nz - 1) / 2) * sz,
        ]);
      }
    }
  }

  const wireArr = [];
  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = latticeNodes[idxOf(ix, iy, iz)];
        if (ix + 1 < nx) wireArr.push(...a, ...latticeNodes[idxOf(ix + 1, iy, iz)]);
        if (iz + 1 < nz) wireArr.push(...a, ...latticeNodes[idxOf(ix, iy, iz + 1)]);
        if (iy + 1 < ny) wireArr.push(...a, ...latticeNodes[idxOf(ix, iy + 1, iz)]);
      }
    }
  }

  for (let i = 0; i < count; i++) {
    // 1. Volumen tensorial: 62 % agrupado alrededor de nodos/ejes del tensor, 38 % nube envolvente
    let tx = 0;
    let ty = 0;
    let tz = 0;
    let strength = 0.5;
    const role = rand();

    if (role < 0.34) {
      // Nodos densos cristalinos
      const n = latticeNodes[Math.floor(rand() * latticeNodes.length)];
      const r = rand() ** 2.2 * 11;
      const th = rand() * Math.PI * 2;
      const ph = (rand() - 0.5) * Math.PI;
      tx = n[0] + Math.cos(th) * Math.cos(ph) * r;
      ty = n[1] + Math.sin(ph) * r;
      tz = n[2] + Math.sin(th) * Math.cos(ph) * r;
      strength = 0.95 - (r / 11) * 0.35;
    } else if (role < 0.72) {
      // Filamentos/tensores conectando planos a lo largo de ejes X, Y, Z
      const axis = i % 3;
      const ix = Math.floor(rand() * nx);
      const iy = Math.floor(rand() * ny);
      const iz = Math.floor(rand() * nz);
      const t = rand() - 0.5;
      if (axis === 0) {
        tx = t * (nx - 1) * sx;
        ty = (iy - (ny - 1) / 2) * sy + (rand() - 0.5) * 3.2;
        tz = (iz - (nz - 1) / 2) * sz + (rand() - 0.5) * 3.2;
      } else if (axis === 1) {
        tx = (ix - (nx - 1) / 2) * sx + (rand() - 0.5) * 3.2;
        ty = t * (ny - 1) * sy;
        tz = (iz - (nz - 1) / 2) * sz + (rand() - 0.5) * 3.2;
      } else {
        tx = (ix - (nx - 1) / 2) * sx + (rand() - 0.5) * 3.2;
        ty = (iy - (ny - 1) / 2) * sy + (rand() - 0.5) * 3.2;
        tz = t * (nz - 1) * sz;
      }
      strength = 0.42 + rand() * 0.45;
    } else {
      // Atmósfera fina rodeando el volumen tensorial
      const u = rand() * Math.PI * 2;
      const v = rand() * 2 - 1;
      const rad = 180 + rand() ** 0.7 * 195;
      const sr = sqrt(Math.max(0, 1 - v * v));
      tx = rad * sr * cos(u) * 1.18;
      ty = rad * v * 0.78;
      tz = rad * sr * sin(u) * 1.05;
      strength = 0.16 + rand() * 0.24;
    }

    tensorPos[i * 3] = tx;
    tensorPos[i * 3 + 1] = ty;
    tensorPos[i * 3 + 2] = tz;

    seed[i * 4] = rand();
    seed[i * 4 + 1] = strength;
    seed[i * 4 + 2] = rand();
    seed[i * 4 + 3] = rand();
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(tensorPos, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 4));

  const wires = new BufferGeometry();
  wires.setAttribute('position', new BufferAttribute(new Float32Array(wireArr), 3));

  return { geometry, wires };
}

const VERTEX_SHADER = `
attribute vec4 aSeed;
uniform float uScroll;
uniform float uTime;
uniform float uSize;
uniform float uDay;
varying vec3 vTint;
varying float vEnergy;
varying float vStar;

void main() {
  // Ondulación armónica viva del volumen tensorial
  vec3 p = position + vec3(
    sin(uTime * 0.72 + position.z * 0.015) * 6.2,
    sin(uTime * 0.90 + position.x * 0.019 + position.z * 0.016) * 12.5,
    cos(uTime * 0.65 + position.y * 0.017) * 6.2
  );

  vec4 eye = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * eye;

  float grad = smoothstep(-230.0, 220.0, p.x * 0.72 - p.y * 0.56 + sin(uTime * 0.65) * 34.0);
  float shimmer = pow(max(0.0, sin(p.x * 0.018 - p.y * 0.015 - p.z * 0.01 - uTime * 1.9)), 12.0);
  float sparkSeed = step(0.955, aSeed.x);
  float orangePulse = clamp(sparkSeed * (0.68 + shimmer * 0.32) + shimmer * smoothstep(0.72, 0.99, grad) * 0.55, 0.0, 1.0);

  // Paleta nocturna NE-B1 (cian dominante #38BDF8 + destellos sutiles naranja eléctrico #F97316)
  vec3 night = mix(vec3(0.16, 0.68, 0.96), vec3(0.98, 0.45, 0.09), orangePulse);
  // Paleta clara NE-B1 (azul cian #0284C7 + destellos sutiles #EA580C sobre #F6F9FB)
  vec3 dayCol = mix(vec3(0.01, 0.42, 0.68), vec3(0.92, 0.35, 0.05), orangePulse);

  vTint = mix(night, dayCol, uDay);
  vStar = step(0.988, aSeed.x);

  float depthFade = smoothstep(-260.0, 210.0, p.z);
  float baseAlpha = 0.24 + 0.62 * aSeed.y;
  // Atenuación suave al bajar del hero para mantener legibilidad sin perder presencia
  float scrollDim = mix(1.0, 0.62, smoothstep(0.05, 0.55, uScroll));

  vEnergy = (1.0 + uDay * 0.45) * baseAlpha * scrollDim * (0.48 + depthFade * 0.52) * (0.85 + 0.52 * shimmer);
  gl_PointSize = clamp(uSize * (1.05 + 1.35 * aSeed.z + vStar * 5.6) * 980.0 / max(120.0, -eye.z), 1.2, 11.0);
}
`;

const FRAGMENT_SHADER = `
uniform float uDay;
varying vec3 vTint;
varying float vEnergy;
varying float vStar;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  if (radius > 1.0) discard;
  float falloff = 1.0 - smoothstep(0.12, 1.0, radius);
  float spark = exp(-radius * 4.4) * 0.72 + (1.0 - smoothstep(0.04, 0.44, radius));
  float alpha = mix(falloff, spark * 1.85, vStar) * vEnergy;
  vec3 color = mix(vTint, vec3(0.92, 0.99, 1.0), vStar * (1.0 - uDay) * (1.0 - smoothstep(0.0, 0.45, radius)));
  gl_FragColor = vec4(color, min(1.0, alpha));
}
`;

export function TensorBackground({ theme = 'dark', paused = false, reducedMotion = false }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ theme, paused, reducedMotion });

  useEffect(() => {
    stateRef.current = { theme, paused, reducedMotion };
  }, [theme, paused, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    let renderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.debug.onShaderError = (gl, program) => {
      throw new Error(gl.getProgramInfoLog(program) || 'No se pudo compilar el shader WebGL');
    };

    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 1, 20, 4800);
    const group = new Group();
    const { geometry, wires } = buildTensorGeometry(compact ? 16000 : 36000);

    const uniforms = {
      uScroll: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: 1 },
      uDay: { value: stateRef.current.theme === 'light' ? 1 : 0 },
    };

    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const wireMaterial = new LineBasicMaterial({
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });

    const points = new Points(geometry, material);
    points.frustumCulled = false;
    const wireLines = new LineSegments(wires, wireMaterial);
    group.add(points, wireLines);
    scene.add(group);

    let width = 1;
    let height = 1;
    let appliedDay = null;
    let pointerTx = 0;
    let pointerTy = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothScroll = 0;
    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = 0;
    let disposed = false;

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2.0);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      uniforms.uSize.value = ratio * (compact ? 1.1 : Math.max(0.85, height / 820));
    };

    const onPointerMove = (e) => {
      if (compact) return;
      pointerTx = (e.clientX / width - 0.5) * 2;
      pointerTy = (e.clientY / height - 0.5) * 2;
    };

    const renderFrame = (now) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      const { theme: curTheme, paused: curPaused, reducedMotion: curReduced } = stateRef.current;
      const isDay = curTheme === 'light';
      const freeze = curPaused || curReduced || document.hidden;

      if (appliedDay !== isDay) {
        appliedDay = isDay;
        material.blending = isDay ? NormalBlending : AdditiveBlending;
        wireMaterial.color.set(isDay ? '#0284c7' : '#38bdf8');
        uniforms.uDay.value = isDay ? 1 : 0;
      }

      if (!freeze) {
        elapsed += dt;
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      smoothScroll += (targetScroll - smoothScroll) * (curReduced ? 1 : 0.12);
      pointerX += (pointerTx - pointerX) * (curReduced ? 1 : 0.12);
      pointerY += (pointerTy - pointerY) * (curReduced ? 1 : 0.12);

      uniforms.uScroll.value = smoothScroll;
      uniforms.uTime.value = elapsed;

      const wireBase = isDay ? 0.22 : 0.17;
      wireMaterial.opacity = wireBase * (1 - 0.35 * smoothstep(0.05, 0.65, smoothScroll));

      group.position.set(pointerX * 26, -pointerY * 18, 0);
      group.rotation.set(
        0.24 + pointerY * 0.24 + Math.sin(elapsed * 0.32) * 0.08 + smoothScroll * 0.18,
        -0.54 + pointerX * 0.34 + Math.sin(elapsed * 0.24) * 0.16 + smoothScroll * 0.65,
        Math.sin(elapsed * 0.2) * 0.04 + pointerX * -0.05
      );

      // En desktop desplaza el volumen a la derecha en el Hero y acompaña el recorrido suavemente
      const isNarrow = width < 820;
      const focusX = isNarrow
        ? 0.5
        : 0.71 - Math.min(0.21, smoothScroll * 0.3) + Math.sin(smoothScroll * Math.PI * 2) * 0.04;
      const focusY = isNarrow ? 0.44 : 0.47;
      const span = isNarrow ? Math.min(width, height) * 0.86 : Math.min(width, height) * 0.88;
      const focal = height / (2 * Math.tan((Math.PI * camera.fov) / 360));
      camera.position.z = Math.min(2600, (520 * focal) / Math.max(240, span));
      camera.setViewOffset(width, height, (0.5 - focusX) * width, (0.5 - focusY) * height, width, height);

      renderer.render(scene, camera);

      if (!freeze) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId && !disposed) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    resize();
    renderFrame(performance.now());
    kick();

    const onResize = () => {
      resize();
      renderFrame(performance.now());
    };
    const onScroll = () => {
      if (!rafId) renderFrame(performance.now());
      if (!stateRef.current.paused && !stateRef.current.reducedMotion && !document.hidden) kick();
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        kick();
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    // Exponer un gancho discreto para refrescar al alternar pausa/tema/calma
    canvas.__kickTensorBg = () => {
      renderFrame(performance.now());
      kick();
    };

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      delete canvas.__kickTensorBg;
      geometry.dispose();
      wires.dispose();
      material.dispose();
      wireMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    canvasRef.current?.__kickTensorBg?.();
  }, [theme, paused, reducedMotion]);

  return <canvas ref={canvasRef} className="tensor-bg-canvas" aria-hidden="true" />;
}
