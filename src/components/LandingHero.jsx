import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';

const MOMENTS = [
  {
    id: 'color-real',
    titulo: 'Color real',
    texto:
      'Nube real de 34,000 puntos reconstruida desde una sola cámara RGB a altitud emulada de 35 m.',
    isSafe: false,
    vistaIlustrativa: false,
  },
  {
    id: 'suelo-obstaculos',
    titulo: 'Suelo y obstáculos',
    texto:
      'Separa suelo firme en verde de volúmenes elevados. Mueve el cursor o toca la nube para probar la mira de 1.2 m.',
    isSafe: true,
    vistaIlustrativa: true,
  },
  {
    id: 'huella-aterrizaje',
    titulo: 'Huella de aterrizaje',
    texto:
      'Radio de 1.2 m verificado en simulación sobre suelo despejado.',
    isSafe: true,
    vistaIlustrativa: false,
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
  if (progress < 0.20) return -1;
  if (progress < 0.45) return 0;
  if (progress < 0.74) return 1;
  return 2;
}

export function LandingHero() {
  const runwayRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const controllerRef = useRef(null);
  const progressRef = useRef(0);
  const momentCardRef = useRef(null);
  const detBoxRefs = useRef({});
  const detLineRefs = useRef({});
  const detDotRefs = useRef({});
  const detTagRefs = useRef({});

  const [sceneReady, setSceneReady] = useState(false);
  const [openingHidden, setOpeningHidden] = useState(false);
  const [displayedMoment, setDisplayedMoment] = useState(-1);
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

  // Transición de un solo texto a la vez: sale por la izquierda, el siguiente entra desde abajo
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

    // Salida por la izquierda en escritorio (vertical en móvil)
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

  // Actualización imperativa de las etiquetas 3D reales sin re-renderizar React por cuadro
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

      // Recuadro que se cierra sobre el objeto al avanzar el scroll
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

        // Abre el velo oscuro al descender hacia la nube
        gsap.fromTo(
          '.landing-scrim',
          { opacity: 1 },
          {
            opacity: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: '55% top',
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

        const { buffer, meta } = await loadTlaquepaqueAssets();

        if (cancelled || !canvasHostRef.current) return;

        const instance = createTlaquepaqueDescent({
          container: canvasHostRef.current,
          buffer,
          meta,
          isMobile: window.innerWidth < 768,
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
    // En táctil aparece al tocar sin bloquear el scroll vertical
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
          alt="Vista aérea de una calle urbana en Tlaquepaque utilizada para reconstrucción 3D en simulación"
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
              <span>Desplázate para recorrer la nube hasta la huella de aterrizaje.</span>
              <a href="#trabajo">Saltar el descenso</a>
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
          </div>
        )}

        {!staticMode && activeMoment && (
          <div className="landing-moment-dock" aria-live="polite">
            <div
              ref={momentCardRef}
              className={`landing-moment-card${activeMoment.isSafe ? ' is-safe' : ''}`}
            >
              <p className="landing-moment-title">{activeMoment.titulo}</p>
              <p className="landing-moment-text">{activeMoment.texto}</p>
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
