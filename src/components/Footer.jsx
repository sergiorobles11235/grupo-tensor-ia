import { SITE_INFO } from '../config';

export function Footer({ reducedMotion = false, onToggleMotion }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <strong>{SITE_INFO.nombre}</strong>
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
