import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Barra de filtros con pastilla deslizante recortada por clip-path,
 * adaptada del prototipo editorial para garantizar contraste exacto en cada letra.
 */
export function FilterBar({ options, active, onSelect, label }) {
  const barRef = useRef(null);
  const [clipVars, setClipVars] = useState({ left: 0, rightInset: 100, ready: false });

  const measureButton = (btn) => {
    const bar = barRef.current;
    if (!bar || !btn) return;
    const barRect = bar.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (barRect.width <= 0) return;
    // Compensar los 4px de padding interior del contenedor .filtros-capa-activa
    const innerLeft = barRect.left + 4;
    const innerWidth = barRect.width - 8;
    const leftPx = Math.max(0, btnRect.left - innerLeft);
    const rightInsetPx = Math.max(0, innerWidth - (leftPx + btnRect.width));
    setClipVars({ left: leftPx, rightInset: rightInsetPx, ready: true });
  };

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const activeBtn = bar.querySelector('[aria-pressed="true"]');
    if (activeBtn) measureButton(activeBtn);
  }, [active]);

  useEffect(() => {
    const sync = () => {
      const bar = barRef.current;
      if (!bar) return;
      const activeBtn = bar.querySelector('[aria-pressed="true"]');
      if (activeBtn) measureButton(activeBtn);
    };
    window.addEventListener('resize', sync);
    if (document.fonts?.ready) {
      document.fonts.ready.then(sync).catch(() => {});
    }
    return () => window.removeEventListener('resize', sync);
  }, []);

  return (
    <div
      className={`filtros-bar${clipVars.ready ? ' is-ready' : ''}`}
      ref={barRef}
      role="group"
      aria-label={label}
      style={{
        '--pill-l': `${clipVars.left.toFixed(2)}px`,
        '--pill-r': `${clipVars.rightInset.toFixed(2)}px`,
      }}
    >
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className="filtro-btn"
          aria-pressed={active === opt}
          onClick={(e) => {
            measureButton(e.currentTarget);
            onSelect(opt);
          }}
        >
          <span>{opt}</span>
        </button>
      ))}

      <div className="filtros-capa-activa" aria-hidden="true">
        {options.map((opt) => (
          <span key={opt} className="filtro-btn-espejo">
            <span>{opt}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
