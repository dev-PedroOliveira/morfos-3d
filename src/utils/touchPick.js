/** Raio, em px de tela, em que um toque no vazio ainda encontra a peça mais próxima. */
export const TOUCH_RADIUS_PX = 14;
/** Raio menor em que uma peça pequena vence a peça grande tocada em cheio. */
export const TOUCH_SMALL_RADIUS_PX = 7;
/** Quantas vezes maior precisa ser a peça tocada em cheio para ceder a uma pequena ao lado. */
export const SIZE_ADVANTAGE = 3;
/** Abaixo deste tamanho na tela, a peça é difícil de acertar com o dedo. */
export const SMALL_TARGET_PX = 28;

/**
 * Decide o alvo de um toque numa janela quadrada de pixels centrada no dedo.
 * @param ids índices por pixel (0 = vazio), linha a linha, com lado `size` ímpar
 * @param sizeOf função índice → maior dimensão da peça na tela, em px
 * @returns índice da peça escolhida ou 0
 */
export function chooseTouchTarget(ids, size, sizeOf) {
  const half = (size - 1) / 2;
  const direct = ids[half * size + half];
  const directSize = direct ? sizeOf(direct) : 0;
  if (direct && directSize < SMALL_TARGET_PX) return direct;

  let nearest = 0;
  let nearestDist = Infinity;
  const reach = direct ? TOUCH_SMALL_RADIUS_PX : TOUCH_RADIUS_PX;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const id = ids[row * size + col];
      if (!id || id === direct) continue;
      const dist = Math.hypot(col - half, row - half);
      if (dist > reach || dist >= nearestDist) continue;
      if (direct) {
        const candidateSize = sizeOf(id);
        if (candidateSize >= SMALL_TARGET_PX || candidateSize * SIZE_ADVANTAGE > directSize) continue;
      }
      nearest = id;
      nearestDist = dist;
    }
  }
  return nearest || direct;
}
