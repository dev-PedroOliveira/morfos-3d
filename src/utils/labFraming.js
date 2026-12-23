// Enquadramento das peças do Laboratório em telas menores que 1024 px.
// A câmera padrão de cada peça foi calibrada para monitor; no celular ela corta a peça.
// Aqui a distância sai da caixa da peça, da proporção da tela e da área livre de botões.

export const LAB_DESKTOP_MIN_WIDTH = 1024;
const LAB_CAMERA_FOV = 42;
const FAR_LIMIT = 6.2;

// Controles recolhidos do LabViewer e barra do topo, em pixels.
const HEADER_BOTTOM = 56;
const CONTROLS_BOTTOM = 112;
const CONTROLS_RIGHT = 408;
const EDGE = 18;

// Caixas medidas na peça já normalizada (centro em y = 0,9): [minX, minY, minZ, maxX, maxY, maxZ].
// A mama usa só a região dos pins: o modelo inclui o tronco e os braços inteiros.
export const LAB_FRAME_BOXES = {
  head_sagittal: [-0.349, 0.375, -0.46, 0.349, 1.425, 0.46], // a base quadrada ocupa toda a profundidade
  brain_midsagittal: [-0.453, 0.425, -0.267, 0.453, 1.375, 0.267],
  heart_4chamber: [-0.5, 0.439, -0.233, 0.5, 1.361, 0.233],
  heart_external: [-0.5, 0.432, -0.405, 0.5, 1.368, 0.405],
  kidney_coronal: [-0.291, 0.381, -0.082, 0.285, 1.376, 0.096],
  airways_lungs: [-0.398, 0.4, -0.43, 0.398, 1.4, 0.43],
  female_reproductive: [-0.382, 0.4, -0.25, 0.382, 1.4, 0.25],
  pancreas_coronal: [-0.45, 0.515, -0.166, 0.45, 1.285, 0.166],
  diaphragm: [-0.45, 0.594, -0.283, 0.45, 1.206, 0.283],
  cardiopulmonary_section: [-0.445, 0.375, -0.497, 0.445, 1.425, 0.497],
  male_reproductive: [-0.446, 0.4, -0.329, 0.446, 1.4, 0.329],
  liver_biliary: [-0.5, 0.352, -0.541, 0.5, 1.438, 0.553],
  stomach_coronal: [-0.446, 0.4, -0.294, 0.446, 1.4, 0.294],
  breast_anatomy: [-0.23, 0.65, 0, 0.25, 1.0, 0.25],
  intestines: [-0.41, 0.4, -0.202, 0.41, 1.4, 0.202],
};

// De longe, a borda do corte do estômago cobre o antro; a câmera sobe para mostrar a mucosa.
const CAMERA_LIFT = { stomach_coronal: 0.26 };

// Os cantos da caixa ficam fora do contorno real das peças arredondadas.
const DEPTH_FACTOR = 0.6;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => {
  const length = Math.hypot(...a) || 1;
  return a.map((v) => v / length);
};

/** Áreas livres possíveis: abaixo dos controles ou, com a tela deitada, à direita deles. */
export function getLabFreeAreas({ width, height }) {
  const areas = [
    { left: EDGE, right: width - EDGE, top: CONTROLS_BOTTOM + EDGE, bottom: height - EDGE },
  ];
  if (width - CONTROLS_RIGHT > 240) {
    areas.push({
      left: CONTROLS_RIGHT + EDGE,
      right: width - EDGE,
      top: HEADER_BOTTOM + EDGE,
      bottom: height - EDGE,
    });
  }
  return areas.filter((area) => area.right - area.left > 40 && area.bottom - area.top > 40);
}

