export const LAB_LINES = [
  {
    titulo: 'Agentes y orquestación',
    desc: 'Flujos multi-agente con memoria estructurada, verificación paso a paso y tolerancia a fallos en herramientas externas.',
  },
  {
    titulo: 'Modelos especializados',
    desc: 'Ajuste fino, destilación y cuantización para dominios técnicos donde los modelos genéricos resultan lentos o imprecisos.',
  },
  {
    titulo: 'Evaluación y seguridad',
    desc: 'Baterías de prueba automatizadas, detección de regresiones, trazabilidad de citas y mitigación de inyección de instrucciones.',
  },
  {
    titulo: 'Software abierto y prototipos',
    desc: 'Librerías, utilidades CLI y experimentos reproducibles que publicamos para la comunidad técnica.',
  },
];

export const CONSULTANCY_CATEGORIES = ['Todos', 'Estrategia', 'Ingeniería', 'Gobierno'];

export const CONSULTANCY_SERVICES = [
  {
    categoria: 'Estrategia',
    titulo: 'Diagnóstico y hoja de ruta',
    desc: 'Auditoría de procesos, datos y viabilidad técnica para priorizar dónde la IA genera retorno real y dónde no conviene usarla.',
  },
  {
    categoria: 'Ingeniería',
    titulo: 'Sistemas RAG y búsqueda crítica',
    desc: 'Pipelines de recuperación híbrida sobre documentos internos con trazabilidad exacta a fuente y control de permisos.',
  },
  {
    categoria: 'Ingeniería',
    titulo: 'Automatización con agentes',
    desc: 'Agentes conectados a ERP, CRM o bases de datos con aprobaciones humanas, registros de auditoría y límites de costo.',
  },
  {
    categoria: 'Gobierno',
    titulo: 'Evaluación continua y observabilidad',
    desc: 'Tableros de calidad en producción, pruebas automáticas ante cambios de modelo y cumplimiento normativo de datos.',
  },
];

export const DELIVERY_MODES = [
  {
    modalidad: 'Diagnóstico ejecutivo',
    duracion: '2 semanas',
    entregable: 'Mapa de casos de uso, arquitectura objetivo y presupuesto.',
  },
  {
    modalidad: 'Piloto en producción',
    duracion: '6 semanas',
    entregable: 'Sistema desplegado con usuarios reales y suite de evaluación.',
  },
  {
    modalidad: 'Acompañamiento técnico',
    duracion: 'Trimestral',
    entregable: 'Evolución continua, control de costos y formación al equipo.',
  },
];

export const TEAM_MEMBERS = [
  {
    nombre: 'Erick Campa Velázquez',
    siglas: 'EC',
    rol: 'Cofundador',
    enfoque: 'Ingeniería de sistemas e investigación aplicada.',
    bio: 'Enfocado en ingeniería de sistemas e investigación aplicada, convirtiendo prototipos técnicos en soluciones verificables.',
    etiqueta: 'Sistemas e I+D',
    foto: null,
    enlaces: [],
  },
  {
    nombre: 'Sergio Bernardo Robles Delgado',
    siglas: 'SR',
    rol: 'Cofundador',
    enfoque: 'Visión por computadora, percepción 3D y despliegue.',
    bio: 'Trabaja en visión por computadora, percepción 3D y despliegue de modelos en escenarios reales.',
    etiqueta: 'Visión 3D y despliegue',
    foto: './media/sergio-robles.jpg',
    enlaces: [],
  },
  {
    nombre: 'Miguel Salvador Soriano García',
    siglas: 'MS',
    rol: 'Cofundador',
    enfoque: 'Arquitectura de software e integración en producción.',
    bio: 'Enfocado en arquitectura de software e integración en producción para construir sistemas confiables y mantenibles.',
    etiqueta: 'Arquitectura y producción',
    foto: null,
    enlaces: [],
  },
];

export const SITUATIONS = [
  {
    id: 'donde-empezar',
    numero: '01',
    cita: 'Todos hablan de IA, pero no sabemos dónde aporta valor real ni por dónde empezar',
    respuesta:
      'Partimos de tus procesos y datos reales. Priorizamos qué conviene automatizar hoy, qué puede esperar y qué es mejor resolver sin IA.',
  },
  {
    id: 'seguridad-datos',
    numero: '02',
    cita: 'Nuestro equipo ya usa herramientas de IA y nos preocupa la seguridad de los datos',
    respuesta:
      'Definimos qué información puede salir, qué debe quedarse en tu infraestructura y diseñamos pipelines con permisos, auditoría y control de costos.',
  },
  {
    id: 'nadie-la-usa',
    numero: '03',
    cita: 'Ya probamos un prototipo o herramienta de IA y en la práctica nadie la usa',
    respuesta:
      'Revisamos la brecha entre la demo y el trabajo diario. Ajustamos la integración con tus sistemas actuales y medimos precisión en casos reales.',
  },
  {
    id: 'conocimiento-clave',
    numero: '04',
    cita: 'Procesos clave dependen del criterio de dos o tres personas y no escalan',
    respuesta:
      'Convertimos ese conocimiento operativo en flujos documentados y verificables para que los sistemas asistan al equipo sin reemplazar su criterio.',
  },
];

export const COMMITMENTS = [
  {
    numero: '01',
    titulo: 'Te diremos cuando la IA no sea la respuesta',
    desc: 'Solo proponemos modelos o agentes donde generen impacto medible. Si un proceso se resuelve mejor con software clásico o ajustes operativos, lo decimos desde el diagnóstico.',
  },
  {
    numero: '02',
    titulo: 'Control total de tus datos y de lo que construimos',
    desc: 'Acordamos qué datos se usan, dónde se procesan y bajo qué límites. Todo el código, la documentación y las pruebas quedan en tus manos, sin dependencias opacas ni ataduras a un solo proveedor.',
  },
  {
    numero: '03',
    titulo: 'Acompañamiento real a tu equipo',
    desc: 'Quienes operan el proceso participan desde el diseño y aprenden a evaluar y operar el sistema en producción. Las decisiones críticas siempre permanecen en manos de tu equipo.',
    destacado: true,
  },
];

export const CONTACT_BRANCHES = [
  {
    id: 'consultoria',
    titulo: 'Consultoría y proyectos',
    desc: 'Diagnósticos, RAG, agentes o evaluación en producción.',
    aviso: 'Respuesta técnica habitual en 24 horas',
    placeholder:
      'Describe brevemente el proceso, tus datos disponibles y el objetivo que buscas resolver.',
  },
  {
    id: 'laboratorio',
    titulo: 'Laboratorio y alianzas',
    desc: 'Investigación conjunta, prototipos o benchmarks.',
    aviso: 'Ciclos experimentales reproducibles',
    placeholder:
      'Cuéntanos qué hipótesis, dominio técnico o prueba de concepto quieres explorar.',
  },
  {
    id: 'general',
    titulo: 'Conversación general',
    desc: 'Exploración inicial para definir el enfoque adecuado.',
    aviso: 'Contacto directo con los cofundadores',
    placeholder: 'Resume tu contexto actual y qué decisión tecnológica estás evaluando.',
  },
];
