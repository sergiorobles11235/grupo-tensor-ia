// Catálogo editable de videos y demos de Grupo Tensor IA.
// Cuando subas un video a YouTube (público o no listado), pega únicamente el ID
// de la URL (por ejemplo, de https://youtu.be/AbCdEf12345 -> youtubeId: 'AbCdEf12345').

export const VIDEO_CATEGORIES = [
  'Todos',
  'Demos completas',
  'Visualización 3D',
  'Laboratorio',
];

export const VIDEOS = [
  {
    id: 'viva-safeland-promo-largo',
    titulo: 'ViVa-SAFELAND: aterrizaje autónomo desde una sola cámara',
    categoria: 'Demos completas',
    ramaContacto: 'consultoria',
    duracion: '2:20',
    fecha: 'Diciembre 2026',
    destacado: true,
    youtubeId: '',
    poster: './media/thumb-viva-largo.jpg',
    resumen:
      'Recorrido completo de cómo una cámara RGB única reconstruye la escena urbana en 3D sobre Tlaquepaque, evalúa el riesgo en cascada y guía un aterrizaje seguro.',
    capitulos: [
      { tiempo: '0:00', segundos: 0, titulo: 'Inicio' },
      { tiempo: '0:18', segundos: 18, titulo: 'Por frame' },
      { tiempo: '0:48', segundos: 48, titulo: 'Nube 3D' },
      { tiempo: '1:38', segundos: 98, titulo: 'Cascada' },
      { tiempo: '1:58', segundos: 118, titulo: 'Aterrizaje' },
    ],
    detalles: [
      'Análisis en paralelo de profundidad y segmentación semántica por fotograma.',
      'Reconstrucción de nube de puntos 3D real con verificación de huella completa.',
      'Selección en cascada siempre activa para priorizar la zona más estable.',
      'Integración de tomas cinematográficas con visualización técnica en Three.js.',
    ],
    tags: ['Visión monocular', 'Nube de puntos 3D', 'Robótica autónoma'],
  },
  {
    id: 'viva-safeland-nube-3d',
    titulo: 'Nube de puntos 3D en Tlaquepaque',
    categoria: 'Visualización 3D',
    ramaContacto: 'laboratorio',
    duracion: '0:58',
    fecha: 'Diciembre 2026',
    destacado: false,
    youtubeId: '',
    poster: './media/thumb-viva-nube3d.jpg',
    resumen:
      'Exploración orbital que separa el suelo libre de obstáculos, elevaciones e irregularidades para validar el punto nominal de aterrizaje en simulación.',
    capitulos: [
      { tiempo: '0:00', segundos: 0, titulo: 'Retroproyección' },
      { tiempo: '0:17', segundos: 17, titulo: 'Mapa de elevación' },
      { tiempo: '0:26', segundos: 26, titulo: 'Suelo y obstáculos' },
      { tiempo: '0:35', segundos: 35, titulo: 'Riesgo en 3D' },
      { tiempo: '0:44', segundos: 44, titulo: 'Huella nominal' },
    ],
    detalles: [
      'Transición de vista cenital a oblicua sobre 34,000 puntos reconstruidos.',
      'Codificación visual por elevación, soporte de suelo y mapa de riesgo.',
      'Acercamiento final a la huella de aterrizaje con margen de seguridad.',
    ],
    tags: ['Three.js', 'Tlaquepaque', 'Simulación'],
  },
];
