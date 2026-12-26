import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';

const MOMENTS = [
  {
    id: 'color-real',
    titulo: 'Color real',
    texto:
      'Nube completa de 34,000 puntos reconstruida desde una sola cámara RGB a altitud emulada de 35 m.',
    showLegend: false,
    vistaIlustrativa: false,
  },
  {
    id: 'altura',
    titulo: 'Altura sobre el suelo',
    texto:
      'Elevación calculada sobre el plano del suelo (percentiles 2 a 98). Mueve el cursor o toca la nube para explorar la mira.',
    showLegend: true,
    vistaIlustrativa: true,
  },
];

const DET_IDS = ['vehiculo', 'vegetacion', 'techo', 'suelo_libre'];
const DET_LABELS = {
  vehiculo: 'vehículo',
  vegetacion: 'vegetación',
  techo: 'techo',
  suelo_libre: 'suelo libre',
};

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function getMomentIndex(progress) {
  if (progress < 0.2) return -1;
  if (progress < 0.54) return 0;
  return 1;
}

export function LandingHero() {
  const runwayRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const controllerRef = useRef(null);
  const progressRef = useRef(0);
  const momentCardRef = useRef(null);
  const reticleBadgeRef = useRef(null);
  const detBoxRefs = useRef({});
  const detLineRefs = useRef({});
  const detDotRefs = useRef({});
  const detTagRefs = useRef({});

  const [sceneReady, setSceneReady] = useState(false);
  const [openingHidden, setOpeningHidden] = useState(false);
  const [displayedMoment, setDisplayedMoment] = useState(-1);
  const [loadedPoints, setLoadedPoints] = useState(34000);
  const displayedMomentRef = useRef(-1);
  const targetMomentRef = useRef(-1);
  const momentTweenRef = useRef(null);

  const [staticMode, setStaticMode] = useState(() => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return reduced || !supportsWebGL();
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      if (mq.matches || !supportsWebGL()) {
        setStaticMode(true);
        setSceneReady(false);
        setDisplayedMoment(-1);
        setOpeningHidden(false);
      } else {
        setStaticMode(false);
      }
    };

    updatePreference();
    mq.addEventListener('change', updatePreference);
    return () => mq.removeEventListener('change', updatePreference);
  }, []);

  // Transicion de un solo texto a la vez: sale por la izquierda, el siguiente entra desde abajo
  const transitionMoment = (nextIndex) => {
    if (nextIndex === targetMomentRef.current) return;
    targetMomentRef.current = nextIndex;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    if (momentTweenRef.current) {
      momentTweenRef.current.kill();
      momentTweenRef.current = null;
    }

    const commitMoment = (idx) => {
      displayedMomentRef.current = idx;
      setDisplayedMoment(idx);
    };

    const card = momentCardRef.current;
    if (reduced || !card || displayedMomentRef.current === -1) {
      commitMoment(nextIndex);
      if (!reduced && nextIndex >= 0) {
        requestAnimationFrame(() => {
          const el = momentCardRef.current;
          if (!el) return;
          momentTweenRef.current = gsap.fromTo(
            el,
            { y: isMobile ? 20 : 36, x: 0, opacity: 0 },
            { y: 0, x: 0, opacity: 1, duration: 0.36, ease: 'power3.out' }
          );
        });
      }
      return;
    }

    momentTweenRef.current = gsap.to(card, {
      x: isMobile ? 0 : -48,
      y: isMobile ? -18 : 0,
      opacity: 0,
      duration: 0.22,
      ease: 'power2.in',
      onComplete: () => {
        commitMoment(nextIndex);
        if (nextIndex < 0) return;
        requestAnimationFrame(() => {
          const el = momentCardRef.current;
          if (!el) return;
          momentTweenRef.current = gsap.fromTo(
            el,
            { x: 0, y: isMobile ? 20 : 36, opacity: 0 },
            { x: 0, y: 0, opacity: 1, duration: 0.34, ease: 'power3.out' }
          );
        });
      },
    });
  };

  const updateDetectionOverlay = (items) => {
    const activeMap = new Map();
    if (Array.isArray(items)) {
      items.forEach((it) => activeMap.set(it.id, it));
    }

    DET_IDS.forEach((id) => {
      const box = detBoxRefs.current[id];
      const line = detLineRefs.current[id];
      const dot = detDotRefs.current[id];
      const tag = detTagRefs.current[id];
      const item = activeMap.get(id);

      if (!item || !item.visible) {
        if (box) box.style.opacity = '0';
        if (line) line.style.opacity = '0';
        if (dot) dot.style.opacity = '0';
        if (tag) tag.style.opacity = '0';
        return;
      }

      const scaleClose = 1 + (1 - item.progress) * 0.65;
      const bw = item.bw * scaleClose;
      const bh = item.bh * scaleClose;

      if (box) {
        box.setAttribute('x', (item.ax - bw / 2).toFixed(1));
        box.setAttribute('y', (item.ay - bh / 2).toFixed(1));
        box.setAttribute('width', bw.toFixed(1));
        box.setAttribute('height', bh.toFixed(1));
        box.style.opacity = String(item.opacity);
      }

      if (dot) {
        dot.setAttribute('cx', item.ax.toFixed(1));
        dot.setAttribute('cy', item.ay.toFixed(1));
        dot.style.opacity = String(item.opacity);
      }

      if (line) {
        const endX = item.ax + (item.lx - item.ax) * item.progress;
        const endY = item.ay + (item.ly - item.ay) * item.progress;
        line.setAttribute('x1', item.ax.toFixed(1));
        line.setAttribute('y1', item.ay.toFixed(1));
        line.setAttribute('x2', endX.toFixed(1));
        line.setAttribute('y2', endY.toFixed(1));
        line.style.opacity = String(item.opacity);
      }

      if (tag) {
        tag.style.transform = `translate3d(${item.lx.toFixed(1)}px, ${(item.ly - 14).toFixed(1)}px, 0)`;
        tag.style.opacity = String(item.opacity);
      }
    });
  };

  const updateReticleBadge = (info) => {
    const el = reticleBadgeRef.current;
    if (!el) return;
    if (!info || !info.visible) {
      el.style.opacity = '0';
      return;
    }
    el.textContent = info.safe ? 'Zona segura' : 'No segura';
    el.className = `reticle-badge ${info.safe ? 'is-safe' : 'is-unsafe'}`;
    el.style.transform = `translate3d(${info.x.toFixed(1)}px, ${info.y.toFixed(1)}px, 0)`;
    el.style.opacity = '1';
  };

  useGSAP(
    () => {
      if (staticMode) return undefined;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            controllerRef.current?.setProgress(self.progress);
            setOpeningHidden(self.progress >= 0.17);
            transitionMoment(getMomentIndex(self.progress));
          },
        });

        // Titular y botones salen completamente en p = 0.16, antes de las detecciones y del primer momento
        gsap.fromTo(
          '.landing-opening',
          { y: 0, opacity: 1 },
          {
            y: -72,
            opacity: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: () =>
                `+=${Math.max(
                  80,
                  Math.round(
                    ((runwayRef.current?.offsetHeight || window.innerHeight * 2) -
                      window.innerHeight) *
                      0.16
                  )
                )}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );

        gsap.fromTo(
          '.landing-scrim',
          { opacity: 1 },
          {
            opacity: 0.12,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: '48% top',
              scrub: 0.5,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: runwayRef, dependencies: [staticMode] }
  );

  useEffect(() => {
    if (staticMode) return undefined;

    let cancelled = false;
    let resizeObserver = null;
    let intersectionObserver = null;

    const startDeferredScene = async () => {
      try {
        const [{ createTlaquepaqueDescent }, { loadTlaquepaqueAssets }] = await Promise.all([
          import('../scene/TlaquepaqueDescent.js'),
          import('../scene/sharedRenderer.js'),
        ]);

        const mobileViewport = window.innerWidth < 768;
        const { buffer, meta, isHd } = await loadTlaquepaqueAssets(mobileViewport);
        if (cancelled || !canvasHostRef.current) return;

        setLoadedPoints(isHd && meta.hd ? meta.hd.puntos : meta.puntos);

        const instance = createTlaquepaqueDescent({
          container: canvasHostRef.current,
          buffer,
          meta,
          isHd,
          isMobile: mobileViewport,
          onReady: () => {
            if (!cancelled) {
              setSceneReady(true);
            }
          },
          onContextLost: () => {
            if (!cancelled) {
              setStaticMode(true);
              setSceneReady(false);
            }
          },
          onDetectionsFrame: updateDetectionOverlay,
          onReticleFrame: updateReticleBadge,
        });

        controllerRef.current = instance;
        instance.setProgress(progressRef.current);
        window.addEventListener('resize', instance.resize);

        if (typeof ResizeObserver !== 'undefined' && canvasHostRef.current) {
          resizeObserver = new ResizeObserver(() => controllerRef.current?.resize());
          resizeObserver.observe(canvasHostRef.current);
        }

        if (typeof IntersectionObserver !== 'undefined' && runwayRef.current) {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              if (entries[0]?.isIntersecting) {
                controllerRef.current?.activate();
              }
            },
            { rootMargin: '200px 0px' }
          );
          intersectionObserver.observe(runwayRef.current);
        }
      } catch {
        if (!cancelled) {
          setStaticMode(true);
          setSceneReady(false);
        }
      }
    };

    startDeferredScene();

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        window.removeEventListener('resize', controllerRef.current.resize);
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (intersectionObserver) {
        intersectionObserver.disconnect();
      }
    };
  }, [staticMode]);

  const handleStagePointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    controllerRef.current?.setPointer(event.clientX, event.clientY);
  };

  const handleStagePointerDown = (event) => {
    if (event.pointerType === 'touch') {
      controllerRef.current?.setPointer(event.clientX, event.clientY);
    }
  };

  const handleStagePointerLeave = (event) => {
    if (event.pointerType !== 'touch') {
      controllerRef.current?.clearPointer();
    }
  };

  const activeMoment = displayedMoment >= 0 ? MOMENTS[displayedMoment] : null;
  const formattedPoints = loadedPoints.toLocaleString('en-US');

  return (
    <section
      id="inicio"
      data-band="dark"
      ref={runwayRef}
      className={`landing-runway${staticMode ? ' is-static' : ''}`}
      aria-labelledby="hero-title"
    >
      <div
        ref={stageRef}
        className="landing-stage"
        onPointerMove={handleStagePointerMove}
        onPointerDown={handleStagePointerDown}
        onPointerLeave={handleStagePointerLeave}
      >
        <img
          className={`landing-fallback-img${sceneReady && !staticMode ? ' is-hidden' : ''}`}
          src="./media/tlaquepaque-estatica.jpg"
          alt="Vista aérea de una calle urbana en Tlaquepaque reconstruida en 3D en simulación"
          width="1440"
          height="810"
          decoding="async"
        />
        {!staticMode && (
          <div
            ref={canvasHostRef}
            className="landing-canvas-host"
            aria-hidden="true"
          />
        )}
        <div className="landing-scrim" aria-hidden="true" />

        <div className={`frame landing-opening${openingHidden ? ' is-hidden' : ''}`}>
          <h1 id="hero-title" className="landing-title">
            Con una sola cámara, reconstruimos una calle en 3D y buscamos dónde aterrizar
          </h1>
          <p className="landing-subtitle">
            Grupo TensorIA. Investigación aplicada y consultoría de ingeniería en IA.
          </p>
          <p className="landing-note">
            Validado en simulación a altitud emulada de 35 m sobre secuencias urbanas.
          </p>

          <div className="landing-actions">
            <a className="btn-primary" href="#trabajo">
              Ver la demo
            </a>
            <a className="link-dark" href="#contacto">
              Escribirnos
            </a>
          </div>

          {!staticMode && (
            <div className="landing-skip-row">
              <span>Desplázate para orbitar la nube en 3D y ver el mapa de altura.</span>
              <a href="#trabajo">Saltar vista 3D</a>
            </div>
          )}
        </div>

        {!staticMode && (
          <div className="det-overlay" aria-hidden="true">
            <svg className="det-svg">
              {DET_IDS.map((id) => {
                const isSafe = id === 'suelo_libre';
                return (
                  <g key={id}>
                    <rect
                      ref={(el) => {
                        detBoxRefs.current[id] = el;
                      }}
                      className={`det-box${isSafe ? ' is-safe' : ''}`}
                      x="0"
                      y="0"
                      width="0"
                      height="0"
                      style={{ opacity: 0 }}
                    />
                    <line
                      ref={(el) => {
                        detLineRefs.current[id] = el;
                      }}
                      className={`det-line${isSafe ? ' is-safe' : ''}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="0"
                      style={{ opacity: 0 }}
                    />
                    <circle
                      ref={(el) => {
                        detDotRefs.current[id] = el;
                      }}
                      className={`det-dot${isSafe ? ' is-safe' : ''}`}
                      cx="0"
                      cy="0"
                      r="3"
                      style={{ opacity: 0 }}
                    />
                  </g>
                );
              })}
            </svg>

            {DET_IDS.map((id) => {
              const isSafe = id === 'suelo_libre';
              return (
                <span
                  key={id}
                  ref={(el) => {
                    detTagRefs.current[id] = el;
                  }}
                  className={`det-tag${isSafe ? ' is-safe' : ''}`}
                >
                  {DET_LABELS[id]}
                </span>
              );
            })}

            <span ref={reticleBadgeRef} className="reticle-badge" />
          </div>
        )}

        {!staticMode && activeMoment && (
          <div className="landing-moment-dock" aria-live="polite">
            <div ref={momentCardRef} className="landing-moment-card">
              <p className="landing-moment-title">{activeMoment.titulo}</p>
              <p className="landing-moment-text">
                {activeMoment.id === 'color-real'
                  ? `Nube real de ${formattedPoints} puntos reconstruida desde una sola cámara RGB a altitud emulada de 35 m.`
                  : 'Elevación sobre el plano del suelo de 0 a 4 m en escala Viridis; todo lo más alto se marca en amarillo. Mueve el cursor o toca la nube para probar la mira.'}
              </p>

              {activeMoment.showLegend && (
                <div className="viridis-legend" aria-label="Escala de altura sobre el suelo de 0 a 4 metros o más">
                  <div className="viridis-bar" />
                  <div className="viridis-ticks">
                    <span>0 m</span>
                    <span>2 m</span>
                    <span>4 m o más</span>
                  </div>
                </div>
              )}

              {activeMoment.vistaIlustrativa && (
                <p className="landing-reticle-note">Vista ilustrativa</p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
