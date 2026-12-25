import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * La pastilla deslizante se usa cuando los filtros caben en una sola fila.
 */
export function FilterBar({ options, active, onSelect, label }) {
  const barRef = useRef(null);
  const [clipVars, setClipVars] = useState({ left: 0, rightInset: 0, ready: false, wrapped: false });

  const measureButton = (btn) => {
    const bar = barRef.current;
    if (!bar || !btn) return;
    const barRect = bar.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (barRect.width <= 0) return;
    const lastButton = bar.querySelector('button:last-of-type');
    const wrapped = bar.firstElementChild.offsetTop !== lastButton.offsetTop;
    if (wrapped) {
      setClipVars({ left: 0, rightInset: 0, ready: false, wrapped: true });
      return;
    }
    // Compensar los 4px de padding interior del contenedor .filtros-capa-activa
    const innerLeft = barRect.left + bar.clientLeft + 4;
    const innerWidth = bar.clientWidth - 8;
    const leftPx = Math.max(0, btnRect.left - innerLeft);
    const rightInsetPx = Math.max(0, innerWidth - (leftPx + btnRect.width));
    setClipVars({ left: leftPx, rightInset: rightInsetPx, ready: true, wrapped: false });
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
      className={`filtros-bar${clipVars.ready ? ' is-ready' : ''}${clipVars.wrapped ? ' is-wrapped' : ''}`}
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
          onClick={() => onSelect(opt)}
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
