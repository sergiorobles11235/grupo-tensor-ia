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
    duracion: '2:20',
    fecha: 'Diciembre 2026',
    destacado: true,
    youtubeId: '',
    poster: './media/thumb-viva-largo.jpg',
    resumen:
      'Recorrido completo de cómo una cámara RGB única reconstruye la escena urbana en 3D sobre Tlaquepaque, evalúa el riesgo en cascada y guía un aterrizaje seguro.',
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
    duracion: '0:58',
    fecha: 'Diciembre 2026',
    destacado: false,
    youtubeId: '',
    poster: './media/thumb-viva-nube3d.jpg',
    resumen:
      'Exploración orbital que separa el suelo libre de obstáculos, elevaciones e irregularidades para validar el punto nominal de aterrizaje en simulación.',
    detalles: [
      'Transición de vista cenital a oblicua sobre 34,000 puntos reconstruidos.',
      'Codificación visual por elevación, soporte de suelo y mapa de riesgo.',
      'Acercamiento final a la huella de aterrizaje con margen de seguridad.',
    ],
    tags: ['Three.js', 'Tlaquepaque', 'Simulación'],
  },
];
