import { useState } from 'react';
import { VIDEO_CATEGORIES, VIDEOS } from '../data/videos';
import { FilterBar } from './FilterBar';

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5L8 5.5z" />
    </svg>
  );
}

function handleSpotlight(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--lx', `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty('--ly', `${y.toFixed(1)}%`);
}

export function VideosSection({ onOpenVideo }) {
  const [categoria, setCategoria] = useState('Todos');
  const [filterKey, setFilterKey] = useState(0);

  const filtrados =
    categoria === 'Todos'
      ? VIDEOS
      : VIDEOS.filter((v) => v.categoria === categoria);

  const destacado = filtrados.find((v) => v.destacado) || null;
  const secundarios = destacado
    ? filtrados.filter((v) => v.id !== destacado.id)
    : filtrados;

  const handleSelectCat = (cat) => {
    if (cat === categoria) return;
    setCategoria(cat);
    setFilterKey((k) => k + 1);
  };

  return (
    <section className="section" id="demos" aria-labelledby="demos-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="demos-title">Videos y demos</h2>
            <p className="section-desc">
              Explora cómo funcionan nuestros sistemas reales, desde la captura de video hasta la
              decisión en producción.
            </p>
          </div>

          <FilterBar
            options={VIDEO_CATEGORIES}
            active={categoria}
            onSelect={handleSelectCat}
            label="Filtrar videos por categoría"
          />
        </div>

        {filtrados.length === 0 ? (
          <div className="empty-state entra-nuevo" key={`empty-${filterKey}`}>
            <p>
              Aún no hay videos publicados en <strong>{categoria}</strong>. Puedes ver las demos
              disponibles en otra categoría.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => handleSelectCat('Todos')}
            >
              Mostrar todos
            </button>
          </div>
        ) : (
          <div className="videos-layout">
            {destacado && (
              <article
                className={`featured-video${filterKey > 0 ? ' entra-nuevo' : ''}`}
                data-reveal
              >
                <button
                  type="button"
                  className="video-thumb-btn featured-thumb"
                  onClick={() => onOpenVideo(destacado)}
                  onPointerMove={handleSpotlight}
                  aria-label={`Abrir demo: ${destacado.titulo}`}
                >
                  <img
                    src={destacado.poster}
                    alt={`Vista previa de ${destacado.titulo}`}
                    loading="eager"
                  />
                  <span className="video-spotlight" aria-hidden="true" />
                  <span className="play-overlay">
                    <span className="play-circle">
                      <PlayIcon />
                    </span>
                    <span className="play-label">
                      {destacado.youtubeId ? 'Reproducir demo' : 'Ver ficha y vista previa'}
                    </span>
                  </span>
                  <span className="duration-tag">{destacado.duracion}</span>
                </button>

                <div className="featured-info">
                  <div className="meta-line">
                    <span className="status-dot" aria-hidden="true" />
                    <span className="meta-cat">{destacado.categoria}</span>
                    <span className="sep" aria-hidden="true">/</span>
                    <span>{destacado.fecha}</span>
                  </div>
                  <h3>{destacado.titulo}</h3>
                  <p className="featured-desc">{destacado.resumen}</p>
                  <ul className="tag-list" aria-label="Temas">
                    {destacado.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                  <div className="featured-cta">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onOpenVideo(destacado)}
                    >
                      {destacado.youtubeId ? 'Reproducir video' : 'Abrir detalle'}
                    </button>
                  </div>
                </div>
              </article>
            )}

            {secundarios.length > 0 && (
              <div className="videos-grid">
                {secundarios.map((video, i) => (
                  <article
                    key={`${video.id}-${filterKey}`}
                    className={`video-card${filterKey > 0 ? ' entra-nuevo' : ''}`}
                    style={{ '--i': i }}
                  >
                    <button
                      type="button"
                      className="video-thumb-btn card-thumb"
                      onClick={() => onOpenVideo(video)}
                      onPointerMove={handleSpotlight}
                      aria-label={`Abrir demo: ${video.titulo}`}
                    >
                      <img
                        src={video.poster}
                        alt={`Vista previa de ${video.titulo}`}
                        loading="lazy"
                      />
                      <span className="video-spotlight" aria-hidden="true" />
                      <span className="play-overlay play-compact">
                        <span className="play-circle">
                          <PlayIcon />
                        </span>
                      </span>
                      <span className="duration-tag">{video.duracion}</span>
                    </button>

                    <div className="card-body">
                      <div className="meta-line">
                        <span className="meta-cat">{video.categoria}</span>
                        <span className="sep" aria-hidden="true">/</span>
                        <span>{video.fecha}</span>
                      </div>
                      <h3>{video.titulo}</h3>
                      <p>{video.resumen}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
