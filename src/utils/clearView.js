const TILT_STEPS_DEG = [0, 15, 30, 45, 60, 75];
const RAD = Math.PI / 180;

const normalize = ([x, y, z]) => {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
};
const cross = ([ax, ay, az], [bx, by, bz]) => [
  ay * bz - az * by,
  az * bx - ax * bz,
  ax * by - ay * bx,
];

/**
 * Direções candidatas (do acidente para a câmera), da original para as mais inclinadas.
 * Vistas quase a prumo ficam de fora: o OrbitControls não chega lá.
 */
export function getCandidateDirections(baseDirection) {
  const base = normalize(baseDirection);
  const side = normalize(Math.abs(base[1]) > 0.95 ? cross(base, [1, 0, 0]) : cross([0, 1, 0], base));
  const up = cross(base, side);
  const candidates = [];
  for (const tilt of TILT_STEPS_DEG) {
    const count = tilt === 0 ? 1 : 6 + Math.round(tilt / 12);
    const sin = Math.sin(tilt * RAD);
    const cos = Math.cos(tilt * RAD);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const u = Math.cos(angle) * sin;
      const v = Math.sin(angle) * sin;
      const direction = [0, 1, 2].map((k) => base[k] * cos + side[k] * u + up[k] * v);
      if (tilt > 0 && Math.abs(direction[1]) > 0.97) continue;
      candidates.push({ direction, tilt });
    }
  }
  return candidates;
}

/**
 * Escolhe a vista com o acidente mais livre, sem girar além do necessário.
 * Cada medida traz a fração encoberta por outras peças (`others`), pelo próprio osso (`self`)
 * e a fração que há entre a câmera e um ponto mais recuado (`behind`, câmera "dentro" de algo).
 */
export function chooseClearView(measures) {
  let best = 0;
  let bestCost = Infinity;
  measures.forEach(({ others, self, behind, tilt }, index) => {
    // O próprio osso não pode ser esmaecido: encoberto por ele, o ângulo não serve
    const cost = others + self * 3 + behind * 0.3 + (tilt / 75) * 0.45;
    if (cost < bestCost - 1e-6) {
      best = index;
      bestCost = cost;
    }
  });
  return best;
}

// Acima desta fração encoberta a peça não se distingue; o alvo é ficar bem abaixo dela
const PART_COVERED_SHARE = 0.4;
const PART_CLEAR_SHARE = 0.1;
const MAX_PEEL_PASSES = 12;

/**
 * Descobre, camada a camada, as peças na frente de `partId`. `silhouette` marca os pixels da peça
 * sozinha; `drawWithout(peças)` devolve o id visível em cada pixel sem as peças já retiradas.
 */
export function peelBlockers(silhouette, drawWithout, partId) {
  const pixels = [];
  silhouette.forEach((value, i) => {
    if (value) pixels.push(i);
  });
  const blocking = new Set();
  if (pixels.length === 0) return [];

  for (let pass = 0; pass < MAX_PEEL_PASSES; pass++) {
    const visible = drawWithout(blocking);
    const front = new Set();
    let covered = 0;
    for (const i of pixels) {
      const id = visible[i];
      if (id === null || id === partId) continue;
      covered += 1;
      front.add(id);
    }
    const share = covered / pixels.length;
    if (share < (pass === 0 ? PART_COVERED_SHARE : PART_CLEAR_SHARE)) break;
    for (const id of front) blocking.add(id);
  }
  return [...blocking].sort();
}
