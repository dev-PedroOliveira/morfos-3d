import { LAYER_SPACING_X, getExplodedHeightScale } from './explode.js';

export const DEFAULT_CAMERA_POS = [0, 1.08, 2.88];
export const DEFAULT_CAMERA_TARGET = [0, 0.96, 0];

export const ORGANS_CAMERA_POS = [0, 1.2, 1.62];
export const ORGANS_CAMERA_TARGET = [0, 1.15, 0];

const ORGAN_SUBSYSTEM_CAMERAS = {
  organ_respiratory: { position: [0, 1.38, 1.05], target: [0, 1.35, 0] },
  organ_digestive: { position: [0, 1.12, 1.35], target: [0, 1.08, 0] },
  organ_urinary: { position: [0, 1.04, 0.88], target: [0, 1.02, 0] },
  organ_endocrine: { position: [0, 1.36, 1.15], target: [0, 1.34, 0] },
  organ_reproductive: { position: [0, 0.88, 0.72], target: [0, 0.86, 0] },
  organ_lymphoid: { position: [0, 1.18, 1.55], target: [0, 1.14, 0] },
};

export function getOrganSubsystemCamera(subsystemId) {
  const preset = ORGAN_SUBSYSTEM_CAMERAS[subsystemId];
  if (preset) {
    return {
      position: [...preset.position],
      target: [...preset.target],
    };
  }
  return getPresetCamera('front', { organsOnly: true });
}

export function isOrgansOnlyView(visibleSystems) {
  return Array.isArray(visibleSystems) && visibleSystems.length === 1 && visibleSystems[0] === 'organs';
}

/**
 * Recua e reposiciona uma câmera para caber a vista explodida.
 * `showsFeet`: no corpo inteiro, mira um pouco abaixo para os pés não ficarem atrás da barra.
 * Nas vistas só de órgãos isso esconderia o topo atrás dos filtros.
 */
export function scaleCameraForExplode({ position, target }, intensity, { showsFeet = true } = {}) {
  if (!(intensity > 0)) return { position: [...position], target: [...target] };
  const scale = getExplodedHeightScale(intensity);
  const distance = scale * 1.1;
  const y = (value) => (value - (showsFeet ? 0.07 : 0)) * scale;
  return {
    position: [position[0] * distance, y(position[1]), position[2] * distance],
    target: [target[0], y(target[1]), target[2]],
  };
}

export function getPresetCamera(preset, { organsOnly = false } = {}) {
  const basePos = organsOnly ? ORGANS_CAMERA_POS : DEFAULT_CAMERA_POS;
  const baseTarget = organsOnly ? ORGANS_CAMERA_TARGET : DEFAULT_CAMERA_TARGET;
  const distZ = basePos[2];
  const sideDist = organsOnly ? 1.56 : 2.78;
  const sideY = organsOnly ? 1.18 : 1.05;

  switch (preset) {
    case 'front':
    case 'reset':
      return { position: [...basePos], target: [...baseTarget] };
    case 'back':
      return { position: [0, basePos[1], -distZ], target: [...baseTarget] };
    case 'right':
      return { position: [-sideDist, sideY, 0], target: [...baseTarget] };
    case 'left':
      return { position: [sideDist, sideY, 0], target: [...baseTarget] };
    default:
      return { position: [...basePos], target: [...baseTarget] };
  }
}

