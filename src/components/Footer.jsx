import { SITE_INFO } from '../config';

export function Footer() {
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

        <p className="footer-copy">© {SITE_INFO.anio} {SITE_INFO.nombre}</p>
      </div>
    </footer>
  );
}
