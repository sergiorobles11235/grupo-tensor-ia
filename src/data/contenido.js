export const QUE_HACEMOS = {
  laboratorio: {
    titulo: 'Laboratorio',
    descripcion:
      'Investigación aplicada con grupos académicos y aliados técnicos en percepción, geometría y evaluación rigurosa.',
    lineas: [
      'Visión por computadora y reconstrucción 3D desde cámaras ligeras.',
      'Segmentación aérea y análisis físico de ruido, escala e incertidumbre.',
      'Protocolos reproducibles de evaluación, ablaciones controladas y análisis estadístico.',
      'Diseño de modelos compactos bajo restricciones estrictas de cómputo y memoria.',
    ],
    colaboracion:
      'Colaboramos en proyectos conjuntos de investigación, bancos de prueba compartidos, prototipos reproducibles y coautoría de artículos técnicos.',
    ctaTexto: 'Proponer una colaboración de investigación',
    ramaContacto: 'investigacion',
  },
  consultoria: {
    titulo: 'Consultoría',
    descripcion:
      'Ingeniería aplicada para empresas que necesitan evaluar viabilidad técnica y construir sistemas verificables.',
    lineas: [
      'Diagnóstico de procesos, calidad de datos y viabilidad técnica antes de invertir en desarrollo.',
      'Diseño de arquitectura e integración de modelos de visión, geometría 3D o búsqueda documental.',
      'Flujos automatizados con supervisión humana, control de permisos y trazabilidad.',
      'Baterías de prueba y métricas de error para verificar el comportamiento antes de desplegar cambios.',
    ],
    principio:
      'Te diremos cuando la IA no sea la respuesta.',
    principioDetalle:
      'Si el problema se resuelve mejor con software tradicional, geometría clásica o ajustes operativos, lo planteamos desde el diagnóstico.',
    colaboracion:
      'Trabajas directamente con los cofundadores desde el diagnóstico técnico hasta la entrega de prototipos documentados y la transferencia a tu equipo.',
    ctaTexto: 'Plantear un proyecto para tu empresa',
    ramaContacto: 'empresa',
  },
};

export const EQUIPO = [
  {
    nombre: 'Erick Campa Velázquez',
    siglas: 'EC',
    acento: 'blue',
    frase:
      'Físico y estudiante de maestría en robótica en el CIMAT, enfocado en robótica autónoma, simulación numérica e IA aplicada.',
    foto: './media/erick-campa.jpg',
    github: 'https://github.com/wTHE-HUNTERw',
    linkedin: 'https://www.linkedin.com/in/erick-campa-velazquez-80b8ba17a/',
  },
  {
    nombre: 'Sergio Bernardo Robles Delgado',
    siglas: 'SR',
    acento: 'orange',
    frase: 'Físico enfocado en visión por computadora y percepción 3D.',
    foto: './media/sergio-robles.jpg',
    github: '',
    linkedin: '',
  },
  {
    nombre: 'Miguel Salvador Soriano García',
    siglas: 'MS',
    acento: 'orange',
    frase:
      'Ingeniero mecatrónico, doctor en Inteligencia Artificial por la UdeG e investigador posdoctoral en el CIMAT.',
    foto: './media/miguel-soriano.jpg',
    github: '',
    linkedin: 'https://www.linkedin.com/in/miguel-soriano-1772a2307/',
  },
];

export const OPCIONES_CONTACTO = [
  {
    id: 'empresa',
    titulo: 'Proyecto para mi empresa',
    descripcion: 'Diagnóstico técnico, prototipos o integración de IA en procesos internos.',
    placeholder:
      'Describe el problema que quieres resolver, los datos con los que cuentas y qué resultado necesitas comprobar.',
  },
  {
    id: 'investigacion',
    titulo: 'Colaboración de investigación',
    descripcion: 'Trabajo conjunto con grupos académicos, laboratorios o equipos de I+D.',
    placeholder:
      'Cuéntanos la línea de investigación, el entorno de evaluación y el objetivo de la colaboración.',
  },
];
