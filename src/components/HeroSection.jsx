import { useEffect, useRef, useState } from 'react';
import { SITE_INFO } from '../config';

export function HeroSection({ reducedMotion = false }) {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(() => {
    try {
      return reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (reducedMotion) {
      setPaused(true);
    }
  }, [reducedMotion]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (paused) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        setPaused(true);
      });
    }
  }, [paused]);

  return (
    <section className="hero" id="inicio" aria-labelledby="hero-title">
      <div className="hero-media" aria-hidden="true">
        <div className="hero-media-layer">
          <video
            ref={videoRef}
            className="hero-video"
            src={SITE_INFO.heroLoopSrc}
            poster={SITE_INFO.heroPosterSrc}
            muted
            loop
            playsInline
            preload="metadata"
          />
        </div>
        <div className="hero-scrim" />
      </div>

      <div className="container hero-content">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title titular-mascara">
            <span className="titular-linea" data-hero-step="1">
              Ingeniería e investigación en IA que se demuestra en movimiento
              <span className="hero-cursor" aria-hidden="true" />
            </span>
          </h1>
          <p className="hero-lead" data-hero-step="2">
            En Grupo Tensor IA combinamos un laboratorio de investigación aplicada con consultoría de
            ingeniería para convertir prototipos complejos en sistemas verificables.
          </p>
          <div className="hero-actions" data-hero-step="3">
            <a className="btn btn-primary" href="#demos">
              Ver demos
            </a>
            <a className="btn btn-ghost" href="#contacto">
              Contactar
            </a>
          </div>
        </div>

        <div className="hero-meta" data-hero-step="3">
          <span className="hero-caption">
            Loop de demostración: ViVa-SAFELAND en Tlaquepaque
          </span>
          <button
            type="button"
            className="hero-pause-btn"
            onClick={() => setPaused((prev) => !prev)}
            aria-pressed={paused}
          >
            {paused ? 'Reanudar video' : 'Pausar video'}
          </button>
        </div>
      </div>
    </section>
  );
}
