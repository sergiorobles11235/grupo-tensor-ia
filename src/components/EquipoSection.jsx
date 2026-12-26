import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { EQUIPO } from '../data/contenido';

export function EquipoSection() {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Apertura de obturador sobre los tres marcos 4:5 (ida y vuelta con scroll)
        gsap.fromTo(
          '.portrait-frame',
          { clipPath: 'inset(12% 0% 12% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            stagger: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 92%',
              end: 'top 42%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.portrait-media-inner',
          { scale: 1.1 },
          {
            scale: 1,
            stagger: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 92%',
              end: 'top 42%',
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
              start: 'top 86%',
              end: 'top 44%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.portrait-initials',
          { clipPath: 'inset(0% 100% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            stagger: 0.16,
            ease: 'none',
            scrollTrigger: {
              trigger: '.team-list',
              start: 'top 82%',
              end: 'top 42%',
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
                <div className="portrait-frame">
                  {persona.foto ? (
                    <img
                      className="portrait-img portrait-media-inner"
                      src={persona.foto}
                      alt={`Retrato de ${persona.nombre}`}
                      width="800"
                      height="1000"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div
                      className={`portrait-plate portrait-media-inner is-${persona.acento}`}
                      role="img"
                      aria-label={`Lámina provisional de ${persona.nombre}`}
                    >
                      <span className="portrait-plate-rule" aria-hidden="true" />
                      <div className="portrait-plate-foot">
                        <span className="portrait-initials" aria-hidden="true">
                          {persona.siglas}
                        </span>
                        <span className="portrait-caption">Retrato por integrar</span>
                      </div>
                    </div>
                  )}
                </div>

                <h3 className="member-name">{persona.nombre}</h3>
                <p className="member-phrase">{persona.frase}</p>

                {tieneEnlaces ? (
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
                ) : (
                  <p className="member-links-pending">GitHub y LinkedIn por agregar</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
