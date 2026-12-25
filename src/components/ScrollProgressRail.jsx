export const RAIL_CHAPTERS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'demos', label: 'Demos' },
  { id: 'situaciones', label: 'Situaciones' },
  { id: 'ramas', label: 'Qué hacemos' },
  { id: 'equipo', label: 'Equipo' },
  { id: 'compromisos', label: 'Compromisos' },
  { id: 'contacto', label: 'Contacto' },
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
              style={{ '--cap-prog': isCurrent ? '0.4' : '0' }}
            >
              <span>{ch.label}</span>
              <i aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
