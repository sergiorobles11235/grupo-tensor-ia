import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';

const DESCENT_PHASES = [
  {
    id: 'reconstruccion',
    titulo: 'Reconstrucción',
    texto:
      'Nube real de 34,000 puntos reconstruida desde una sola cámara RGB a altitud emulada de 35 m.',
  },
  {
    id: 'elevacion',
    titulo: 'Elevación',
    texto:
      'Altura del terreno sobre el suelo, desde la plaza plana hasta copas y fachadas de 16 m.',
  },
  {
    id: 'suelo',
    titulo: 'Suelo y obstáculos',
    texto:
      'Separa el suelo firme en verde de los volúmenes elevados y las irregularidades del terreno.',
  },
  {
    id: 'riesgo',
    titulo: 'Riesgo',
    texto:
      'Proyecta la segmentación semántica sobre el volumen y descarta vehículos, vegetación y techos.',
  },
];

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function LandingHero() {
  const runwayRef = useRef(null);
  const canvasHostRef = useRef(null);
  const controllerRef = useRef(null);
  const progressRef = useRef(0);
  const [sceneReady, setSceneReady] = useState(false);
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
      } else {
        setStaticMode(false);
      }
    };

    updatePreference();
    mq.addEventListener('change', updatePreference);
    return () => mq.removeEventListener('change', updatePreference);
  }, []);

  useGSAP(
    () => {
      if (staticMode) return undefined;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Controla las 4 fases y el acercamiento final de la cámara mediante ScrollTrigger (ida y vuelta)
        ScrollTrigger.create({
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            controllerRef.current?.setProgress(self.progress);
          },
        });

        // Retira el velo lateral conforme desciende para dejar el acercamiento final despejado
        gsap.fromTo(
          '.landing-scrim',
          { opacity: 1 },
          {
            opacity: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: '82% top',
              scrub: 0.5,
            },
          }
        );

        // Solo las líneas de cada fase usan scrub; ningún texto lleva clipPath
        const phaseRules = gsap.utils.toArray('.landing-phase-rule');
        phaseRules.forEach((ruleEl) => {
          gsap.fromTo(
            ruleEl,
            { scaleX: 0 },
            {
              scaleX: 1,
              transformOrigin: 'left center',
              ease: 'none',
              scrollTrigger: {
                trigger: ruleEl.parentElement,
                start: 'top 90%',
                end: 'top 45%',
                scrub: 0.5,
              },
            }
          );
        });
      });

      return () => mm.revert();
    },
    { scope: runwayRef, dependencies: [staticMode] }
  );

  useEffect(() => {
    if (staticMode) return undefined;

    let cancelled = false;
    let resizeObserver = null;

    const startDeferredScene = async () => {
      try {
        const [{ createTlaquepaqueDescent }, binRes, metaRes] = await Promise.all([
          import('../scene/TlaquepaqueDescent.js'),
          fetch('./data/tlaquepaque-cloud.bin'),
          fetch('./data/tlaquepaque-meta.json'),
        ]);

        if (!binRes.ok || !metaRes.ok) {
          throw new Error('No se pudo cargar la nube de puntos.');
        }

        const [buffer, meta] = await Promise.all([
          binRes.arrayBuffer(),
          metaRes.json(),
        ]);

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
        });

        controllerRef.current = instance;
        instance.setProgress(progressRef.current);
        window.addEventListener('resize', instance.resize);

        if (typeof ResizeObserver !== 'undefined' && canvasHostRef.current) {
          resizeObserver = new ResizeObserver(() => controllerRef.current?.resize());
          resizeObserver.observe(canvasHostRef.current);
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
    };
  }, [staticMode]);

  return (
    <section
      id="inicio"
      data-band="dark"
      ref={runwayRef}
      className={`landing-runway${staticMode ? ' is-static' : ''}`}
      aria-labelledby="hero-title"
    >
      <div className="landing-stage">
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
      </div>

      <div className="landing-flow">
        <div className="frame landing-opening">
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
              <span>Desplázate para recorrer las cuatro fases hasta la huella de aterrizaje.</span>
              <a href="#trabajo">Saltar el descenso</a>
            </div>
          )}
        </div>

        {!staticMode && (
          <>
            <ol className="frame landing-phases" aria-label="Fases del descenso sobre la nube 3D">
              {DESCENT_PHASES.map((fase) => (
                <li key={fase.id} className="landing-phase-stop">
                  <div className="landing-phase-panel">
                    <span className="landing-phase-rule" aria-hidden="true" />
                    <p className="landing-phase-name">{fase.titulo}</p>
                    <p className="landing-phase-text">{fase.texto}</p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Tramo final despejado: ningún texto tapa la huella de 2.4 m */}
            <div className="landing-touchdown-clear" aria-hidden="true" />
          </>
        )}
      </div>
    </section>
  );
}
