import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';
import { PROYECTOS } from '../data/proyectos';
import { useTouchHighlight } from '../hooks/useTouchHighlight';

function parseMetricValue(raw) {
  const match = String(raw).match(/^([^\d.-]*)(\d+(?:\.(\d+))?)(.*)$/);
  if (!match) return null;
  const [, prefix, numStr, decPart = '', suffix] = match;
  return {
    prefix,
    target: Number.parseFloat(numStr),
    decimals: decPart.length,
    suffix,
  };
}

export function TrabajoSection() {
  const sectionRef = useRef(null);
  const caseStageRef = useRef(null);
  const videoRef = useRef(null);
  const countedProjectsRef = useRef(new Set());
  const [activeId, setActiveId] = useState(PROYECTOS[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const { getTouchProps, isTouched } = useTouchHighlight();

  const activeProject = PROYECTOS.find((p) => p.id === activeId) || PROYECTOS[0];
  const activeStep = activeProject.pasosMetodo[activeStepIndex] || activeProject.pasosMetodo[0];

  // Desplazamiento horizontal del titulo de seccion
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          gsap.fromTo(
            '.band-title',
            desktop ? { x: 120, y: 0 } : { x: 0, y: -44 },
            {
              x: 0,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top 92%',
                end: 'top 30%',
                scrub: 0.5,
              },
            }
          );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Caso activo: parallax en video, pasos sincronizados, bloques y conteo de cifras
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Con prefers-reduced-motion: cifras finales desde el inicio sin desplazamientos
      mm.add('(prefers-reduced-motion: reduce)', () => {
        const liveNodes = gsap.utils.toArray('.metric-live');
        liveNodes.forEach((node) => {
          const finalText = node.getAttribute('data-final');
          if (finalText) node.textContent = finalText;
        });
      });

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          // Video: parallax con scrub y zoom de 1.15 a 1 dentro de su marco
          gsap.fromTo(
            '.case-video',
            { scale: 1.15, yPercent: desktop ? -6 : -3 },
            {
              scale: 1,
              yPercent: desktop ? 6 : 3,
              ease: 'none',
              scrollTrigger: {
                trigger: '.case-media',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );

          // Sincronizacion de barras y foco de pasos del metodo junto al video fijo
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
                    start: 'top 78%',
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

          // Entrada de pasos del metodo (sin scrub, toggleActions)
          gsap.fromTo(
            stepEls,
            {
              x: (i) => (desktop ? (i % 2 === 0 ? 160 : -160) : 0),
              y: desktop ? 0 : 80,
              scale: 0.85,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              stagger: 0.15,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.method-steps-list',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );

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

          // Cifras verificadas: entrada alternada + conteo desde 0 la primera vez que entran
          const metricItems = gsap.utils.toArray('.case-metric-item');
          gsap.fromTo(
            metricItems,
            {
              x: (i) => (desktop ? (i % 2 === 0 ? -160 : 160) : 0),
              y: desktop ? 0 : 80,
              scale: 0.85,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              stagger: 0.15,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.case-metrics',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );

          const liveNodes = gsap.utils.toArray('.metric-live');
          const alreadyCounted = countedProjectsRef.current.has(activeId);

          if (alreadyCounted) {
            liveNodes.forEach((node) => {
              const finalText = node.getAttribute('data-final');
              if (finalText) node.textContent = finalText;
            });
          } else {
            liveNodes.forEach((node) => {
              const finalText = node.getAttribute('data-final') || '';
              const parsed = parseMetricValue(finalText);
              if (parsed) {
                node.textContent = `${parsed.prefix}${(0).toFixed(parsed.decimals)}${parsed.suffix}`;
              }
            });

            ScrollTrigger.create({
              trigger: '.case-metrics',
              start: 'top 86%',
              once: true,
              onEnter: () => {
                if (countedProjectsRef.current.has(activeId)) return;
                countedProjectsRef.current.add(activeId);

                liveNodes.forEach((node) => {
                  const finalText = node.getAttribute('data-final') || '';
                  const parsed = parseMetricValue(finalText);
                  if (!parsed) {
                    node.textContent = finalText;
                    return;
                  }
                  const counter = { val: 0 };
                  gsap.to(counter, {
                    val: parsed.target,
                    duration: 1.2,
                    ease: 'power2.out',
                    onUpdate: () => {
                      node.textContent = `${parsed.prefix}${counter.val.toFixed(parsed.decimals)}${parsed.suffix}`;
                    },
                    onComplete: () => {
                      node.textContent = finalText;
                    },
                  });
                });
              },
            });
          }

          // Bloques editoriales Problema / Resultado / Limitaciones
          const editorialBlocks = gsap.utils.toArray('.case-editorial-block');
          gsap.fromTo(
            editorialBlocks,
            {
              x: (i) => (desktop ? (i % 2 === 0 ? -160 : 160) : 0),
              y: desktop ? 0 : 80,
              scale: 0.85,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              stagger: 0.15,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.case-editorial-grid',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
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
        }
      );

      ScrollTrigger.refresh();
      return () => mm.revert();
    },
    { scope: caseStageRef, dependencies: [activeId] }
  );

  const handleSelectProject = (projectId) => {
    setActiveId(projectId);
    setActiveStepIndex(0);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % PROYECTOS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + PROYECTOS.length) % PROYECTOS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = PROYECTOS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextProject = PROYECTOS[nextIndex];
    handleSelectProject(nextProject.id);
    document.getElementById(`tab-${nextProject.id}`)?.focus();
  };

  const handleStepSeek = (index, seconds) => {
    setActiveStepIndex(index);
    const vid = videoRef.current;
    if (vid && Number.isFinite(seconds)) {
      try {
        vid.currentTime = seconds;
      } catch {
        // Ignora si los metadatos de video aun no estan listos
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
            en simulación y análisis topográfico e hidrológico. Cambia de pestaña para revisar
            el video, el método, las cifras y las limitaciones de cada proyecto.
          </p>
        </div>

        <div className="work-tabs" role="tablist" aria-label="Proyectos">
          {PROYECTOS.map((proyecto, index) => {
            const isSelected = proyecto.id === activeProject.id;
            return (
              <button
                key={proyecto.id}
                id={`tab-${proyecto.id}`}
                type="button"
                role="tab"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                aria-controls={`panel-${proyecto.id}`}
                className={`work-tab${isSelected ? ' is-active' : ''}`}
                onClick={() => handleSelectProject(proyecto.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {proyecto.nombre}
              </button>
            );
          })}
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
                  const touchKey = `step-${activeProject.id}-${paso.id}`;
                  return (
                    <li
                      key={paso.id}
                      className={`method-step${isCurrent ? ' is-current' : ''}`}
                    >
                      <span className="method-step-track" aria-hidden="true" />
                      <span className="method-step-bar" aria-hidden="true" />
                      <button
                        type="button"
                        className={`method-step-trigger lift-card is-light-lift${
                          isTouched(touchKey) ? ' is-touched' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => handleStepSeek(idx, paso.segundos)}
                        {...getTouchProps(touchKey)}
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
              {activeProject.metricas.map((metrica) => {
                const touchKey = `metric-${activeProject.id}-${metrica.valor}`;
                return (
                  <div key={`${activeProject.id}-${metrica.valor}`} className="case-metric-item">
                    <div
                      tabIndex={0}
                      className={`case-metric-card lift-card is-light-lift${
                        isTouched(touchKey) ? ' is-touched' : ''
                      }`}
                      {...getTouchProps(touchKey)}
                    >
                      <dt className="case-metric-value">
                        <span className="metric-sizer" aria-hidden="true">
                          {metrica.valor}
                        </span>
                        <span className="metric-live" data-final={metrica.valor}>
                          {metrica.valor}
                        </span>
                      </dt>
                      <dd className="case-metric-label">{metrica.etiqueta}</dd>
                    </div>
                  </div>
                );
              })}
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
