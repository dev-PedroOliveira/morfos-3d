import * as THREE from 'three';
import { SOLID_PICK_OPACITY } from '../../utils/pickTarget';
import { chooseTouchTarget, TOUCH_RADIUS_PX } from '../../utils/touchPick';
import { chooseClearView, getCandidateDirections, peelBlockers } from '../../utils/clearView';
import { getAnatomyLayers } from './anatomyLayers';

/**
 * Buffer de identificação: desenha cada peça com uma cor-índice numa área minúscula e lê os pixels.
 * Responde "o que aparece perto deste ponto?" com um desenho só, sem lançar raios contra
 * milhões de triângulos. Só roda sob demanda (toque e foco em acidente), nunca por quadro.
 */
const TILE = 16;
const TILE_COLUMNS = 16;
// Área conferida em volta do acidente e folga até a superfície dele
const LANDMARK_RADIUS = 0.013;
const LANDMARK_CLEARANCE = 0.012;
const PULL_BACK = 0.3;
// Largura, em px, do desenho que mede o quanto uma peça inteira está encoberta
const PART_VIEW_WIDTH = 320;
// Abaixo disto a peça já é translúcida o bastante para se ver através dela
const BLOCKING_OPACITY = 0.35;
// Fração encoberta a partir da qual vale esmaecer, e a parte mínima de cada peça nela
const COVERED_SHARE = 0.15;
const GHOST_SHARE = 0.05;
const MAX_GHOST_PASSES = 5;

