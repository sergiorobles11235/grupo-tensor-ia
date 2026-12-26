import { useEffect, useState } from 'react';

// Activa el resaltado tactil en el bloque tocado sin bloquear el scroll
export function useTouchHighlight() {
  const [touchedKey, setTouchedKey] = useState(null);

  useEffect(() => {
    if (touchedKey === null) return undefined;

    const clearOnOutsideTouch = (event) => {
      if (event.pointerType !== 'touch') return;
      const target = event.target;
      if (target && typeof target.closest === 'function') {
        const host = target.closest('[data-touch-key]');
        if (host && host.getAttribute('data-touch-key') === String(touchedKey)) {
          return;
        }
      }
      setTouchedKey(null);
    };

    const timerId = window.setTimeout(() => {
      setTouchedKey(null);
    }, 1800);

    window.addEventListener('pointerdown', clearOnOutsideTouch, { passive: true });
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('pointerdown', clearOnOutsideTouch);
    };
  }, [touchedKey]);

  const getTouchProps = (key) => ({
    'data-touch-key': String(key),
    onPointerDown: (event) => {
      if (event.pointerType === 'touch') {
        setTouchedKey(String(key));
      }
    },
  });

  const isTouched = (key) => touchedKey === String(key);

  return { getTouchProps, isTouched };
}
