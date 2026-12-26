import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { QUE_HACEMOS } from '../data/contenido';

export function QueHacemosSection({ onSelectContactBranch }) {
  const sectionRef = useRef(null);
  const columnas = [
    { ...QUE_HACEMOS.laboratorio, acento: 'blue' },
    { ...QUE_HACEMOS.consultoria, acento: 'orange' },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Solo líneas con scrub; ningún texto lleva clipPath
      mm.add('(prefers-reduced-motion: no-preference)', () => {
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
      });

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
          {columnas.map((col) => (
            <div key={col.titulo} className={`practice-column is-${col.acento}`}>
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
          ))}
        </div>
      </div>
    </section>
  );
}
