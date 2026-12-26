import { SITE_INFO } from '../config';

export function SiteFooter() {
  return (
    <footer className="site-footer" data-band="dark">
      <div className="frame footer-inner">
        <p>
          {SITE_INFO.nombre}, {SITE_INFO.anio}.
        </p>
        <a href="#inicio">Volver arriba</a>
      </div>
    </footer>
  );
}
