export function HeroSection({ paused = false, onTogglePause }) {
  return (
    <section className="hero" id="inicio" aria-labelledby="hero-title">
      <div className="hero-scrim" aria-hidden="true" />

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
            Escena WebGL en tiempo real · Grupo Tensor IA
          </span>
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
