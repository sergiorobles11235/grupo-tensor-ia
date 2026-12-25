import { COMMITMENTS } from '../data/contenido';

export function CompromisosSection() {
  return (
    <section className="section" id="compromisos" aria-labelledby="compromisos-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="compromisos-title">Tres compromisos técnicos</h2>
            <p className="section-desc">
              Reglas claras desde el primer día para que el sistema funcione en producción y siga
              siendo tuyo.
            </p>
          </div>
        </div>

        <div className="comp-grid" data-reveal>
          {COMMITMENTS.map((item, i) => (
            <article
              key={item.numero}
              className={`comp-card${item.destacado ? ' comp-card-accent' : ''}`}
              style={{ '--i': i }}
            >
              <span className="comp-num">{item.numero}</span>
              <h3>{item.titulo}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
