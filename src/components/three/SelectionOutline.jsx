import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getOutlinedMeshes } from './anatomyLayers';

/**
 * Contorno duplo da peça destacada: um fio claro colado na silhueta e outro escuro por fora.
 * Como os dois tons se opõem, um deles sempre contrasta com o que está em volta, seja osso,
 * músculo ou o fundo do palco, e o destaque não depende só da cor.
 */
const INNER_PX = 2;
const OUTER_PX = 3.6;
const MARGIN_PX = Math.ceil(OUTER_PX) + 2;
const MAX_MASK_RATIO = 2;

const TONE_COLORS = {
  selected: [1, 0.96, 0.84],
  target: [1, 0.96, 0.84],
  correct: [0.73, 0.98, 0.82],
  wrong: [1, 0.79, 0.79],
};

const vertexShader = /* glsl */ `
uniform vec4 uBounds;
varying vec2 vUv;
void main() {
  vec2 ndc = mix(uBounds.xy, uBounds.zw, position.xy + 0.5);
  vUv = ndc * 0.5 + 0.5;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D uMask;
uniform vec2 uPixel;
varying vec2 vUv;

vec4 ring(float radius) {
  vec4 found = vec4(0.0);
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 0.5235988;
    found = max(found, texture2D(uMask, vUv + vec2(cos(angle), sin(angle)) * radius * uPixel));
  }
  return found;
}

void main() {
  float inside = texture2D(uMask, vUv).a;
  if (inside > 0.99) discard;
  vec4 outer = ring(${OUTER_PX.toFixed(1)});
  if (outer.a < 0.01) discard;
  vec4 inner = max(ring(${INNER_PX.toFixed(1)}), ring(${(INNER_PX / 2).toFixed(1)}));
  vec3 tone = inner.a > 0.0 ? inner.rgb / inner.a : vec3(0.0);
  vec3 color = mix(vec3(0.035, 0.03, 0.035), tone, inner.a);
  float alpha = max(inner.a, outer.a * 0.9) * (1.0 - inside);
  gl_FragColor = vec4(color, alpha);
}`;

const corner = new THREE.Vector3();
const savedClear = new THREE.Color();
const drawSize = new THREE.Vector2();

function isShown(mesh) {
  for (let node = mesh; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

/** Amplia os limites (em NDC) com a caixa da malha. Devolve false se ela cruza o plano da câmera. */
function expandBounds(bounds, mesh, camera) {
  const { geometry } = mesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  for (let i = 0; i < 8; i++) {
    corner
      .set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
      .applyMatrix4(mesh.matrixWorld)
      .applyMatrix4(camera.matrixWorldInverse);
    if (corner.z > -camera.near) return false;
    corner.applyMatrix4(camera.projectionMatrix);
    bounds.x = Math.min(bounds.x, corner.x);
    bounds.y = Math.min(bounds.y, corner.y);
    bounds.z = Math.max(bounds.z, corner.x);
    bounds.w = Math.max(bounds.w, corner.y);
  }
  return true;
}

function createOutline() {
  const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, samples: 4 });
  const maskScene = new THREE.Scene();
  maskScene.matrixWorldAutoUpdate = false;
  const proxies = new Map();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMask: { value: target.texture },
      uPixel: { value: new THREE.Vector2() },
      uBounds: { value: new THREE.Vector4() },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  quad.name = 'selection_outline';
  quad.frustumCulled = false;
  quad.renderOrder = 900;
  quad.raycast = () => {};
  quad.visible = false;

  const removeProxy = (mesh) => {
    const proxy = proxies.get(mesh);
    maskScene.remove(proxy);
    proxy.material.dispose();
    proxies.delete(mesh);
  };

  const syncProxies = () => {
    const outlined = getOutlinedMeshes();
    for (const mesh of [...proxies.keys()]) {
      if (!outlined.has(mesh)) removeProxy(mesh);
    }
    for (const [mesh, tone] of outlined) {
      let proxy = proxies.get(mesh);
      if (!proxy) {
        proxy = new THREE.Mesh(
          mesh.geometry,
          new THREE.MeshBasicMaterial({
            side: THREE.DoubleSide,
            blending: THREE.NoBlending,
            depthTest: false,
            depthWrite: false,
            toneMapped: false,
          }),
        );
        proxy.matrixAutoUpdate = false;
        // Mesma matriz da peça: acompanha a separação sem cópia por quadro
        proxy.matrixWorld = mesh.matrixWorld;
        proxies.set(mesh, proxy);
        maskScene.add(proxy);
      }
      const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const alpha = source.transparent ? source.opacity : 1;
      const [r, g, b] = TONE_COLORS[tone] ?? TONE_COLORS.selected;
      proxy.material.color.setRGB(r * alpha, g * alpha, b * alpha);
      proxy.material.opacity = alpha;
      proxy.material.transparent = alpha < 1;
      const planes = source.clippingPlanes ?? [];
      if ((proxy.material.clippingPlanes?.length ?? 0) !== planes.length) {
        proxy.material.needsUpdate = true;
      }
      proxy.material.clippingPlanes = planes;
      proxy.visible = isShown(mesh);
    }
    return proxies.size > 0;
  };

  quad.onBeforeRender = (gl, _scene, camera) => {
    const bounds = material.uniforms.uBounds.value.set(1, 1, -1, -1);
    let whole = false;
    let any = false;
    for (const [mesh, proxy] of proxies) {
      if (!proxy.visible) continue;
      any = true;
      if (!expandBounds(bounds, mesh, camera)) whole = true;
    }
    if (!any) {
      bounds.set(2, 2, 2, 2);
      return;
    }
    gl.getSize(drawSize);
    const padX = (MARGIN_PX * 2) / drawSize.x;
    const padY = (MARGIN_PX * 2) / drawSize.y;
    if (whole) bounds.set(-1, -1, 1, 1);
    else {
      bounds.set(
        Math.max(-1, bounds.x - padX),
        Math.max(-1, bounds.y - padY),
        Math.min(1, bounds.z + padX),
        Math.min(1, bounds.w + padY),
      );
    }
    material.uniforms.uPixel.value.set(1 / drawSize.x, 1 / drawSize.y);

    const ratio = Math.min(gl.getPixelRatio(), MAX_MASK_RATIO);
    target.setSize(Math.ceil(drawSize.x * ratio), Math.ceil(drawSize.y * ratio));

    const previousTarget = gl.getRenderTarget();
    const previousAlpha = gl.getClearAlpha();
    gl.getClearColor(savedClear);
    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(maskScene, camera);
    gl.setRenderTarget(previousTarget);
    gl.setClearColor(savedClear, previousAlpha);
  };

  return {
    quad,
    update() {
      quad.visible = syncProxies();
    },
    dispose() {
      for (const mesh of [...proxies.keys()]) removeProxy(mesh);
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

export function SelectionOutline() {
  const invalidate = useThree((state) => state.invalidate);
  const outline = useMemo(() => createOutline(), []);

  useEffect(() => {
    invalidate();
    return () => outline.dispose();
  }, [invalidate, outline]);

  useFrame(() => outline.update());

  return <primitive object={outline.quad} />;
}
