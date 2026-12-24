const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
// Mesmo com painéis enormes, a área útil nunca encolhe além disto
const MIN_FREE_SHARE = 0.3;

/** Completa e saneia as margens recebidas, em px. */
export function normalizeInsets(insets) {
  const clean = (value) => (Number.isFinite(value) && value > 0 ? value : 0);
  return {
    top: clean(insets?.top),
    right: clean(insets?.right),
    bottom: clean(insets?.bottom),
    left: clean(insets?.left),
  };
}

/**
 * Recorte de câmera que centraliza a cena na área livre do palco (fora dos painéis).
 * Devolve os argumentos de `camera.setViewOffset`, ou null quando não há margens.
 */
export function getInsetView({ width, height, insets = NO_INSETS }) {
  const { top, right, bottom, left } = insets;
  if (!(width > 0 && height > 0) || (!top && !right && !bottom && !left)) return null;
  const freeHeight = Math.max(height - top - bottom, height * MIN_FREE_SHARE);
  const freeWidth = Math.max(width - left - right, width * MIN_FREE_SHARE);
  // A altura livre passa a valer o campo de visão inteiro; a largura segue a proporção do palco
  const fullWidth = (width / height) * freeHeight;
  return {
    fullWidth,
    fullHeight: freeHeight,
    x: fullWidth / 2 - (left + freeWidth / 2),
    y: -top,
    width,
    height,
  };
}

/** Canto superior esquerdo de um rótulo de `width` × `height`, sem sair da área livre do palco. */
export function clampLabelPosition({ x, y, width, height, stage, insets = NO_INSETS, gap = 8 }) {
  const maxX = stage.width - insets.right - width - gap;
  const maxY = stage.height - insets.bottom - height - gap;
  return [
    Math.max(insets.left + gap, Math.min(x, maxX)),
    Math.max(insets.top + gap, Math.min(y, maxY)),
  ];
}
