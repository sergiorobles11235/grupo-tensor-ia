import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { EQUIPO } from '../data/contenido';

export function EquipoSection() {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Scrub solo sobre fotografía y líneas estructurales; nunca recorta texto ni monogramas
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.portrait-frame.has-photo',
          { clipPath: 'inset(10% 0% 10% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 92%',
              end: 'top 44%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.portrait-img',
          { scale: 1.1 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 92%',
              end: 'top 44%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.portrait-plate-rule',
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            stagger: 0.16,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 88%',
              end: 'top 46%',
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
      id="equipo"
      ref={sectionRef}
      data-band="light"
      className="band band-light"
      aria-labelledby="equipo-title"
    >
      <div className="frame">
        <div className="band-header">
          <h2 id="equipo-title" className="band-title">
            Equipo
          </h2>
          <p className="band-lead">
            Quienes diseñan los modelos y los experimentos son quienes responden y ejecutan cada
            proyecto en Grupo TensorIA.
          </p>
        </div>

        <ul className="team-list">
          {EQUIPO.map((persona) => {
            const tieneEnlaces = Boolean(persona.github || persona.linkedin);
            return (
              <li key={persona.nombre} className="team-member">
                <div className={`portrait-frame${persona.foto ? ' has-photo' : ''}`}>
                  {persona.foto ? (
                    <img
                      className="portrait-img"
                      src={persona.foto}
                      alt={`Retrato de ${persona.nombre}`}
                      width="800"
                      height="1000"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div
                      className={`portrait-plate is-${persona.acento}`}
                      aria-hidden="true"
                    >
                      <span className="portrait-plate-rule" />
                      <span className="portrait-initials">{persona.siglas}</span>
                    </div>
                  )}
                </div>

                <h3 className="member-name">{persona.nombre}</h3>
                <p className="member-phrase">{persona.frase}</p>

                {tieneEnlaces && (
                  <div className="member-links">
                    {persona.github && (
                      <a href={persona.github} target="_blank" rel="noopener noreferrer">
                        GitHub
                      </a>
                    )}
                    {persona.linkedin && (
                      <a href={persona.linkedin} target="_blank" rel="noopener noreferrer">
                        LinkedIn
                      </a>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
