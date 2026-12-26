import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';
import { PROYECTOS } from '../data/proyectos';

export function TrabajoSection() {
  const sectionRef = useRef(null);
  const caseStageRef = useRef(null);
  const videoRef = useRef(null);
  const [activeId, setActiveId] = useState(PROYECTOS[0].id);
  const [hoveredId, setHoveredId] = useState(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const activeProject = PROYECTOS.find((p) => p.id === activeId) || PROYECTOS[0];
  const previewProject = PROYECTOS.find((p) => p.id === hoveredId) || null;
  const activeStep = activeProject.pasosMetodo[activeStepIndex] || activeProject.pasosMetodo[0];

  // Regla superior del índice con scrub (sin clipPath ni movimiento sobre texto)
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
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Scrub del caso activo: solo líneas, apertura del reproductor y pasos sincronizados del método
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.case-media',
          { clipPath: 'inset(0% 8% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-method-split',
              start: 'top 90%',
              end: 'top 45%',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.case-video',
          { scale: 1.05 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-method-split',
              start: 'top 90%',
              end: 'top 45%',
              scrub: 0.6,
            },
          }
        );

        // Sincronización de cada paso del método junto al video fijo
        const stepEls = gsap.utils.toArray('.method-step');
        stepEls.forEach((stepEl, index) => {
          const barEl = stepEl.querySelector('.method-step-bar');
          if (barEl) {
            gsap.fromTo(
              barEl,
              { scaleY: 0 },
              {
                scaleY: 1,
                transformOrigin: 'top center',
                ease: 'none',
                scrollTrigger: {
                  trigger: stepEl,
                  start: 'top 76%',
                  end: 'bottom 42%',
                  scrub: 0.5,
                },
              }
            );
          }

          ScrollTrigger.create({
            trigger: stepEl,
            start: 'top 60%',
            end: 'bottom 42%',
            onEnter: () => setActiveStepIndex(index),
            onEnterBack: () => setActiveStepIndex(index),
          });
        });

        gsap.fromTo(
          '.case-metrics-rule',
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            ease: 'none',
            scrollTrigger: {
              trigger: '.case-metrics-wrap',
              start: 'top 92%',
              end: 'top 58%',
              scrub: 0.6,
            },
          }
        );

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
              end: 'top 54%',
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

  const handleSelectProject = (projectId) => {
    setActiveId(projectId);
    setActiveStepIndex(0);
  };

  const handleIndexKeyDown = (event, index) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (index + delta + PROYECTOS.length) % PROYECTOS.length;
    const nextProject = PROYECTOS[nextIndex];
    handleSelectProject(nextProject.id);
    const nextButton = document.getElementById(`tab-${nextProject.id}`);
    nextButton?.focus();
  };

  const handleStepSeek = (index, seconds) => {
    setActiveStepIndex(index);
    const vid = videoRef.current;
    if (vid && Number.isFinite(seconds)) {
      try {
        vid.currentTime = seconds;
      } catch {
        // Ignora si los metadatos de video aún no están listos
      }
    }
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
            revisar su video, método, cifras y limitaciones.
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
                  onClick={() => handleSelectProject(proyecto.id)}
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
          <h3 className="sr-only">{activeProject.nombre}</h3>
          <p className="case-stage-summary">
            {activeProject.resumenCorto} ({activeProject.estado}.)
          </p>

          <div className="case-method-split">
            <div className="case-video-sticky">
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
                    ref={videoRef}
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

              {activeStep && (
                <p className="case-video-caption" aria-live="polite">
                  Método en foco: {activeStep.titulo} ({activeStep.tiempo}).
                </p>
              )}
            </div>

            <div className="case-method-steps">
              <h4 className="method-column-heading">Método paso a paso</h4>
              <ol className="method-steps-list">
                {activeProject.pasosMetodo.map((paso, idx) => {
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <li
                      key={paso.id}
                      className={`method-step${isCurrent ? ' is-current' : ''}`}
                    >
                      <span className="method-step-track" aria-hidden="true" />
                      <span className="method-step-bar" aria-hidden="true" />
                      <button
                        type="button"
                        className="method-step-trigger"
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => handleStepSeek(idx, paso.segundos)}
                      >
                        <span className="method-step-head">
                          <span className="method-step-title">{paso.titulo}</span>
                          <span className="method-step-time">{paso.tiempo}</span>
                        </span>
                        <span className="method-step-desc">{paso.descripcion}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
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
              <dt>Resultado</dt>
              <dd>{activeProject.resultado}</dd>
            </div>
            <div className="case-editorial-block is-limits case-editorial-wide">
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
