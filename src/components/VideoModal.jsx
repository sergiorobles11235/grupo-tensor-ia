import { useEffect, useRef } from 'react';

export function VideoModal({ video, onClose }) {
  const closeBtnRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const prevFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button, [href], iframe, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [onClose]);

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-video-title"
      onClick={handleBackdrop}
    >
      <div className="modal-panel" ref={dialogRef}>
        <div className="modal-head">
          <div>
            <p className="meta-line">
              <span>{video.categoria}</span>
              <span className="sep" aria-hidden="true">/</span>
              <span>{video.duracion}</span>
              <span className="sep" aria-hidden="true">/</span>
              <span>{video.fecha}</span>
            </p>
            <h3 id="modal-video-title">{video.titulo}</h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            Cerrar
          </button>
        </div>

        <div className="modal-media">
          {video.youtubeId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
              title={video.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="modal-poster-fallback">
              <img src={video.poster} alt={`Vista previa de ${video.titulo}`} />
              <div className="fallback-banner">
                <strong>Video listo para publicar en YouTube</strong>
                <span>
                  Agrega su ID en <code>src/data/videos.js</code> para habilitar la reproducción
                  embebida aquí.
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="modal-body">
          <p>{video.resumen}</p>
          {video.detalles?.length > 0 && (
            <ul className="detail-list">
              {video.detalles.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
