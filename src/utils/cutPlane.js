import * as THREE from 'three';

export const CUT_AXES = ['x', 'z', 'y'];

export const DEFAULT_CUT_BOUNDS = {
  x: [-0.36, 0.36],
  y: [0.0, 1.78],
  z: [-0.18, 0.18],
};

/** Limites do corpo com a vista explodida em 100%, medidos nos cinco modelos. */
const EXPLODED_CUT_BOUNDS = {
  x: [-0.82, 0.82],
  y: [0.0, 2.6],
  z: [-0.26, 0.43],
};

/** Faixa do corte no corpo inteiro; cresce junto com a vista explodida. */
function getBodyCutRange(axis, explodeIntensity) {
  const closed = DEFAULT_CUT_BOUNDS[axis] ?? DEFAULT_CUT_BOUNDS.x;
  const open = EXPLODED_CUT_BOUNDS[axis] ?? EXPLODED_CUT_BOUNDS.x;
  return closed.map((value, i) => value + (open[i] - value) * explodeIntensity);
}

/** Caixa do corpo inteiro como ele está agora, para desenhar a guia do corte. */
export function getBodyCutBounds(explodeIntensity = 0) {
  const ranges = ['x', 'y', 'z'].map((axis) => getBodyCutRange(axis, explodeIntensity));
  return { min: ranges.map(([min]) => min), max: ranges.map(([, max]) => max) };
}

export const INITIAL_CUT_STATE = {
  enabled: false,
  axis: 'x',
  position: 0,
  inverted: false,
  showGuide: false,
  presetId: null,
  // Peça selecionada quando o corte foi ligado: escolher outra não move o plano
  targetId: null,
};

export const CUT_PRESETS = [
  {
    id: 'head_nasal',
    axis: 'x',
    position: 0,
    inverted: false,
    systems: ['skeletal', 'organs', 'nervous'],
    hiddenIds: ['Nasal septal cartilage', 'Vomer'],
    range: [-0.11, 0.11],
    camera: {
      position: [0.38, 1.59, 0.04],
      target: [0, 1.59, 0.02],
    },
    featuredIds: [
      'Sinus of frontal bone',
      'Sinus of sphenoid bone',
      'Inferior nasal concha bone.r',
      'Ethmoid bone',
      'Mucosa of nasal cavity',
      'Nasopharynx',
      'Soft palate',
      'Tongue',
      'Corpus callosum',
      'Third ventricle',
      'Midbrain.r',
      'Pons.r',
      'Fourth ventricle',
      'Medulla oblongata.r',
      'Atlas (C1)',
      'Axis (C2)',
    ],
  },
  {
    id: 'brain_sagittal',
    axis: 'x',
    position: 0,
    inverted: false,
    systems: ['nervous'],
    hiddenIds: [],
    range: [-0.09, 0.09],
    camera: {
      position: [0.32, 1.63, 0.02],
      target: [0, 1.62, -0.01],
    },
    featuredIds: [
      'Corpus callosum',
      'Third ventricle',
      'Aqueduct of midbrain',
      'Midbrain.r',
      'Pons.r',
      'Fourth ventricle',
      'Medulla oblongata.r',
      'Tonsil of cerebellum.r',
    ],
  },
  {
    id: 'heart_coronal',
    axis: 'z',
    position: 0.032,
    inverted: false,
    systems: ['vascular'],
    hiddenIds: [],
    range: [-0.05, 0.09],
    camera: {
      position: [0.03, 1.29, 0.34],
      target: [0.02, 1.28, 0.02],
    },
    featuredIds: [
      'Right atrium',
      'Left atrium',
      'Right ventricle',
      'Left ventricle',
      'Septal leaflet of right atrioventricular valve',
      'Posterior leaflet of left atrioventricular valve',
      'Anterior semilunar leaflet of pulmonary valve',
      'Inferior papillary muscle of left ventricle',
    ],
  },
  {
    id: 'lungs_coronal',
    axis: 'z',
    position: 0.01,
    inverted: false,
    systems: ['organs'],
    hiddenIds: [],
    range: [-0.1, 0.1],
    camera: {
      position: [0, 1.37, 0.58],
      target: [0, 1.35, 0],
    },
    featuredIds: [
      'Trachea',
      'Right main bronchus',
      'Left main bronchus',
      'Right superior lobar bronchus',
      'Middle lobar bronchus.r',
      'Right inferior lobar bronchus',
      'Left superior lobar bronchus',
      'Left inferior lobar bronchus',
    ],
  },
];

