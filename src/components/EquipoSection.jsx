import { TEAM_MEMBERS } from '../data/contenido';

export function EquipoSection() {
  return (
    <section className="section" id="equipo" aria-labelledby="equipo-title">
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
          {TEAM_MEMBERS.map((member, i) => (
            <li key={member.nombre} className="team-item" style={{ '--i': i }}>
              <h3>{member.nombre}</h3>
              <p className="team-role">{member.rol}</p>
              <p className="team-focus">{member.enfoque}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