export function getExplodeFramingCamera({
  visibleSystems = [],
  explodeMode = 'none',
  intensity = 0.5,
  viewportAspect = 16 / 9,
} = {}) {
  const organsOnly = isOrgansOnlyView(visibleSystems);

  if (explodeMode === 'none') {
    return getPresetCamera('reset', { organsOnly });
  }

  const clampedIntensity = Math.min(1, Math.max(0, intensity));

  if (explodeMode === 'layers' && visibleSystems.length > 1) {
    const count = visibleSystems.length;
    const totalWidth = (count - 1) * LAYER_SPACING_X * clampedIntensity + 0.68;
    const fovRad = (42 * Math.PI) / 180;
    const aspect = Math.max(viewportAspect || 1, 0.55);
    const halfVFovTan = Math.tan(fovRad * 0.5);
    const halfHFovTan = halfVFovTan * aspect;

    // Distância para caber confortavelmente na largura e altura com folga para TopBar e Dock
    const distForWidth = (totalWidth * 0.58) / halfHFovTan;
    const distForHeight = 3.05;
    const dist = Math.min(Math.max(distForWidth, distForHeight), 6.2);

    return {
      position: [0, 1.06, dist],
      target: [0, 0.94, 0],
    };
  }

  return scaleCameraForExplode(getPresetCamera('front', { organsOnly }), clampedIntensity, {
    showsFeet: !organsOnly,
  });
}

const MIN_STRUCTURE_FOCUS_DIST = 0.28;
const MIN_LANDMARK_FOCUS_DIST = 0.32;

const POSTERIOR_STRUCTURE_REGEX =
  /glute|supraspinat|infraspinat|teres|trapezius|latissimus|rhomboid|scapula|sacrum|coccyx|erector|semispinalis|multifidus|rotatores|splenius|soleus|gastrocnemius|hamstring|semitendinos|semimembranos|biceps femoris|poplite|triceps brachii|anconeus|posterior|dorsi|calcane|achilles|occipital|suboccipital|levator scapulae|serratus posterior|quadratus lumborum|piriformis|gemellus|obturator internus|quadratus femoris|vertebra|escapula|trapezio|gluteo|sacro|coccix|romboide|redondo|infraespinhal|supraespinhal|gastrocnemio|soleo|calcaneo|triceps braquial|latissimo|dorsal/i;

export function isPosteriorStructure(structure, centerZ = 0) {
  const label = [
    structure?.id,
    structure?.names?.en,
    structure?.names?.pt,
    structure?.names?.la,
  ]
    .filter(Boolean)
    .join(' ');
  if (POSTERIOR_STRUCTURE_REGEX.test(label)) return true;
  return typeof centerZ === 'number' && centerZ < -0.045;
}

export function getStructureCamera(structure) {
  const [tx, ty, tz] = structure.focusTarget;
  let [ox, oy, oz] = structure.cameraOffset ?? [0.35, 0.12, 0.65];

  // Garante vista posterior (-Z) para estruturas dorsais/posteriores e anterior (+Z) para anteriores
  const shouldBePosterior = isPosteriorStructure(structure, tz);
  if (shouldBePosterior && oz > 0) {
    oz = -oz;
  }

  const dist = Math.hypot(ox, oy, oz);
  if (dist > 0 && dist < MIN_STRUCTURE_FOCUS_DIST) {
    const scale = MIN_STRUCTURE_FOCUS_DIST / dist;
    ox *= scale;
    oy *= scale;
    oz *= scale;
  }
  return {
    target: [tx, ty, tz],
    position: [tx + ox, ty + oy, tz + oz],
  };
}

export function getExplodedStructureCamera(
  structure,
  mode = 'all',
  intensity = 1,
  layerOffsetX = 0,
  customOffset = null,
) {
  const [tx, ty, tz] = structure.focusTarget;
  let ox = 0;
  let oy = 0;
  let oz = 0;

  if (Array.isArray(customOffset)) {
    [ox, oy, oz] = customOffset;
  } else if (mode === 'layers') {
    ox = layerOffsetX;
  } else if (mode === 'selected') {
    [ox, oy, oz] = structure.explodeSelectedOffset ?? structure.explodeOffset ?? [0, 0, 0];
  } else if (mode === 'all') {
    const [sx, sy, sz] = structure.explodeOffset ?? [0, 0, 0];
    ox = sx * intensity;
    oy = sy * intensity;
    oz = sz * intensity;
  }

  const explodedStructure = {
    ...structure,
    focusTarget: [tx + ox, ty + oy, tz + oz],
  };
  return getStructureCamera(explodedStructure);
}

