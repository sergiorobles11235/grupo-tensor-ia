import { useEffect, useRef, useState } from 'react';
import { SITE_INFO } from '../config';

export function HeroSection() {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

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
        <div className="hero-scrim" />
      </div>

      <div className="container hero-content">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title">
            Ingeniería e investigación en IA que se demuestra en movimiento
          </h1>
          <p className="hero-lead">
            En Grupo Tensor IA combinamos un laboratorio de investigación aplicada con consultoría de
            ingeniería para convertir prototipos complejos en sistemas verificables.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#demos">
              Ver demos
            </a>
            <a className="btn btn-ghost" href="#contacto">
              Contactar
            </a>
          </div>
        </div>

        <div className="hero-meta">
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
