export function EngravingDefs() {
  return (
    <svg className="gt-art-defs" aria-hidden="true" focusable="false">
      <defs>
        <pattern
          id="gt-hd"
          width="6"
          height="6"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="0.7" opacity="0.28" />
        </pattern>
      </defs>
    </svg>
  );
}

/**
 * Prisma óptico — representa el Laboratorio I+D.
 * Los rayos se trazan al entrar en vista y el anillo orbital gira al hover.
 */
export function LabPrismArt() {
  return (
    <svg
      viewBox="0 0 120 108"
      className="gt-art gt-prisma"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="ink hair" cx="60" cy="54" r="42" />
      <circle className="ink thin gt-prisma-orbita" cx="60" cy="54" r="30" strokeDasharray="3 3" />
      <polygon className="pf" points="60,18 94,80 26,80" />
      <polygon className="hatch" points="60,18 94,80 60,80" />
      <line className="acc-stroke gt-rayo gt-rayo-in" pathLength="1" x1="10" y1="48" x2="43" y2="48" />
      <line className="ink thin gt-rayo gt-rayo-mid" pathLength="1" x1="43" y1="48" x2="78" y2="54" />
      <line className="acc-stroke gt-rayo gt-rayo-out1" pathLength="1" x1="78" y1="54" x2="110" y2="41" />
      <line className="ink thin gt-rayo gt-rayo-out2" pathLength="1" x1="78" y1="54" x2="110" y2="67" />
      <circle className="acc-fill" cx="60" cy="18" r="2.6" />
      <circle className="acc-fill gt-prisma-pulso" cx="110" cy="41" r="2.2" />
    </svg>
  );
}

/**
 * Compás calibrado — representa Consultoría e ingeniería.
 * Recalibra dinámicamente su ángulo de apertura según el filtro activo.
 */
export function ConsultancyCompassArt({ angle = 20 }) {
  return (
    <svg
      viewBox="0 0 120 108"
      className="gt-art gt-compas"
      style={{ '--compas-ang': `${angle}deg` }}
      aria-hidden="true"
      focusable="false"
    >
      <rect className="pf" x="22" y="24" width="76" height="68" />
      <rect className="hatch" x="60" y="24" width="38" height="68" />
      <line className="ink thin" x1="22" y1="92" x2="98" y2="24" />
      <path className="acc-stroke gt-compas-arco" pathLength="1" d="M36 62a28 28 0 0 0 48 0" />
      <g className="gt-compas-pierna-izq">
        <line className="ink" x1="60" y1="14" x2="60" y2="88" />
        <circle className="acc-fill" cx="60" cy="88" r="1.6" />
      </g>
      <g className="gt-compas-pierna-der">
        <line className="ink" x1="60" y1="14" x2="60" y2="88" />
        <circle className="acc-fill" cx="60" cy="88" r="1.6" />
      </g>
      <circle className="pf" cx="60" cy="14" r="5" />
      <circle className="acc-fill" cx="60" cy="14" r="2" />
    </svg>
  );
}
