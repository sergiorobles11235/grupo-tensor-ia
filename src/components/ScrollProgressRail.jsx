export const RAIL_CHAPTERS = [
  { id: 'inicio', label: 'Inicio', greek: 'α' },
  { id: 'demos', label: 'Demos', greek: 'β' },
  { id: 'situaciones', label: 'Situaciones', greek: 'γ' },
  { id: 'ramas', label: 'Qué hacemos', greek: 'δ' },
  { id: 'equipo', label: 'Equipo', greek: 'ε' },
  { id: 'compromisos', label: 'Compromisos', greek: 'ζ' },
  { id: 'contacto', label: 'Contacto', greek: 'η' },
];

export function ScrollProgressRail({ activeId }) {
  const activeIndex = Math.max(
    0,
    RAIL_CHAPTERS.findIndex((ch) => ch.id === activeId)
  );

  return (
    <nav
      className="progress-rail"
      aria-label="Progreso de secciones"
      style={{ '--rail-idx': activeIndex }}
    >
      <div className="progress-rail-list">
        <span className="progress-rail-diamond" aria-hidden="true" />
        {RAIL_CHAPTERS.map((ch) => {
          const isCurrent = activeId === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              data-rail-id={ch.id}
              aria-current={isCurrent ? 'true' : undefined}
              style={{ '--cap-prog': isCurrent ? '0.35' : '0' }}
            >
              <span>{ch.label}</span>
              <i aria-hidden="true" />
              <em>{ch.greek}</em>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
