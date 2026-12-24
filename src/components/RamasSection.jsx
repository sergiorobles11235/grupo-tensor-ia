import { useState } from 'react';
import {
  CONSULTANCY_CATEGORIES,
  CONSULTANCY_SERVICES,
  DELIVERY_MODES,
  LAB_LINES,
} from '../data/contenido';

export function RamasSection() {
  const [servicioCat, setServicioCat] = useState('Todos');

  const serviciosVisibles =
    servicioCat === 'Todos'
      ? CONSULTANCY_SERVICES
      : CONSULTANCY_SERVICES.filter((s) => s.categoria === servicioCat);

  return (
    <section className="section section-alt" id="ramas" aria-labelledby="ramas-title">
      <div className="container">
        <div className="section-head">
          <div>
            <h2 id="ramas-title">Qué hacemos</h2>
            <p className="section-desc">
              Dos ramas complementarias bajo un mismo equipo técnico: exploración experimental y
              despliegue confiable en producción.
            </p>
          </div>
        </div>

        <div className="ramas-split">
          <div className="rama-col">
            <div className="rama-header">
              <h3>Laboratorio I+D</h3>
              <p>
                Ciclos cortos de 4 a 8 semanas con código reproducible y métricas abiertas antes de
                recomendar una arquitectura.
              </p>
            </div>
            <ul className="plain-list">
              {LAB_LINES.map((item) => (
                <li key={item.titulo}>
                  <h4>{item.titulo}</h4>
                  <p>{item.desc}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rama-col">
            <div className="rama-header">
              <h3>Consultoría e ingeniería</h3>
              <p>
                Sistemas auditables, bajo control de tu organización y sin dependencias opacas.
              </p>
            </div>

            <div className="filter-row filter-row-compact" role="group" aria-label="Filtrar servicios">
              {CONSULTANCY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill${servicioCat === cat ? ' is-active' : ''}`}
                  aria-pressed={servicioCat === cat}
                  onClick={() => setServicioCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <ul className="plain-list">
              {serviciosVisibles.map((srv) => (
                <li key={srv.titulo}>
                  <h4>{srv.titulo}</h4>
                  <p>{srv.desc}</p>
                </li>
              ))}
            </ul>

            <div className="modes-strip" aria-label="Modalidades de colaboración">
              {DELIVERY_MODES.map((m) => (
                <div key={m.modalidad} className="mode-item">
                  <div className="mode-top">
                    <strong>{m.modalidad}</strong>
                    <span className="mode-time">{m.duracion}</span>
                  </div>
                  <p>{m.entregable}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
