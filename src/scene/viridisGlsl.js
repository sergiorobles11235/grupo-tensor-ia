// Escala Viridis oficial (tramo 0.2 a 1.0 para que el suelo contraste sobre fondo oscuro #07090B)
export const VIRIDIS_GLSL = `
vec3 viridisRange(float t01) {
  float v = mix(0.20, 1.00, clamp(t01, 0.0, 1.0));
  vec3 c0 = vec3(0.231, 0.322, 0.545); // 0.20 #3B528B
  vec3 c1 = vec3(0.173, 0.447, 0.557); // 0.40 #2C728E
  vec3 c2 = vec3(0.129, 0.569, 0.549); // 0.60 #21918C
  vec3 c3 = vec3(0.369, 0.788, 0.384); // 0.80 #5EC962
  vec3 c4 = vec3(0.992, 0.906, 0.145); // 1.00 #FDE725

  if (v < 0.40) return mix(c0, c1, (v - 0.20) / 0.20);
  if (v < 0.60) return mix(c1, c2, (v - 0.40) / 0.20);
  if (v < 0.80) return mix(c2, c3, (v - 0.60) / 0.20);
  return mix(c3, c4, (v - 0.80) / 0.20);
}
`;
