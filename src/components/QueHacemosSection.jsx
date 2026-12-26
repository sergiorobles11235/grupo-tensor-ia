import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { QUE_HACEMOS } from '../data/contenido';
import { useTouchHighlight } from '../hooks/useTouchHighlight';

export function QueHacemosSection({ onSelectContactBranch }) {
  const sectionRef = useRef(null);
  const { getTouchProps, isTouched } = useTouchHighlight();
  const columnas = [
    { ...QUE_HACEMOS.laboratorio, acento: 'blue' },
    { ...QUE_HACEMOS.consultoria, acento: 'orange' },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          // Titulo desplazandose ~120 px en escritorio (-44 px desde arriba en movil, sin encimar el parrafo)
          gsap.fromTo(
            '.band-title',
            desktop ? { x: 120, y: 0 } : { x: 0, y: -44 },
            {
              x: 0,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top 92%',
                end: 'top 30%',
                scrub: 0.5,
              },
            }
          );

          // Reglas estructurales con scrub
          gsap.fromTo(
            '.practice-top-rule',
            { scaleX: 0 },
            {
              scaleX: 1,
              transformOrigin: 'left center',
              stagger: 0.16,
              ease: 'none',
              scrollTrigger: {
                trigger: '.practice-grid',
                start: 'top 90%',
                end: 'top 46%',
                scrub: 0.6,
              },
            }
          );

          gsap.fromTo(
            '.practice-pullout-bar',
            { scaleY: 0 },
            {
              scaleY: 1,
              transformOrigin: 'top center',
              ease: 'none',
              scrollTrigger: {
                trigger: '.practice-pullout',
                start: 'top 92%',
                end: 'top 56%',
                scrub: 0.6,
              },
            }
          );

          // Columnas entrando desde lados alternados (160 px escritorio / 80 px vertical movil), sin scrub
          const cols = gsap.utils.toArray('.practice-column');
          gsap.fromTo(
            cols,
            {
              x: (i) => (desktop ? (i % 2 === 0 ? -160 : 160) : 0),
              y: desktop ? 0 : 80,
              scale: 0.85,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              stagger: 0.15,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.practice-grid',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="que-hacemos"
      ref={sectionRef}
      data-band="dark"
      className="band band-dark"
      aria-labelledby="que-hacemos-title"
    >
      <div className="frame">
        <div className="band-header">
          <h2 id="que-hacemos-title" className="band-title">
            Qué hacemos
          </h2>
          <p className="band-lead">
            Un solo equipo técnico dividido en dos frentes claros: investigación aplicada y
            consultoría de ingeniería en IA.
          </p>
        </div>

        <div className="practice-grid">
          {columnas.map((col) => {
            const touchKey = `practice-${col.titulo}`;
            return (
              <div key={col.titulo} className={`practice-column is-${col.acento}`}>
                <div
                  className={`practice-surface lift-card is-dark-lift${
                    isTouched(touchKey) ? ' is-touched' : ''
                  }`}
                  {...getTouchProps(touchKey)}
                >
                  <span className="practice-top-rule" aria-hidden="true" />
                  <h3 className="practice-heading">{col.titulo}</h3>
                  <p className="practice-desc">{col.descripcion}</p>

                  <ul className="practice-lines">
                    {col.lineas.map((linea) => (
                      <li key={linea}>{linea}</li>
                    ))}
                  </ul>

                  {col.principio && (
                    <div className="practice-pullout">
                      <span className="practice-pullout-bar" aria-hidden="true" />
                      <p className="practice-pullout-lead">{col.principio}</p>
                      <p className="practice-pullout-body">{col.principioDetalle}</p>
                    </div>
                  )}

                  <div className="practice-collab">
                    <p>{col.colaboracion}</p>
                    <a
                      className="practice-action"
                      href="#contacto"
                      onClick={() => onSelectContactBranch(col.ramaContacto)}
                    >
                      {col.ctaTexto}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
