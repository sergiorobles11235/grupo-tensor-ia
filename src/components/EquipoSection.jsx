import { useEffect, useState } from 'react';
import { TEAM_MEMBERS } from '../data/contenido';

export function EquipoSection() {
  const [flippedName, setFlippedName] = useState(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setFlippedName(null);
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.closest('.team-card')) {
          active.blur();
        }
      }
    };

    const handleClickOutside = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('.team-card')) {
        setFlippedName(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const toggleCard = (memberName, cardEl) => {
    setFlippedName((prev) => {
      const next = prev === memberName ? null : memberName;
      if (next === null && cardEl instanceof HTMLElement) {
        cardEl.blur();
      }
      return next;
    });
  };

  const handleCardClick = (event, memberName) => {
    if (event.target instanceof Element && event.target.closest('a')) return;
    toggleCard(memberName, event.currentTarget);
  };

  const handleCardKeyDown = (event, memberName) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleCard(memberName, event.currentTarget);
    }
  };

  return (
    <section className="section section-alt" id="equipo" aria-labelledby="equipo-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="equipo-title">Equipo</h2>
            <p className="section-desc">
              Quienes diseñan la arquitectura técnica son quienes la construyen, prueban y llevan a
              producción, sin intermediarios.
            </p>
          </div>
        </div>

        <ul className="team-grid" data-reveal>
          {TEAM_MEMBERS.map((member, i) => {
            const isFlipped = flippedName === member.nombre;
            return (
              <li key={member.nombre} className="team-item" style={{ '--i': i }}>
                <article
                  className={`team-card${isFlipped ? ' is-flipped' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-expanded={isFlipped}
                  aria-label={`Tarjeta de presentación de ${member.nombre}`}
                  onClick={(event) => handleCardClick(event, member.nombre)}
                  onKeyDown={(event) => handleCardKeyDown(event, member.nombre)}
                >
                  <div className="team-face team-front">
                    <span className="team-sigla" aria-hidden={!member.foto}>
                      {member.foto ? (
                        <span className="team-sigla-media">
                          <img src={member.foto} alt={`Retrato de ${member.nombre}`} loading="lazy" />
                        </span>
                      ) : (
                        <span>{member.siglas}</span>
                      )}
                    </span>
                    <div className="team-front-text">
                      <h3>{member.nombre}</h3>
                      <p className="team-role">{member.rol}</p>
                      <p className="team-focus">{member.enfoque}</p>
                    </div>
                    <span className="team-hint" aria-hidden="true" />
                  </div>

                  <div className="team-face team-back">
                    <div className="team-back-head">
                      <span className="team-back-name">{member.nombre}</span>
                      <span className="team-role">{member.rol}</span>
                    </div>
                    <p className="team-bio">{member.bio}</p>
                    {member.enlaces?.length > 0 && (
                      <div className="team-links">
                        {member.enlaces.map((link) => (
                          <a
                            key={link.href}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {link.label}
                          </a>
                        ))}
                      </div>
                    )}
                    <span className="team-tag">{member.etiqueta}</span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
