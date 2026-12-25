import { useState } from 'react';
import {
  CONSULTANCY_CATEGORIES,
  CONSULTANCY_SERVICES,
  DELIVERY_MODES,
  LAB_LINES,
} from '../data/contenido';
import { FilterBar } from './FilterBar';
import { ConsultancyCompassArt, LabPrismArt } from './Instruments';

const COMPASS_ANGLES = {
  Todos: 20,
  Estrategia: 11,
  Ingeniería: 28,
  Gobierno: 15,
};

export function RamasSection() {
  const [servicioCat, setServicioCat] = useState('Todos');
  const [enteringTitles, setEnteringTitles] = useState(() => new Set());

  const serviciosVisibles =
    servicioCat === 'Todos'
      ? CONSULTANCY_SERVICES
      : CONSULTANCY_SERVICES.filter((s) => s.categoria === servicioCat);

  const handleSelectCat = (cat) => {
    if (cat === servicioCat) return;
    const currentTitles = new Set(serviciosVisibles.map((s) => s.titulo));
    const nextList =
      cat === 'Todos'
        ? CONSULTANCY_SERVICES
        : CONSULTANCY_SERVICES.filter((s) => s.categoria === cat);
    const newlyAdded = new Set(
      nextList.filter((s) => !currentTitles.has(s.titulo)).map((s) => s.titulo)
    );
    setEnteringTitles(newlyAdded);
    setServicioCat(cat);
  };

  const compassAngle = COMPASS_ANGLES[servicioCat] ?? 20;

  return (
    <section className="section" id="ramas" aria-labelledby="ramas-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="ramas-title">Qué hacemos</h2>
            <p className="section-desc">
              Dos ramas complementarias bajo un mismo equipo técnico: exploración experimental y
              despliegue confiable en producción.
            </p>
          </div>
        </div>

        <div className="ramas-split">
          <div className="rama-col" data-reveal>
            <span className="gt-corners" aria-hidden="true" />
            <div className="rama-header rama-header-flex">
              <div>
                <h3>Laboratorio I+D</h3>
                <p>
                  Ciclos cortos de 4 a 8 semanas con código reproducible y métricas abiertas antes de
                  recomendar una arquitectura.
                </p>
              </div>
              <LabPrismArt />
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

          <div className="rama-col" data-reveal>
            <span className="gt-corners" aria-hidden="true" />
            <div className="rama-header rama-header-flex">
              <div>
                <h3>Consultoría e ingeniería</h3>
                <p>
                  Sistemas auditables, bajo control de tu organización y sin dependencias opacas.
                </p>
                <p className="compas-readout" aria-hidden="true">
                  Enfoque: {servicioCat} · apertura {compassAngle * 2}°
                </p>
              </div>
              <ConsultancyCompassArt angle={compassAngle} />
            </div>

            <div className="filter-row-compact">
              <FilterBar
                options={CONSULTANCY_CATEGORIES}
                active={servicioCat}
                onSelect={handleSelectCat}
                label="Filtrar servicios de consultoría"
              />
            </div>

            <ul className="plain-list">
              {serviciosVisibles.map((srv, i) => (
                <li
                  key={srv.titulo}
                  className={enteringTitles.has(srv.titulo) ? 'entra-nuevo' : undefined}
                  style={{ '--i': i }}
                >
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
