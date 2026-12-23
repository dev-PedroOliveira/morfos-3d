const FLOOR_CLEARANCE = 0.025;
const MAX_HEAD_EXTRA_Y = 0.08;
export const LAYER_SPACING_X = 0.72;
export const DEFAULT_EXPLODE_INTENSITY = 0.5;

export const DEFAULT_BODY_BOUNDS = {
  min: [-0.26, 0.02, -0.14],
  max: [0.26, 1.78, 0.14],
};

/**
 * Calcula a caixa delimitadora (min/max) que engloba uma lista de estruturas.
 */
export function computeCombinedBounds(entries) {
  const list = Array.from(entries ?? []).filter(Boolean);
  if (list.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const entry of list) {
    const bMin = entry.bounds?.min ?? entry.focusTarget;
    const bMax = entry.bounds?.max ?? entry.focusTarget;
    if (!Array.isArray(bMin) || !Array.isArray(bMax)) continue;
    if (bMin[0] < minX) minX = bMin[0];
    if (bMin[1] < minY) minY = bMin[1];
    if (bMin[2] < minZ) minZ = bMin[2];
    if (bMax[0] > maxX) maxX = bMax[0];
    if (bMax[1] > maxY) maxY = bMax[1];
    if (bMax[2] > maxZ) maxZ = bMax[2];
  }

  if (!Number.isFinite(minX)) return null;
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

/**
 * Calcula o vetor de deslocamento em World Space para extrair completamente
 * uma peça (ou grupo de peças juntas) para fora do volume do corpo.
 *
 * - Lateral (|dx| > 8% da largura do corpo): puxa lateralmente para esse mesmo lado
 *   ultrapassando a borda externa do bodyBox + metade da largura da seleção + margem visual (~18%).
 * - Linha média: puxa para frente (+Z) ou para trás (-Z, se posterior) ultrapassando
 *   a profundidade do bodyBox + margem visual, com leve componente lateral para não
 *   ficar colada na linha de visão da câmera.
 */
export function computeDetachWorldOffset({ bodyBox, selectionBox, isPosterior = false } = {}) {
  const body = bodyBox?.min && bodyBox?.max ? bodyBox : DEFAULT_BODY_BOUNDS;
  if (!selectionBox?.min || !selectionBox?.max) return [0, 0, 0];

  const bodyMinX = body.min[0];
  const bodyMaxX = body.max[0];
  const bodyMinZ = body.min[2];
  const bodyMaxZ = body.max[2];
  const bodyCenterX = (bodyMinX + bodyMaxX) * 0.5;
  const bodyCenterZ = (bodyMinZ + bodyMaxZ) * 0.5;
  const bodyWidth = Math.max(bodyMaxX - bodyMinX, 0.36);
  const bodyDepth = Math.max(bodyMaxZ - bodyMinZ, 0.18);

  const selMinX = selectionBox.min[0];
  const selMaxX = selectionBox.max[0];
  const selMinZ = selectionBox.min[2];
  const selMaxZ = selectionBox.max[2];
  const selCenterX = (selMinX + selMaxX) * 0.5;
  const selCenterZ = (selMinZ + selMaxZ) * 0.5;
  const selHalfW = Math.max((selMaxX - selMinX) * 0.5, 0.015);
  const selHalfD = Math.max((selMaxZ - selMinZ) * 0.5, 0.015);

  const marginX = Math.max(bodyWidth * 0.18, 0.08);
  const marginZ = Math.max(bodyDepth * 0.25, 0.08);

  const dx = selCenterX - bodyCenterX;
  const lateralThreshold = 0.08 * bodyWidth;

  if (Math.abs(dx) > lateralThreshold) {
    const signX = dx >= 0 ? 1 : -1;
    const distToEdge =
      signX > 0 ? Math.max(0, bodyMaxX - selCenterX) : Math.max(0, selCenterX - bodyMinX);
    const clearance = distToEdge + selHalfW + marginX;
    const slightZ = isPosterior ? -0.04 : 0.04;
    return [signX * clearance, 0, slightZ];
  }

  // Estrutura(s) na linha média: extrai em Z (frente ou trás) + leve deslocamento lateral
  const pullPosterior = isPosterior || selCenterZ < bodyCenterZ - bodyDepth * 0.12;
  const distToZEdge = pullPosterior
    ? Math.max(0, selCenterZ - bodyMinZ)
    : Math.max(0, bodyMaxZ - selCenterZ);
  const clearanceZ = distToZEdge + selHalfD + marginZ;
  const sideSign = dx < -0.004 ? -1 : 1;
  const diagX = sideSign * Math.max(bodyWidth * 0.16, 0.07);

  return [diagX, 0, pullPosterior ? -clearanceZ : clearanceZ];
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeVec3(x, y, z, fallbackKey) {
  const len = Math.hypot(x, y, z);
  if (len >= 0.01) {
    return [x / len, y / len, z / len];
  }
  const hash = hashString(fallbackKey ?? '');
  const fx = hash % 2 === 0 ? 1 : -1;
  const fy = (hash >> 1) % 2 === 0 ? 0.35 : -0.35;
  const fz = (hash >> 2) % 2 === 0 ? 0.25 : -0.25;
  const flen = Math.hypot(fx, fy, fz) || 1;
  return [fx / flen, fy / flen, fz / flen];
}

function inferRegion(entry, centerX, minY, spanY) {
  if (
    entry.region === 'head' ||
    entry.region === 'trunk' ||
    entry.region === 'upper_limb' ||
    entry.region === 'lower_limb'
  ) {
    return entry.region;
  }

  const [fx, fy] = entry.focusTarget ?? [centerX, minY + spanY * 0.5, 0];
  const yNorm = (fy - minY) / Math.max(spanY, 0.2);

  if (yNorm >= 0.84) return 'head';
  if (yNorm <= 0.48) return 'lower_limb';
  if (Math.abs(fx - centerX) >= 0.14 && yNorm >= 0.45) return 'upper_limb';
  return 'trunk';
}

function resolveSideSign(entry, fx, centerX) {
  const dx = fx - centerX;
  if (Math.abs(dx) > 0.012) return dx > 0 ? 1 : -1;
  if (typeof entry.id === 'string') {
    if (entry.id.endsWith('.l')) return 1;
    if (entry.id.endsWith('.r')) return -1;
  }
  return 0;
}

// Vista explodida: tudo se afasta do eixo do corpo na proporção da distância, com os pés no chão.
// As medidas são fixas (em metros, no espaço do modelo) para os sistemas abrirem encaixados entre si.
const BODY_SPREAD = [0.95, 0.42, 1.1];
const BODY_HEIGHT = 1.72;
// A cabeça tem peças pequenas e juntas: abre mais, a partir da base do pescoço
const HEAD_SPREAD = 0.55;
const HEAD_PIVOT = [0, 1.43, -0.02];
// Nos membros, as peças também se afastam do eixo do osso. Pontos [y, x, z] do lado esquerdo, de cima para baixo
const LIMB_SPREAD = 0.8;
const LIMB_FADE_Y = 0.15;
const LIMB_AXES = {
  upper_limb: [
    [1.405, 0.165, -0.027],
    [1.246, 0.197, -0.027],
    [0.98, 0.243, -0.014],
    [0.8, 0.271, 0.027],
    [0.7, 0.285, 0.05],
  ],
  lower_limb: [
    [0.9, 0.085, -0.015],
    [0.657, 0.09, -0.02],
    [0.43, 0.085, -0.025],
    [0.07, 0.078, -0.037],
  ],
};

function limbAxisAt(points, y) {
  const next = points.findIndex(([pointY]) => y >= pointY);
  if (next === 0) return points[0].slice(1);
  if (next === -1) return points.at(-1).slice(1);
  const [topY, topX, topZ] = points[next - 1];
  const [lowY, lowX, lowZ] = points[next];
  const k = (y - lowY) / (topY - lowY);
  return [lowX + (topX - lowX) * k, lowZ + (topZ - lowZ) * k];
}

/** Quanto a altura do corpo cresce na vista explodida; a câmera recua na mesma proporção. */
export function getExplodedHeightScale(intensity) {
  const headGrowth = ((BODY_HEIGHT - HEAD_PIVOT[1]) * HEAD_SPREAD) / BODY_HEIGHT;
  return 1 + (BODY_SPREAD[1] + headGrowth) * clamp(intensity, 0, 1);
}

function computeRadialOffset(entry) {
  const [x, y, z] = entry.focusTarget ?? [0, 0, 0];
  const offset = [x * BODY_SPREAD[0], y * BODY_SPREAD[1], z * BODY_SPREAD[2]];
  const region = inferRegion(entry, 0, 0, BODY_HEIGHT);

  if (region === 'head') {
    offset[0] += (x - HEAD_PIVOT[0]) * HEAD_SPREAD;
    offset[1] += Math.max(0, y - HEAD_PIVOT[1]) * HEAD_SPREAD;
    offset[2] += (z - HEAD_PIVOT[2]) * HEAD_SPREAD;
  } else if (LIMB_AXES[region]) {
    const axis = LIMB_AXES[region];
    const [axisX, axisZ] = limbAxisAt(axis, y);
    // No ombro e no quadril o efeito some aos poucos, para a clavícula não ir contra o tórax
    const weight = clamp((axis[0][0] - y) / LIMB_FADE_Y, 0, 1) * LIMB_SPREAD;
    offset[0] += (x - resolveSideSign(entry, x, 0) * axisX) * weight;
    offset[2] += (z - axisZ) * weight;
  }
  return offset;
}

/**
 * Calcula o deslocamento horizontal (eixo X) de cada sistema quando múltiplos
 * sistemas estão visíveis simultaneamente (modo Camadas).
 */
export function computeMultiSystemOffsets(visibleSystems, intensity = 1) {
  const list = Array.isArray(visibleSystems) ? visibleSystems : [];
  const result = {};
  const count = list.length;
  if (count <= 1) {
    for (const sys of list) result[sys] = 0;
    return result;
  }

  const clampedIntensity = clamp(intensity, 0, 1);
  const centerIdx = (count - 1) * 0.5;
  for (let i = 0; i < count; i++) {
    result[list[i]] = (i - centerIdx) * LAYER_SPACING_X * clampedIntensity;
  }
  return result;
}

/**
 * Calcula os deslocamentos de cada estrutura de uma camada anatômica.
 *
 * - `systemOffset` ("Separar peças"): vista explodida. Depende só da posição e da região da peça,
 *   então é igual em qualquer sistema e mantém a ordem e a simetria do corpo.
 * - `selectedOffset` ("Separar peça"): afasta uma peça sozinha, sem passar do chão nem do topo.
 */
export function computeSystemExplodeOffsets(entries) {
  const list = Array.from(entries ?? []);
  const result = new Map();
  if (list.length === 0) return result;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const entry of list) {
    const bMin = entry.bounds?.min ?? entry.focusTarget ?? [0, 0, 0];
    const bMax = entry.bounds?.max ?? entry.focusTarget ?? [0, 0, 0];
    if (bMin[0] < minX) minX = bMin[0];
    if (bMin[1] < minY) minY = bMin[1];
    if (bMin[2] < minZ) minZ = bMin[2];
    if (bMax[0] > maxX) maxX = bMax[0];
    if (bMax[1] > maxY) maxY = bMax[1];
    if (bMax[2] > maxZ) maxZ = bMax[2];
  }

  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const maxAllowedTopY = maxY + MAX_HEAD_EXTRA_Y;

  for (const entry of list) {
    const [fx, fy, fz] = entry.focusTarget ?? [centerX, centerY, centerZ];
    const bMin = entry.bounds?.min ?? [fx, fy, fz];
    const bMax = entry.bounds?.max ?? [fx, fy, fz];
    const maxDim = Math.max(bMax[0] - bMin[0], bMax[1] - bMin[1], bMax[2] - bMin[2], 0.02);

    const rx = fx - centerX;
    const ry = fy - centerY;
    const rz = fz - centerZ;

    // Offset para "Separar peça" individual
    const [dx, dy, dz] = normalizeVec3(rx, ry, rz, entry.id);
    const selDist = clamp(maxDim * 1.05, 0.12, 0.36);
    const selX = dx * selDist;
    let selY = clamp(dy * selDist * 0.65, -0.12, 0.12);
    const selZ = dz * selDist;
    if (bMin[1] + selY < FLOOR_CLEARANCE) {
      selY = Math.max(0, FLOOR_CLEARANCE - bMin[1]);
    }
    if (bMax[1] + selY > maxAllowedTopY) {
      selY = Math.min(selY, maxAllowedTopY - bMax[1]);
    }

    result.set(entry.id, {
      systemOffset: computeRadialOffset(entry),
      selectedOffset: [selX, selY, selZ],
    });
  }

  return result;
}
