import { SITE_INFO } from '../config';

export function Footer({ reducedMotion = false, onToggleMotion }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-brand-row">
            <svg
              width="24"
              height="24"
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className="brand-icon"
            >
              <polygon points="14,28 28,14 60,14 46,28" fill="var(--accent)" />
              <polygon points="14,35 36,35 36,49 14,49" fill="var(--signal)" />
              <polygon points="42,42 70,14 106,14 106,28 76,28 56,48 56,92 42,106" fill="var(--accent)" />
              <polygon points="63,51 79,35 106,35 92,49 85,49 77,57 77,92 63,106" fill="var(--signal)" />
            </svg>
            <strong className="brand-name">Grupo Tensor<span className="brand-ia">IA</span></strong>
          </div>
          <span>Laboratorio e ingeniería en inteligencia artificial</span>
        </div>

        <nav className="footer-nav" aria-label="Enlaces del pie de página">
          <a href="#demos">Demos</a>
          <a href="#ramas">Qué hacemos</a>
          <a href="#equipo">Equipo</a>
          <a href="#contacto">Contacto</a>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {onToggleMotion && (
            <button
              type="button"
              className="motion-toggle"
              onClick={onToggleMotion}
              aria-pressed={reducedMotion}
            >
              {reducedMotion ? 'Activar animaciones' : 'Reducir movimiento'}
            </button>
          )}
          <p className="footer-copy">© {SITE_INFO.anio} {SITE_INFO.nombre}</p>
        </div>
      </div>
    </footer>
  );
}
