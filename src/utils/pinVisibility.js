// Decide se um pin está atrás da peça, a partir de um mapa de profundidade da cena.

// Os pins ficam ~0,012 acima da superfície. Dois limites evitam que um pin na fronteira pisque.
export const HIDE_TOLERANCE = 0.035;
export const SHOW_TOLERANCE = 0.02;
export const DEPTH_RANGE = 16;

/** Lê a distância gravada em RGB pelo material de profundidade. */
export function unpackDepth(pixels, index) {
  const value =
    pixels[index] / 255 + pixels[index + 1] / (255 * 255) + pixels[index + 2] / (255 * 65025);
  return value * DEPTH_RANGE;
}

/**
 * `x` e `y` em coordenadas normalizadas de tela (-1 a 1), `distance` ao plano da câmera.
 * Basta um pixel vizinho estar livre para o pin contar como visível. O pin visível olha uma
 * vizinhança maior que o escondido, para não piscar na borda de uma parede.
 */
export function isPinHidden(pixels, width, height, { x, y, distance }, wasHidden = false) {
  if (distance <= 0) return true;
  if (Math.abs(x) > 1 || Math.abs(y) > 1) return wasHidden;
  const limit = distance - (wasHidden ? SHOW_TOLERANCE : HIDE_TOLERANCE);
  const radius = wasHidden ? 1 : 2;
  const px = Math.min(width - 1, Math.floor(((x + 1) / 2) * width));
  const py = Math.min(height - 1, Math.floor(((y + 1) / 2) * height));
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const cx = px + dx;
      const cy = py + dy;
      if (cx < 0 || cy < 0 || cx >= width || cy >= height) continue;
      if (unpackDepth(pixels, (cy * width + cx) * 4) >= limit) return false;
    }
  }
  return true;
}
