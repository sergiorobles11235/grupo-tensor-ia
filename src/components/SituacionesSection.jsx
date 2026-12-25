import { useState } from 'react';
import { SITUATIONS } from '../data/contenido';

export function SituacionesSection() {
  const [openId, setOpenId] = useState(SITUATIONS[0].id);

  const handleToggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="section section-alt" id="situaciones" aria-labelledby="situaciones-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="situaciones-title">¿Te suena familiar?</h2>
            <p className="section-desc">
              Problemas frecuentes que resolvemos antes de escribir una sola línea de código.
            </p>
          </div>
        </div>

        <div className="sit-grid" data-reveal>
          {SITUATIONS.map((item, i) => {
            const isOpen = openId === item.id;
            return (
              <article
                key={item.id}
                className={`sit-card${isOpen ? ' is-open' : ''}`}
                style={{ '--i': i }}
              >
                <button
                  type="button"
                  className="sit-cita"
                  aria-expanded={isOpen}
                  aria-controls={`sit-resp-${item.id}`}
                  onClick={() => handleToggle(item.id)}
                >
                  <div className="sit-cita-body">
                    <span className="sit-num">{item.numero}</span>
                    <h3>“{item.cita}”</h3>
                  </div>
                  <span className="sit-toggle" aria-hidden="true" />
                </button>
                <div className="sit-resp" id={`sit-resp-${item.id}`}>
                  <span className="sit-kicker">Qué hacemos</span>
                  <p>{item.respuesta}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="sit-remate" data-reveal>
          <p>Muchas situaciones, un mismo punto de partida: diagnóstico técnico honesto.</p>
          <a className="btn btn-primary" href="#contacto">
            Hablemos de tu caso
          </a>
        </div>
      </div>
    </section>
  );
}