const vertexShader = /* glsl */ `
#include <clipping_planes_pars_vertex>
void main() {
  #include <begin_vertex>
  #include <project_vertex>
  #include <clipping_planes_vertex>
}`;
const fragmentShader = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform vec3 uId;
void main() {
  #include <clipping_planes_fragment>
  gl_FragColor = vec4(uId, 1.0);
}`;

const scene = new THREE.Scene();
scene.matrixWorldAutoUpdate = false;
const proxiesByMesh = new WeakMap();
const savedClear = new THREE.Color();
const savedViewport = new THREE.Vector4();
const savedScissor = new THREE.Vector4();
const screenBox = new THREE.Box3();
const corner = new THREE.Vector3();
let target = null;

function createIdMaterial(clippingPlanes) {
  return new THREE.ShaderMaterial({
    uniforms: { uId: { value: new THREE.Vector3() } },
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    toneMapped: false,
    clipping: true,
    clippingPlanes,
  });
}
const plainMaterial = createIdMaterial([]);
const clippedMaterial = createIdMaterial([]);

function setIdUniform(_gl, _scene, _camera, _geometry, material) {
  const { index } = this.userData;
  material.uniforms.uId.value.set((index & 255) / 255, ((index >> 8) & 255) / 255, 0);
  material.uniformsNeedUpdate = true;
}

function getProxy(mesh) {
  let proxy = proxiesByMesh.get(mesh);
  if (!proxy) {
    proxy = new THREE.Mesh(mesh.geometry, plainMaterial);
    proxy.matrixAutoUpdate = false;
    proxy.matrixWorld = mesh.matrixWorld;
    proxy.onBeforeRender = setIdUniform;
    proxiesByMesh.set(mesh, proxy);
  }
  return proxy;
}

function getMeshOpacity(mesh) {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return material.transparent ? material.opacity : 1;
}

/** Opacidade que a peça teria sem o esmaecimento aplicado por um foco em acidente. */
function getNaturalOpacity(mesh) {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if ((material.userData.toneOpacity ?? 1) === 1) return getMeshOpacity(mesh);
  const pooled = mesh.userData.pooledMaterial;
  const base = Array.isArray(pooled) ? pooled[0] : pooled;
  return base?.transparent ? base.opacity : 1;
}

/** Monta a cena de índices com as peças aceitas e devolve a lista índice → { id, meshes }. */
function fillScene(accept) {
  scene.clear();
  const parts = [null];
  for (const layer of getAnatomyLayers().values()) {
    if (!layer.isActive()) continue;
    for (const [id, meshes] of layer.meshesByPartId) {
      let part = null;
      for (const mesh of meshes) {
        if (!mesh.visible || !accept(id, mesh)) continue;
        if (!part) {
          part = { id, meshes: [], index: parts.length };
          parts.push(part);
        }
        part.meshes.push(mesh);
        const proxy = getProxy(mesh);
        const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const planes = source.clippingPlanes ?? [];
        proxy.material = planes.length > 0 ? clippedMaterial : plainMaterial;
        if (planes.length > 0) clippedMaterial.clippingPlanes = planes;
        proxy.userData.index = part.index;
        scene.add(proxy);
      }
    }
  }
  return parts;
}

/** Prepara o alvo de desenho, chama `draw(gl)` e devolve os índices lidos. */
function readIds(gl, width, height, draw) {
  target ??= new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  if (target.width !== width || target.height !== height) target.setSize(width, height);

  const previousTarget = gl.getRenderTarget();
  const previousAlpha = gl.getClearAlpha();
  const previousScissorTest = gl.getScissorTest();
  gl.getClearColor(savedClear);
  gl.getViewport(savedViewport);
  gl.getScissor(savedScissor);
  gl.setClearColor(0x000000, 0);

  target.viewport.set(0, 0, width, height);
  target.scissor.set(0, 0, width, height);
  target.scissorTest = false;
  gl.setRenderTarget(target);
  gl.clear();
  draw(target);
  const pixels = new Uint8Array(width * height * 4);
  gl.readRenderTargetPixels(target, 0, 0, width, height, pixels);

  gl.setRenderTarget(previousTarget);
  gl.setClearColor(savedClear, previousAlpha);
  gl.setViewport(savedViewport);
  gl.setScissor(savedScissor);
  gl.setScissorTest(previousScissorTest);
  scene.clear();

  const ids = new Uint16Array(width * height);
  for (let i = 0; i < ids.length; i++) ids[i] = pixels[i * 4] | (pixels[i * 4 + 1] << 8);
  return ids;
}

/** Maior dimensão da peça na tela, em px, pela caixa de cada malha projetada na câmera. */
function getScreenSize(part, camera, width, height) {
  screenBox.makeEmpty();
  for (const { geometry, matrixWorld } of part.meshes) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    for (let i = 0; i < 8; i++) {
      corner
        .set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
        .applyMatrix4(matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      // Atrás da câmera: a peça ocupa a tela toda
      if (corner.z > -camera.near) return Infinity;
      corner.applyMatrix4(camera.projectionMatrix);
      screenBox.expandByPoint(corner);
    }
  }
  return Math.max(
    ((screenBox.max.x - screenBox.min.x) * width) / 2,
    ((screenBox.max.y - screenBox.min.y) * height) / 2,
  );
}

/**
 * Peça escolhida por um toque em (x, y), em px relativos ao canvas.
 * Peças sólidas são avaliadas primeiro; as translúcidas só respondem se não houver nenhuma por perto.
 */
export function pickTouchedPart({ gl, camera, width, height, x, y }) {
  const size = TOUCH_RADIUS_PX * 2 + 1;
  const view = camera.view?.enabled
    ? camera.view
    : { fullWidth: width, fullHeight: height, offsetX: 0, offsetY: 0, width, height };
  const scaleX = view.width / width;
  const scaleY = view.height / height;
  const lens = camera.clone();
  lens.setViewOffset(
    view.fullWidth,
    view.fullHeight,
    view.offsetX + (x - size / 2) * scaleX,
    view.offsetY + (y - size / 2) * scaleY,
    size * scaleX,
    size * scaleY,
  );
  lens.updateMatrixWorld();

  const passes = [
    (_id, mesh) => getMeshOpacity(mesh) >= SOLID_PICK_OPACITY,
    (_id, mesh) => getMeshOpacity(mesh) < SOLID_PICK_OPACITY && getMeshOpacity(mesh) > 0.02,
  ];
  for (const accept of passes) {
    const parts = fillScene(accept);
    if (parts.length === 1) continue;
    const ids = readIds(gl, size, size, () => gl.render(scene, lens));
    const index = chooseTouchTarget(ids, size, (i) => getScreenSize(parts[i], camera, width, height));
    if (index) return parts[index].id;
  }
  return null;
}

/** Fração do disco central do ladrilho ocupada por cada peça. */
function measureTile(ids, stride, column, row) {
  const counts = new Map();
  let total = 0;
  const half = (TILE - 1) / 2;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (Math.hypot(x - half, y - half) > TILE / 2) continue;
      total += 1;
      const id = ids[(row * TILE + y) * stride + column * TILE + x];
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return { counts, total };
}

function createProbe(point, direction, distance, pullBack) {
  const from = distance + pullBack;
  const fov = (2 * Math.atan(LANDMARK_RADIUS / distance) * 180) / Math.PI;
  const probe = new THREE.PerspectiveCamera(fov, 1, 0.01, Math.max(from - LANDMARK_CLEARANCE, 0.02));
  probe.position.set(
    point[0] + direction[0] * from,
    point[1] + direction[1] * from,
    point[2] + direction[2] * from,
  );
  probe.lookAt(point[0], point[1], point[2]);
  probe.updateMatrixWorld();
  return probe;
}

/** Desenha uma sonda por ladrilho e devolve as medidas na mesma ordem. */
function runProbes(gl, probes, accept) {
  const parts = fillScene(accept);
  const columns = Math.min(TILE_COLUMNS, probes.length);
  const rows = Math.ceil(probes.length / columns);
  const stride = columns * TILE;
  const ids = readIds(gl, stride, rows * TILE, (rt) => {
    rt.scissorTest = true;
    probes.forEach((probe, i) => {
      const x = (i % columns) * TILE;
      const y = Math.floor(i / columns) * TILE;
      rt.viewport.set(x, y, TILE, TILE);
      rt.scissor.set(x, y, TILE, TILE);
      gl.setRenderTarget(rt);
      gl.render(scene, probe);
    });
  });
  return probes.map((_, i) => {
    const { counts, total } = measureTile(ids, stride, i % columns, Math.floor(i / columns));
    return [...counts].map(([index, count]) => ({ id: parts[index].id, share: count / total }));
  });
}

const isBlocking = (_id, mesh) => getNaturalOpacity(mesh) >= BLOCKING_OPACITY;
const sumShares = (hits, keep) =>
  hits.reduce((sum, hit) => (keep(hit.id) ? sum + hit.share : sum), 0);

/** Peças, fora o próprio osso, que encobrem o acidente visto desta posição. */
export function findBlockingParts(gl, { point, partId, position }) {
  const offset = position.map((value, k) => value - point[k]);
  const distance = Math.hypot(...offset);
  const direction = offset.map((value) => value / distance);
  const probe = createProbe(point, direction, distance, 0);
  const blocking = new Set();
  // Tirar a primeira peça da frente pode revelar outra atrás dela
  for (let pass = 0; pass < MAX_GHOST_PASSES; pass++) {
    const [hits] = runProbes(
      gl,
      [probe],
      (id, mesh) => id !== partId && !blocking.has(id) && isBlocking(id, mesh),
    );
    if (sumShares(hits, () => true) < COVERED_SHARE) break;
    for (const hit of hits) {
      if (hit.share >= GHOST_SHARE) blocking.add(hit.id);
    }
  }
  return [...blocking].sort();
}

/**
 * Peças que encobrem a peça inteira vista desta câmera. Devolve `null` enquanto ela não está
 * na cena e lista vazia quando já dá para distingui-la.
 */
export function findPartBlockers(gl, { partId, camera }) {
  const width = PART_VIEW_WIDTH;
  const height = Math.max(1, Math.round(width / (camera.aspect || 1)));
  const draw = () => gl.render(scene, camera);

  const alone = fillScene((id) => id === partId);
  if (alone.length === 1) return null;
  const silhouette = readIds(gl, width, height, draw);

  return peelBlockers(silhouette, (blocking) => {
    const parts = fillScene(
      (id, mesh) => id === partId || (!blocking.has(id) && isBlocking(id, mesh)),
    );
    const ids = readIds(gl, width, height, draw);
    return Array.from(ids, (index) => (index ? parts[index].id : null));
  }, partId);
}

/** Posição de câmera, à mesma distância da pedida, com o acidente o mais livre possível. */
export function findClearCameraPosition(gl, { point, partId, position }) {
  const offset = position.map((value, k) => value - point[k]);
  const distance = Math.hypot(...offset);
  const candidates = getCandidateDirections(offset);
  const probes = [
    ...candidates.map(({ direction }) => createProbe(point, direction, distance, 0)),
    ...candidates.map(({ direction }) => createProbe(point, direction, distance, PULL_BACK)),
  ];
  const hits = runProbes(gl, probes, isBlocking);
  const isSelf = (id) => id === partId;
  const isOther = (id) => id !== partId;
  const measures = candidates.map(({ tilt }, i) => ({
    tilt,
    self: sumShares(hits[i], isSelf),
    others: sumShares(hits[i], isOther),
    behind: sumShares(hits[i + candidates.length], () => true),
  }));
  const best = chooseClearView(measures);
  if (best === 0) return position;
  return candidates[best].direction.map((value, k) => point[k] + value * distance);
}
