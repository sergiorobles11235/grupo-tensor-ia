import { useEffect, useRef, useState } from 'react';

export function VideoModal({ video, onClose, onContactFromVideo }) {
  const closeBtnRef = useRef(null);
  const dialogRef = useRef(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  useEffect(() => {
    setActiveChapterIdx(0);
  }, [video?.id]);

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

  const capitulos = video.capitulos || [];
  const activeChapter = capitulos[activeChapterIdx] || capitulos[0] || null;
  const startSeconds = activeChapter?.segundos ?? 0;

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
              key={`${video.youtubeId}-${startSeconds}`}
              src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&start=${startSeconds}`}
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

        {capitulos.length > 0 && (
          <div className="chapter-bar" role="group" aria-label="Capítulos del video">
            <span className="chapter-label">Capítulos</span>
            <div className="chapter-row">
              {capitulos.map((cap, idx) => (
                <button
                  key={cap.tiempo}
                  type="button"
                  className={`chapter-btn${idx === activeChapterIdx ? ' is-active' : ''}`}
                  aria-pressed={idx === activeChapterIdx}
                  onClick={() => setActiveChapterIdx(idx)}
                >
                  <span className="chapter-time">{cap.tiempo}</span>
                  <span>{cap.titulo}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="modal-body">
          <p>{video.resumen}</p>
          {video.detalles?.length > 0 && (
            <ul className="detail-list">
              {video.detalles.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}

          {onContactFromVideo && (
            <div className="modal-footer-cta">
              <span className="modal-footer-note">
                ¿Evaluando una solución similar en tu organización?
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onContactFromVideo(video.ramaContacto || 'consultoria')}
              >
                Hablar sobre un proyecto similar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
