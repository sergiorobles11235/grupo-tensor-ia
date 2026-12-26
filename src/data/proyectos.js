// Índice de proyectos de Grupo TensorIA.
// Para agregar un proyecto o cambiar un video local por YouTube, edita esta lista.
export const PROYECTOS = [
  {
    id: 'viva-safeland',
    nombre: 'ViVa-SAFELAND',
    ambito: 'Visión monocular y aterrizaje 3D',
    estado: 'Validado en simulación',
    resumenCorto:
      'Reconstrucción 3D desde una sola cámara RGB y evaluación geométrica y semántica de la huella completa de aterrizaje.',
    videoSrc: './media/viva-safeland-demo.mp4',
    captionsSrc: './media/viva-safeland-demo.vtt',
    poster: './media/thumb-viva-largo.jpg',
    youtubeId: '',
    videoTitulo: 'Demostración de ViVa-SAFELAND en simulación sobre Tlaquepaque',
    pasosMetodo: [
      {
        id: 'profundidad',
        titulo: 'Fotograma RGB y profundidad monocular',
        tiempo: '0:19',
        segundos: 19,
        descripcion:
          'Parte de una sola imagen en color por cuadro, estima la profundidad relativa con DA3 Mono Large o DA-V2 Base y ancla la escala métrica mediante altitud emulada de 35 m.',
      },
      {
        id: 'nube-suelo',
        titulo: 'Nube 3D y ajuste de plano de suelo',
        tiempo: '0:49',
        segundos: 49,
        descripcion:
          'Retroproyecta la escena al espacio 3D, separa el suelo firme de volúmenes elevados con GPF/SVD y aplica veto geométrico ante pendientes mayores a 15 grados.',
      },
      {
        id: 'riesgo-memoria',
        titulo: 'Riesgo semántico con memoria temporal',
        tiempo: '1:17',
        segundos: 77,
        descripcion:
          'Combina la segmentación semántica con la memoria Enfría 2 para filtrar sombras o parpadeos y conservar obstáculos recientes antes de puntuar candidatos.',
      },
      {
        id: 'huella-cascada',
        titulo: 'Huella completa y decisión en cascada',
        tiempo: '1:27',
        segundos: 87,
        descripcion:
          'Verifica toda la huella de 2.4 m de diámetro con margen mediante ajuste local robusto e histéresis, recurriendo a la cascada OptExacta cuando la zona óptima está ocupada.',
      },
    ],
    metricas: [
      {
        valor: '91.69 %',
        etiqueta: 'Obstáculos omitidos rescatados por la nube 3D en 96 cuadros urbanos con máscara densa.',
      },
      {
        valor: '1.26 %',
        etiqueta: 'Falsa seguridad promedio al combinar nube 3D y segmentación (frente a 19.34 % solo semántica).',
      },
      {
        valor: '2.4 m',
        etiqueta: 'Huella completa verificada en Tlaquepaque a altitud emulada de 35 m y 3.33 grados de inclinación.',
      },
    ],
    problema:
      'Elegir una zona segura de aterrizaje para un dron en entornos urbanos con una sola cámara RGB, sin sensores LiDAR ni mapas previos, verificando toda la huella física y no un punto aislado.',
    resultado:
      'En 96 cuadros urbanos con máscara manual densa en simulación, unir la nube 3D con segmentación rescató 91.69 % de los obstáculos omitidos por la red semántica y redujo la falsa seguridad promedio de 19.34 % a 1.26 %. Con memoria temporal e histéresis, el solapamiento con la estela de 5 s bajó a 5.33 % (DA3 Mono Large) y 2.00 % (DA3 Base), manteniendo 0.00 % de solape directo.',
    limitaciones:
      'La escala métrica depende de una altura emulada que puede separarse de la altura real al suelo. La resolución, la oclusión y el agrupamiento de clases limitan la detección de obstáculos pequeños; un peligro ausente del mapa semántico puede superar el veto. La validación corresponde a secuencias urbanas y bancos CAD en simulación, con correlación temporal entre cuadros; el alcance se restringe a suelo observado y excluye cubiertas elevadas y ensayos de vuelo físico.',
  },
  {
    id: 'topohidro',
    nombre: 'TopoHidro',
    ambito: 'Topografía e hidrología 3D con drones',
    estado: 'Prototipo técnico validado',
    resumenCorto:
      'Modelo digital de terreno, cauces D8, depresiones y planos CAD/GIS a partir de levantamientos aéreos.',
    videoSrc: './media/topohidro-demo.mp4',
    captionsSrc: './media/topohidro-demo.vtt',
    poster: './media/thumb-topohidro.jpg',
    youtubeId: '',
    videoTitulo: 'Demostración de TopoHidro sobre predio de 25 hectáreas en Zacatecas',
    pasosMetodo: [
      {
        id: 'mdt-terreno',
        titulo: 'Modelo digital y clasificación de pendientes',
        tiempo: '0:08',
        segundos: 8,
        descripcion:
          'Procesa datos fotogramétricos o LiDAR fuera de línea para generar un modelo tridimensional limpio con curvas de nivel, lindero del predio y rangos de pendiente.',
      },
      {
        id: 'volumenes',
        titulo: 'Volúmenes geométricos de corte y relleno',
        tiempo: '0:28',
        segundos: 28,
        descripcion:
          'Calcula movimientos de tierra directamente sobre la geometría del terreno sin aplicar factores ocultos.',
      },
      {
        id: 'hidrologia-d8',
        titulo: 'Trazado hidrológico D8 y cuencas aferentes',
        tiempo: '0:46',
        segundos: 46,
        descripcion:
          'Traza cauces continuos sin cortes artificiales, detecta escurrimientos de cuencas externas y cuantifica depresiones donde se acumula agua.',
      },
      {
        id: 'ia-entregables',
        titulo: 'Filtrado de vegetación y salida CAD/GIS',
        tiempo: '1:20',
        segundos: 80,
        descripcion:
          'Un módulo experimental separa suelo desnudo y vegetación para dirigir la revisión; exporta planos recortados en DXF para AutoCAD/Civil 3D y capas para QGIS.',
      },
    ],
    metricas: [
      {
        valor: '25 ha',
        etiqueta: 'Predio de Zacatecas modelado con 114 m de desnivel, 633 m de cauces D8 y cuenca externa de 72 ha.',
      },
      {
        valor: '8 cm',
        etiqueta: 'Error medido en LiDAR frente a 63 puntos independientes de alta exactitud (16.5 cm en fotogrametría).',
      },
      {
        valor: '3.2 cm',
        etiqueta: 'Error en suelo libre al separar vegetación con el módulo experimental de segmentación por IA.',
      },
    ],
    problema:
      'Convertir levantamientos aéreos en modelos digitales de terreno limpios, trazado continuo de escurrimientos y planos de ingeniería sin depender de días de limpieza manual repartida entre varios programas.',
    resultado:
      'En el caso de Zacatecas (25 hectáreas y más de 114 m de desnivel), el flujo trazó 633 m de cauces continuos, identificó escurrimiento proveniente de una cuenca externa de 72 hectáreas y ubicó 353 metros cúbicos en depresiones. Contrastado con 63 puntos independientes, el error fue cercano a 8 cm en LiDAR, 16.5 cm en fotogrametría y 3.2 cm en suelo libre tras el filtrado experimental de vegetación.',
    limitaciones:
      'Es un prototipo técnico de apoyo y no sustituye la firma legal de un perito o ingeniero ante municipio o CONAGUA. En el modo con dron comercial y barras de escala, la referencia local no elimina inclinación global en predios grandes ni penetra vegetación densa; para obra formal y trámites se requieren levantamientos con RTK o puntos de control terrestre (GCP).',
  },
];