/** Caixa da peça na tela (-1 a 1), com a câmera em frente ao centro e apontada para `aim`. */
function projectCorners(corners, distance, aim, tanH, tanV) {
  const forward = normalize([aim[0], aim[1], -distance]);
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
  for (const [x, y, depth] of corners) {
    const ray = [x, y, depth - distance];
    const reach = dot(ray, forward);
    if (reach <= 0.02) return null;
    const sx = dot(ray, right) / (reach * tanH);
    const sy = dot(ray, up) / (reach * tanV);
    box.left = Math.min(box.left, sx);
    box.right = Math.max(box.right, sx);
    box.bottom = Math.min(box.bottom, sy);
    box.top = Math.max(box.top, sy);
  }
  return box;
}

function fitInArea(corners, area, { width, height }, minDistance) {
  const tanV = Math.tan((LAB_CAMERA_FOV * Math.PI) / 360);
  const tanH = tanV * (width / height);
  const free = {
    left: (area.left / width) * 2 - 1,
    right: (area.right / width) * 2 - 1,
    bottom: 1 - (area.bottom / height) * 2,
    top: 1 - (area.top / height) * 2,
  };

  // A câmera fica de frente para a peça e só o ponto de mira sai do centro: deslocar a câmera
  // para o lado mudaria o ângulo de visão e esconderia estruturas do corte.
  const solve = (distance) => {
    const aim = [0, 0];
    let box = null;
    for (let i = 0; i < 12; i += 1) {
      box = projectCorners(corners, distance, aim, tanH, tanV);
      if (!box) return null;
      aim[0] += ((box.left + box.right - free.left - free.right) / 2) * distance * tanH * 0.8;
      aim[1] += ((box.bottom + box.top - free.bottom - free.top) / 2) * distance * tanV * 0.8;
    }
    const fits =
      box.right - box.left <= free.right - free.left && box.top - box.bottom <= free.top - free.bottom;
    return fits ? { distance, aim } : null;
  };

  let low = minDistance;
  const closest = solve(low);
  if (closest) return closest;
  let high = FAR_LIMIT;
  let best = solve(high);
  if (!best) return null;
  for (let i = 0; i < 20; i += 1) {
    const middle = (low + high) / 2;
    const candidate = solve(middle);
    if (candidate) {
      best = candidate;
      high = middle;
    } else {
      low = middle;
    }
  }
  return best;
}

/** Câmera que mostra a peça inteira na área livre; sem caixa ou no desktop, devolve a padrão. */
export function fitLabCamera(camera, box, viewport) {
  if (!box || !viewport?.width || !viewport?.height || viewport.width >= LAB_DESKTOP_MIN_WIDTH) {
    return camera;
  }
  const toCamera = sub(camera.position, camera.target);
  const forward = normalize(toCamera);
  const right = normalize(cross([0, 1, 0], forward));
  const up = cross(forward, right);
  const center = [0, 1, 2].map((i) => (box[i] + box[i + 3]) / 2);
  const half = [0, 1, 2].map((i) => (box[i + 3] - box[i]) / 2);

  const corners = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = [sx * half[0], sy * half[1], sz * half[2] * DEPTH_FACTOR];
        corners.push([dot(corner, right), dot(corner, up), dot(corner, forward)]);
      }
    }
  }

  // Nunca mais perto que a câmera padrão.
  const minDistance = dot(sub(camera.position, center), forward);
  const fits = getLabFreeAreas(viewport)
    .map((area) => fitInArea(corners, area, viewport, minDistance))
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);
  if (fits.length === 0) return camera;

  const { distance, aim } = fits[0];
  return {
    position: center.map((v, i) => v + forward[i] * distance),
    target: center.map((v, i) => v + right[i] * aim[0] + up[i] * aim[1]),
  };
}

/** Câmera padrão da peça para a janela atual. */
export function getLabCamera(id, camera, view = globalThis.window) {
  if (!view) return camera;
  const viewport = { width: view.innerWidth, height: view.innerHeight };
  if (viewport.width >= LAB_DESKTOP_MIN_WIDTH) return camera;
  const [x, y, z] = camera.position;
  const lifted = { ...camera, position: [x, y + (CAMERA_LIFT[id] ?? 0), z] };
  return fitLabCamera(lifted, LAB_FRAME_BOXES[id], viewport);
}
