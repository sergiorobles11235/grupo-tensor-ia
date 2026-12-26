import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';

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
        // Controla el descenso 3D de la nube de puntos mediante ScrollTrigger (ida y vuelta)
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

        // Abre progresivamente el velo lateral mientras la cámara pasa de cenital a oblicua
        gsap.fromTo(
          '.landing-scrim',
          { opacity: 1 },
          {
            opacity: 0.56,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: '55% top',
              scrub: 0.5,
            },
          }
        );

        // Desplazamiento horizontal sutil del titular al descender (reversible al subir)
        gsap.fromTo(
          '.landing-opening',
          { xPercent: 0 },
          {
            xPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: runwayRef.current,
              start: 'top top',
              end: '42% top',
              scrub: 0.5,
            },
          }
        );

        // Revelado por barrido horizontal (sin fade hacia arriba) del pie de la huella
        gsap.fromTo(
          '.landing-ground-caption',
          { clipPath: 'inset(0% 100% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: '.landing-ground-caption',
              start: 'top 96%',
              end: 'bottom 88%',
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
            Validado en simulación sobre secuencias urbanas.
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
              <span>Desplázate para descender a la huella de aterrizaje.</span>
              <a href="#trabajo">Saltar el descenso</a>
            </div>
          )}
        </div>

        {!staticMode && (
          <div className="frame landing-ground-caption">
            <p>
              Nube real reconstruida sobre Tlaquepaque a 35 m emulados en simulación.
            </p>
            <p className="landing-ground-metric">
              Suelo seguro y huella verificada de 2.4 m de diámetro.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
