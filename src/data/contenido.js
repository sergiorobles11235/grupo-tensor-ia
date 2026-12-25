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