export function getCutPresetById(presetId) {
  return CUT_PRESETS.find((preset) => preset.id === presetId) ?? null;
}

export function computeShiftedCutBounds(structures, detachedOffsetsById = null) {
  const list = (Array.isArray(structures) ? structures : structures ? [structures] : []).filter(
    Boolean,
  );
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

    const detached = entry.id ? detachedOffsetsById?.[entry.id] : null;
    const ox = Array.isArray(detached) ? (detached[0] || 0) : 0;
    const oy = Array.isArray(detached) ? (detached[1] || 0) : 0;
    const oz = Array.isArray(detached) ? (detached[2] || 0) : 0;

    if (bMin[0] + ox < minX) minX = bMin[0] + ox;
    if (bMin[1] + oy < minY) minY = bMin[1] + oy;
    if (bMin[2] + oz < minZ) minZ = bMin[2] + oz;
    if (bMax[0] + ox > maxX) maxX = bMax[0] + ox;
    if (bMax[1] + oy > maxY) maxY = bMax[1] + oy;
    if (bMax[2] + oz > maxZ) maxZ = bMax[2] + oz;
  }

  if (!Number.isFinite(minX)) return null;

  return {
    bounds: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    },
    focusTarget: [(minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5],
  };
}

export function getCutRange(
  axis,
  selectedStructure,
  presetId,
  detachedOffsetsById = null,
  explodeIntensity = 0,
) {
  const preset = getCutPresetById(presetId);
  if (preset && preset.axis === axis && preset.range) {
    return preset.range;
  }

  const shifted = computeShiftedCutBounds(selectedStructure, detachedOffsetsById);
  if (shifted?.bounds?.min && shifted?.bounds?.max) {
    const idx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const pad = 0.025;
    const min = shifted.bounds.min[idx] - pad;
    const max = shifted.bounds.max[idx] + pad;
    if (Number.isFinite(min) && Number.isFinite(max) && max > min) {
      return [min, max];
    }
  }

  return getBodyCutRange(axis, explodeIntensity);
}

export function getDefaultCutPosition(
  axis,
  selectedStructure,
  detachedOffsetsById = null,
  explodeIntensity = 0,
) {
  const shifted = computeShiftedCutBounds(selectedStructure, detachedOffsetsById);
  if (shifted?.focusTarget) {
    const idx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const value = shifted.focusTarget[idx];
    if (Number.isFinite(value)) return value;
  }
  // Altura do tórax: 1,25 m com o corpo fechado
  if (axis === 'y') return (1.25 / DEFAULT_CUT_BOUNDS.y[1]) * getBodyCutRange('y', explodeIntensity)[1];
  return 0;
}

/** O mesmo corte com a posição dentro da faixa: fora dela o plano não encosta no corpo. */
export function clampCutState(cutState, [min, max]) {
  const position = Math.min(Math.max(cutState.position, min), max);
  return position === cutState.position ? cutState : { ...cutState, position };
}

const DEPTH_SIDES = { x: ['left', 'right'], z: ['front', 'back'] };

/**
 * Onde o corte está, com uma referência que dá para imaginar. x > 0 é a esquerda do corpo.
 * Com peças fora do lugar os centímetros não são reais: devolve a porcentagem da faixa.
 */
export function describeCutDepth({ axis, position, range: [min, max], displaced = false }) {
  if (displaced) {
    return { from: 'range', value: Math.round(((position - min) / (max - min)) * 100) };
  }
  const cm = Math.round(position * 100);
  if (axis === 'y') return { from: 'floor', value: cm };
  if (cm === 0) return { from: 'center', value: 0 };
  return { from: DEPTH_SIDES[axis][cm > 0 ? 0 : 1], value: Math.abs(cm) };
}

export function updateThreeClipPlane(plane, cutState) {
  if (!plane || !cutState) return;
  const sign = cutState.inverted ? 1 : -1;
  const pos = cutState.position ?? 0;

  if (cutState.axis === 'x') {
    plane.normal.set(sign, 0, 0);
  } else if (cutState.axis === 'y') {
    plane.normal.set(0, sign, 0);
  } else {
    plane.normal.set(0, 0, sign);
  }
  plane.constant = -sign * pos;
}

export function isPointClipped(point, clipPlane) {
  if (!clipPlane || !point) return false;
  return clipPlane.distanceToPoint(point) < -1e-4;
}

export function createClipPlane(cutState) {
  const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  updateThreeClipPlane(plane, cutState);
  return plane;
}
