import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';
import { PROYECTOS } from '../data/proyectos';

export function TrabajoSection() {
  const sectionRef = useRef(null);
  const caseStageRef = useRef(null);
  const [activeId, setActiveId] = useState(PROYECTOS[0].id);
  const [hoveredId, setHoveredId] = useState(null);

  const activeProject = PROYECTOS.find((p) => p.id === activeId) || PROYECTOS[0];
  const previewProject = PROYECTOS.find((p) => p.id === hoveredId) || null;

  // Animaciones controladas por scroll del encabezado e índice monumental
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.work-index-rule',
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            ease: 'none',
            scrollTrigger: {
              trigger: '.work-index-wrap',
              start: 'top 92%',
              end: 'top 56%',
              scrub: 0.6,
            },
          }
        );

        const names = gsap.utils.toArray('.work-index-name');
        names.forEach((nameEl, idx) => {
          gsap.fromTo(
            nameEl,
            { x: idx % 2 === 0 ? -36 : 36 },
            {
              x: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: nameEl,
                start: 'top 94%',
                end: 'top 62%',
                scrub: 0.6,
              },
            }
          );
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Animaciones scrub del caso activo (se recalibran al alternar entre ViVa-SAFELAND y TopoHidro)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Apertura óptica horizontal del reproductor de video
        gsap.fromTo(
          '.case-media',
          { clipPath: 'inset(0% 10% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-media',
              start: 'top 92%',
              end: 'top 42%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.case-video',
          { scale: 1.06 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-media',
              start: 'top 92%',
              end: 'top 42%',
              scrub: 0.6,
            },
          }
        );

        // Regla superior y barrido horizontal sobre las 3 cifras verificadas
        gsap.fromTo(
          '.case-metrics-rule',
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-metrics',
              start: 'top 92%',
              end: 'top 58%',
              scrub: 0.6,
            },
          }
        );

        const metricValues = gsap.utils.toArray('.case-metric-value');
        gsap.fromTo(
          metricValues,
          { clipPath: 'inset(0% 100% 0% 0%)', x: -18 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            x: 0,
            stagger: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-metrics',
              start: 'top 90%',
              end: 'top 52%',
              scrub: 0.6,
            },
          }
        );

        // Trazado de reglas editoriales en Problema, Método, Resultado y Limitaciones
        const rules = gsap.utils.toArray('.case-editorial-rule');
        gsap.fromTo(
          rules,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            stagger: 0.1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-editorial-grid',
              start: 'top 92%',
              end: 'top 52%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.case-limits-bar',
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'top center',
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-editorial-block.is-limits',
              start: 'top 92%',
              end: 'top 58%',
              scrub: 0.6,
            },
          }
        );
      });

      ScrollTrigger.refresh();
      return () => mm.revert();
    },
    { scope: caseStageRef, dependencies: [activeId] }
  );

  const handleIndexKeyDown = (event, index) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (index + delta + PROYECTOS.length) % PROYECTOS.length;
    const nextProject = PROYECTOS[nextIndex];
    setActiveId(nextProject.id);
    const nextButton = document.getElementById(`tab-${nextProject.id}`);
    nextButton?.focus();
  };

  return (
    <section
      id="trabajo"
      ref={sectionRef}
      data-band="light"
      className="band band-light"
      aria-labelledby="trabajo-title"
    >
      <div className="frame">
        <div className="band-header">
          <h2 id="trabajo-title" className="band-title">
            Trabajo
          </h2>
          <p className="band-lead">
            Dos casos reales seleccionados para mostrar ambos frentes del grupo: percepción 3D
            en simulación y análisis topográfico e hidrológico. Elige un proyecto del índice para
            revisar su video, cifras y limitaciones.
          </p>
        </div>

        <div
          className="work-index-wrap"
          onMouseLeave={() => setHoveredId(null)}
        >
          <span className="work-index-rule" aria-hidden="true" />
          <div className="work-index" role="tablist" aria-label="Índice de proyectos">
            {PROYECTOS.map((proyecto, index) => {
              const isSelected = proyecto.id === activeProject.id;
              return (
                <button
                  key={proyecto.id}
                  id={`tab-${proyecto.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${proyecto.id}`}
                  className={`work-index-row${isSelected ? ' is-selected' : ''}`}
                  onClick={() => setActiveId(proyecto.id)}
                  onMouseEnter={() => setHoveredId(proyecto.id)}
                  onFocus={() => setHoveredId(proyecto.id)}
                  onBlur={() => setHoveredId(null)}
                  onKeyDown={(event) => handleIndexKeyDown(event, index)}
                >
                  <span className="work-index-name">{proyecto.nombre}</span>
                  <span className="work-index-detail">
                    <span className="work-index-scope">{proyecto.ambito}</span>
                    <span className="work-index-state">
                      {isSelected ? 'Abierto abajo' : proyecto.estado}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className={`work-hover-preview${previewProject ? ' is-visible' : ''}`}
            aria-hidden="true"
          >
            {previewProject && (
              <img
                src={previewProject.poster}
                alt=""
                width="640"
                height="360"
                decoding="async"
              />
            )}
          </div>
        </div>

        <article
          ref={caseStageRef}
          id={`panel-${activeProject.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeProject.id}`}
          className="case-stage"
        >
          <header className="case-stage-head">
            <h3 className="case-stage-title">{activeProject.nombre}</h3>
            <p className="case-stage-summary">
              {activeProject.resumenCorto} ({activeProject.estado}.)
            </p>
          </header>

          <div className="case-media">
            {activeProject.youtubeId ? (
              <iframe
                key={activeProject.id}
                className="case-video"
                src={`https://www.youtube-nocookie.com/embed/${activeProject.youtubeId}`}
                title={activeProject.videoTitulo}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                key={activeProject.id}
                className="case-video"
                controls
                preload="metadata"
                playsInline
                poster={activeProject.poster}
                aria-label={activeProject.videoTitulo}
              >
                <source src={activeProject.videoSrc} type="video/mp4" />
                {activeProject.captionsSrc && (
                  <track
                    kind="captions"
                    src={activeProject.captionsSrc}
                    srcLang="es"
                    label="Español"
                  />
                )}
                Tu navegador no admite reproducción de video HTML5.
              </video>
            )}
          </div>

          <div className="case-metrics-wrap">
            <span className="case-metrics-rule" aria-hidden="true" />
            <dl className="case-metrics" aria-label={`Cifras verificadas de ${activeProject.nombre}`}>
              {activeProject.metricas.map((metrica) => (
                <div key={metrica.valor} className="case-metric-item">
                  <dt className="case-metric-value">{metrica.valor}</dt>
                  <dd className="case-metric-label">{metrica.etiqueta}</dd>
                </div>
              ))}
            </dl>
          </div>

          <dl className="case-editorial-grid">
            <div className="case-editorial-block">
              <span className="case-editorial-rule" aria-hidden="true" />
              <dt>Problema</dt>
              <dd>{activeProject.problema}</dd>
            </div>
            <div className="case-editorial-block">
              <span className="case-editorial-rule" aria-hidden="true" />
              <dt>Método</dt>
              <dd>{activeProject.metodo}</dd>
            </div>
            <div className="case-editorial-block">
              <span className="case-editorial-rule" aria-hidden="true" />
              <dt>Resultado</dt>
              <dd>{activeProject.resultado}</dd>
            </div>
            <div className="case-editorial-block is-limits">
              <span className="case-editorial-rule" aria-hidden="true" />
              <span className="case-limits-bar" aria-hidden="true" />
              <dt>Limitaciones</dt>
              <dd>{activeProject.limitaciones}</dd>
            </div>
          </dl>
        </article>
      </div>
    </section>
  );
}
