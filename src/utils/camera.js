import { getExplodedHeightScale } from './explode.js';

export const DEFAULT_CAMERA_POS = [0, 0.99, 2.5];
export const DEFAULT_CAMERA_TARGET = [0, 0.87, 0];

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

/** Acima desta distância a pessoa está vendo o corpo inteiro, não uma peça. */
const WHOLE_BODY_DISTANCE = 1.6;

const subtract = (a, b) => a.map((value, i) => value - b[i]);
const moveFrom = (target, offset, scale = 1) =>
  target.map((value, i) => value + offset[i] * scale);

/** Quanto a câmera recua para caber a vista explodida; contínuo a partir de 1. */
export function getExplodeZoom(intensity) {
  return getExplodedHeightScale(intensity) * (1 + 0.1 * intensity);
}

/** Recua e reposiciona uma câmera para caber a vista explodida, sem girar. */
export function scaleCameraForExplode({ position, target }, intensity) {
  const nextTarget = [target[0], target[1] * getExplodedHeightScale(intensity), target[2]];
  return {
    position: moveFrom(nextTarget, subtract(position, target), getExplodeZoom(intensity)),
    target: nextTarget,
  };
}

/**
 * Destino da câmera a partir de onde ela está (`current`).
 * - `rescale: { zoom, height }`: só aproxima ou recua, sem girar (controle de Separação).
 * - `around`: gira em volta deste ponto mantendo a distância, se já estiver perto de uma peça.
 * - `keepDirection`: usa o alvo e a distância do comando, sem mudar o lado de onde se olha.
 */
export function resolveCameraGoal(command, current) {
  const view = subtract(current.position, current.target);
  const distance = Math.hypot(...view);
  if (command.rescale) {
    const { zoom, height } = command.rescale;
    const target = [current.target[0], current.target[1] * height, current.target[2]];
    return { position: moveFrom(target, view, zoom), target };
  }
  const goal = subtract(command.position, command.target);
  const goalDistance = Math.hypot(...goal);
  if (command.around && distance < WHOLE_BODY_DISTANCE) {
    return {
      position: moveFrom(command.around, goal, distance / goalDistance),
      target: [...command.around],
    };
  }
  if (command.keepDirection && distance > 0) {
    return {
      position: moveFrom(command.target, view, goalDistance / distance),
      target: [...command.target],
    };
  }
  return { position: command.position, target: command.target };
}

// Lado de onde a face cortada fica à vista, com um leve ângulo para dar volume
const CUT_VIEWS = { x: [1, 0.12, 0.3], y: [0, 1, 0.55], z: [0.25, 0.1, 1] };
const AXIS_INDEX = { x: 0, y: 1, z: 2 };

/** Câmera de frente para a face cortada, na distância e no alvo de `base`. */
export function getCutViewCamera({ axis, inverted, position }, base) {
  const index = AXIS_INDEX[axis];
  const direction = CUT_VIEWS[axis].map((value, i) => (i === index && inverted ? -value : value));
  const scale = Math.hypot(...subtract(base.position, base.target)) / Math.hypot(...direction);
  const target = base.target.map((value, i) => (i === index ? position : value));
  return { position: moveFrom(target, direction, scale), target };
}

export function getPresetCamera(preset, { organsOnly = false } = {}) {
  const basePos = organsOnly ? ORGANS_CAMERA_POS : DEFAULT_CAMERA_POS;
  const baseTarget = organsOnly ? ORGANS_CAMERA_TARGET : DEFAULT_CAMERA_TARGET;
  const distZ = basePos[2];
  const sideDist = organsOnly ? 1.56 : 2.5;
  const sideY = organsOnly ? 1.18 : 0.96;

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

/** Câmera de uma peça que está fora do lugar, deslocada por `offset`. */
export function getExplodedStructureCamera(structure, offset = [0, 0, 0]) {
  return getStructureCamera({
    ...structure,
    focusTarget: structure.focusTarget.map((value, i) => value + offset[i]),
  });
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
  // De perto há folga; em seleções altas, recua o bastante para caberem inteiras
  const dist = Math.max(Math.min(Math.max(maxDim * 2.4, 0.48), 1.65), maxDim * 1.6);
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
