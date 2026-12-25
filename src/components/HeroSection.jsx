function PlayIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5L8 5.5z" />
    </svg>
  );
}

export function HeroSection({ paused = false, onTogglePause, onPlayFeatured, featuredDuration = '2:20' }) {
  return (
    <section className="hero" id="inicio" aria-labelledby="hero-title">
      <div className="hero-scrim" aria-hidden="true" />

      <div className="container hero-content">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title titular-mascara">
            <span className="titular-linea" data-hero-step="1">
              Investigación e ingeniería en IA
              <span className="hero-cursor" aria-hidden="true" />
            </span>
          </h1>
          <p className="hero-lead" data-hero-step="2">
            Laboratorio I+D y consultoría técnica para convertir prototipos complejos en sistemas
            verificables que funcionan en escenarios reales.
          </p>
          <div className="hero-actions" data-hero-step="3">
            <button
              type="button"
              className="btn btn-primary btn-with-icon"
              onClick={onPlayFeatured}
            >
              <PlayIcon />
              <span>Ver demo principal ({featuredDuration})</span>
            </button>
            <a className="btn btn-ghost" href="#contacto">
              Contactar
            </a>
          </div>
        </div>

        <div className="hero-meta" data-hero-step="3">
          <button
            type="button"
            className="hero-pause-btn"
            onClick={onTogglePause}
            aria-pressed={paused}
          >
            {paused ? 'Reanudar fondo 3D' : 'Pausar fondo 3D'}
          </button>
        </div>
      </div>
    </section>
  );
}