/**
 * Enquadra suavemente um conjunto de estruturas (ex.: seleção múltipla destacada)
 * usando a caixa delimitadora combinada deslocada pelo worldOffset.
 */
export function getDetachedSelectionCamera(selectionBox, worldOffset = [0, 0, 0], isPosterior = false) {
  if (!selectionBox?.min || !selectionBox?.max) return getPresetCamera('reset');
  const [ox, oy, oz] = worldOffset;
  const cx = (selectionBox.min[0] + selectionBox.max[0]) * 0.5 + ox;
  const cy = (selectionBox.min[1] + selectionBox.max[1]) * 0.5 + oy;
  const cz = (selectionBox.min[2] + selectionBox.max[2]) * 0.5 + oz;
  const sizeX = selectionBox.max[0] - selectionBox.min[0];
  const sizeY = selectionBox.max[1] - selectionBox.min[1];
  const sizeZ = selectionBox.max[2] - selectionBox.min[2];
  const maxDim = Math.max(sizeX, sizeY, sizeZ, 0.14);
  const dist = Math.min(Math.max(maxDim * 2.4, 0.48), 1.65);
  const sideSign = ox < -0.01 ? -1 : 1;

  return {
    target: [cx, cy, cz],
    position: [
      cx + sideSign * dist * 0.3,
      cy + dist * 0.12,
      cz + (isPosterior ? -dist : dist),
    ],
  };
}

export function getQuizHintCamera(structure) {
  const [tx, ty, tz] = structure.focusTarget;
  const [ox, oy, oz] = structure.cameraOffset ?? [0.35, 0.12, 0.65];
  return {
    target: [tx, ty, tz],
    position: [tx + ox * 1.45, ty + oy * 1.45, tz + oz * 1.45],
  };
}

export function getLandmarkCamera(landmark, offset = [0, 0, 0]) {
  const [bx, by, bz] = landmark.position;
  const [ox, oy, oz] = offset;
  const lx = bx + ox;
  const ly = by + oy;
  const lz = bz + oz;
  // Desloca levemente o target para cima para manter o landmark e o rótulo abaixo da barra superior
  const targetY = ly + 0.02;

  let position;
  if (landmark.dir) {
    const [dx, dy, dz] = landmark.dir;
    const dist = Math.max(landmark.camDist ?? 0.34, MIN_LANDMARK_FOCUS_DIST);
    const len = Math.hypot(dx, dy + 0.16, dz) || 1;
    position = [
      lx + (dx / len) * dist,
      targetY + ((dy + 0.16) / len) * dist,
      lz + (dz / len) * dist,
    ];
  } else {
    position = [lx + (bx >= 0 ? 0.18 : -0.18), targetY + 0.06, lz + 0.34];
  }

  return {
    target: [lx, targetY, lz],
    position,
    // Com o ponto em mãos, o palco pode procurar um ângulo sem nada na frente
    focus: { type: 'landmark', id: landmark.id, point: [lx, ly, lz] },
  };
}

/** Câmera de um pin do Laboratório: a própria, quando definida, ou uma vista frontal do ponto. */
export function getLabPinCamera(pin) {
  if (Array.isArray(pin.camera?.position) && Array.isArray(pin.camera?.target)) {
    return { target: pin.camera.target, position: pin.camera.position };
  }
  const point =
    pin.position ??
    (Array.isArray(pin.pin) && pin.pin.length === 3
      ? pin.pin
      : Array.isArray(pin.pin2d)
        ? [pin.pin2d[0], pin.pin2d[1], 0.08]
        : null);
  if (!Array.isArray(point)) return null;
  const [x, y, z] = point;
  return { target: [x, y, z], position: [x, y + 0.03, z + 1.05] };
}
