import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { EQUIPO } from '../data/contenido';
import { useTouchHighlight } from '../hooks/useTouchHighlight';

export function EquipoSection() {
  const sectionRef = useRef(null);
  const { getTouchProps, isTouched } = useTouchHighlight();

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

          // Titulo siguiendo el scroll (120 px horizontal escritorio / -44 px desde arriba movil, sin encimar el parrafo)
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

          // Bloques de integrantes: alternando lados 160 px escritorio / 80 px vertical movil, sin scrub
          const members = gsap.utils.toArray('.team-member');
          gsap.fromTo(
            members,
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
                trigger: '.team-list',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );

          // Retratos fotograficos: parallax con scrub y zoom de 1.15 a 1 dentro de su marco
          const portraitImgs = gsap.utils.toArray('.portrait-img');
          portraitImgs.forEach((img) => {
            const frame = img.closest('.portrait-frame');
            gsap.fromTo(
              img,
              { scale: 1.15, yPercent: desktop ? -6 : -3 },
              {
                scale: 1,
                yPercent: desktop ? 6 : 3,
                ease: 'none',
                scrollTrigger: {
                  trigger: frame || img,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.6,
                },
              }
            );
          });

          const plateRules = gsap.utils.toArray('.portrait-plate-rule');
          if (plateRules.length > 0) {
            gsap.fromTo(
              plateRules,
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
          }
        }
      );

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
            const touchKey = `team-${persona.nombre}`;
            return (
              <li key={persona.nombre} className="team-member">
                <div
                  tabIndex={tieneEnlaces ? undefined : 0}
                  className={`team-card lift-card is-light-lift${
                    isTouched(touchKey) ? ' is-touched' : ''
                  }`}
                  {...getTouchProps(touchKey)}
                >
                  <div className={`portrait-frame${persona.foto ? ' has-photo' : ''}`}>
                    <div className="portrait-zoom-wrap">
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
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
