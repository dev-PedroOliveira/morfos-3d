import * as THREE from 'three';

const MUSCLE_PALETTE = ['#bf332c', '#b02b25', '#cc3e35', '#a12520', '#c4372f'];
const BONE_PALETTE = ['#f2e6cf', '#ecdec2', '#f6ebd7', '#e8d8ba'];

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getOrganColorByName(partName) {
  const n = (partName ?? '').toLowerCase();
  if (/spleen/.test(n)) return '#6a2645';
  if (/thymus/.test(n)) return '#d69f88';
  if (/tonsil/.test(n)) return '#c45d6b';
  if (/\bnodes?\b/.test(n)) return '#84a154';
  if (/liver/.test(n)) return '#75271e';
  if (/gallbladder|bile/.test(n)) return '#3d6314';
  if (/stomach/.test(n)) return '#c46f5c';
  if (/pancreas/.test(n)) return '#d4a055';
  if (/kidney|renal/.test(n)) return '#852933';
  if (/lung/.test(n)) return '#d47480';
  if (/trachea|bronch|epiglottis/.test(n)) return '#d4c8b8';
  if (/colon|jejunum|duodenum|appendix|taenia/.test(n)) return '#c97164';
  if (/bladder|ureter|urethra/.test(n)) return '#c48062';
  if (/testis|epididymis|prostate|seminal|penis|deferens|ejaculatory/.test(n)) return '#c27b72';
  if (/thyroid|parathyroid|suprarenal|parotid|submandibular|sublingual|hypophysis|pineal/.test(n)) {
    return '#c4635b';
  }
  if (/tongue|palate|uvula|pharynx|gingiva/.test(n)) return '#bf5360';
  return '#b25550';
}

/**
 * Injeta microtextura 3D procedural (sem depender de UVs) + escurecimento de cavidades
 * e face interna de corte (gl_FrontFacing) mantendo o pool de materiais ultraleve.
 */
function patchAnatomyMaterial(mat, mode, isMirrored) {
  const uniforms = {
    uClipActive: { value: 0 },
    uMirrored: { value: isMirrored ? 1 : 0 },
    uSurfaceMode: { value: mode },
  };
  mat.userData.anatomyUniforms = uniforms;
  mat.customProgramCacheKey = () => `anatomy-pbr-v1-m${mode}-mir${isMirrored ? 1 : 0}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uClipActive = uniforms.uClipActive;
    shader.uniforms.uMirrored = uniforms.uMirrored;
    shader.uniforms.uSurfaceMode = uniforms.uSurfaceMode;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAnatWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 anatWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  anatWp = instanceMatrix * anatWp;
#endif
vAnatWorldPos = ( modelMatrix * anatWp ).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAnatWorldPos;
uniform float uClipActive;
uniform float uMirrored;
uniform float uSurfaceMode;

float anatHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float anatNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(anatHash(i + vec3(0,0,0)), anatHash(i + vec3(1,0,0)), f.x),
        mix(anatHash(i + vec3(0,1,0)), anatHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(anatHash(i + vec3(0,0,1)), anatHash(i + vec3(1,0,1)), f.x),
        mix(anatHash(i + vec3(0,1,1)), anatHash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 p = vAnatWorldPos;
  if (uSurfaceMode > 0.5 && uSurfaceMode < 1.5) {
    // Osso: variação quente/marfim bem sutil
    float nMacro = anatNoise(p * 18.0);
    float nMicro = anatNoise(p * 95.0);
    diffuseColor.rgb *= mix(0.97, 1.03, nMacro * 0.7 + nMicro * 0.3);
  } else if (uSurfaceMode > 1.5 && uSurfaceMode < 2.5) {
    // Músculo: estrias longitudinais discretas
    float warp = anatNoise(p * 26.0) * 1.4;
    float fiber = sin((p.x * 165.0 + p.z * 165.0) + warp * 4.0) * 0.5 + 0.5;
    float macro = anatNoise(p * 22.0);
    diffuseColor.rgb *= mix(0.95, 1.04, fiber * 0.55 + macro * 0.45);
  } else if (uSurfaceMode > 3.5 && uSurfaceMode < 4.5) {
    // Órgãos e encéfalo: variação orgânica discreta
    float nOrg = anatNoise(p * 42.0) * 0.65 + anatNoise(p * 110.0) * 0.35;
    diffuseColor.rgb *= mix(0.97, 1.03, nOrg);
  }

  // Escurecimento suave da face interna durante o corte anatômico
  if (uClipActive > 0.5) {
    bool isInterior = (uMirrored > 0.5) ? gl_FrontFacing : !gl_FrontFacing;
    if (isInterior) {
      diffuseColor.rgb *= vec3(0.58, 0.50, 0.50);
    }
  }
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
if (uClipActive > 0.5) {
  bool isInteriorRough = (uMirrored > 0.5) ? gl_FrontFacing : !gl_FrontFacing;
  if (isInteriorRough) {
    roughnessFactor = max(roughnessFactor, 0.88);
  }
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  // Micro-bump procedural 3D em espaço do mundo (dispensa UVs)
  float bumpStrength = 0.0;
  float bumpVal = 0.0;
  if (uSurfaceMode > 0.5 && uSurfaceMode < 1.5) {
    bumpStrength = 0.024;
    bumpVal = anatNoise(vAnatWorldPos * 120.0);
  } else if (uSurfaceMode > 1.5 && uSurfaceMode < 2.5) {
    bumpStrength = 0.032;
    float w = anatNoise(vAnatWorldPos * 24.0) * 1.6;
    bumpVal = sin((vAnatWorldPos.x * 180.0 + vAnatWorldPos.z * 180.0) + w * 4.0) * 0.5 + 0.5;
  } else if (uSurfaceMode > 3.5 && uSurfaceMode < 4.5) {
    bumpStrength = 0.02;
    bumpVal = anatNoise(vAnatWorldPos * 85.0);
  }
  if (bumpStrength > 0.0) {
    vec3 dPosX = dFdx(vAnatWorldPos);
    vec3 dPosY = dFdy(vAnatWorldPos);
    float dBdx = dFdx(bumpVal);
    float dBdy = dFdy(bumpVal);
    vec3 surfGrad = (dPosX * dBdx + dPosY * dBdy);
    float gLen = length(surfGrad);
    if (gLen > 1e-6) {
      normal = normalize(normal - (surfGrad / gLen) * bumpStrength * clamp(gLen * 28.0, 0.0, 1.0));
    }
  }
}`,
      );
  };
}

export function resolveAnatomyMaterialSpec(srcMat, system, partName, isMirrored) {
  const matName = srcMat?.name ?? '';
  const isThinSheet = /fascia|ligament|capsule|cartilage|bursa|peritoneum|pleura/i.test(matName);
  const isTendon = /tendon|aponeurosis|ligament|cartilage/i.test(matName);
  const side = isThinSheet ? THREE.DoubleSide : THREE.FrontSide;

  const color = srcMat?.color ? srcMat.color.clone() : new THREE.Color('#cccccc');
  const metalness = srcMat?.metalness ?? 0;

  let surfaceMode = 0;
  let roughness = 0.55;
  let clearcoat = 0;
  let clearcoatRoughness = 0.4;
  let envMapIntensity = 0.75;
  let usePhysical = false;

  if (system === 'skeletal') {
    surfaceMode = isTendon ? 3 : 1;
    roughness = isTendon ? 0.42 : 0.72;
    clearcoat = isTendon ? 0.08 : 0;
    envMapIntensity = isTendon ? 0.65 : 0.6;
    usePhysical = isTendon;

    if (/^bone/i.test(matName) || metalness > 0.25) {
      const baseKey = (partName ?? '').replace(/\.[lr]$/, '');
      color.set(BONE_PALETTE[hashString(baseKey) % BONE_PALETTE.length]);
    }
  } else if (system === 'muscular') {
    const isMuscleShader =
      !/tendon|cartilage|ligament|fascia|bursa|capsule/i.test(matName) &&
      (metalness > 0.2 || (color.r > 0.85 && color.g > 0.85 && color.b > 0.85));

    if (isMuscleShader) {
      const baseKey = (partName ?? '').replace(/\.[lr]$/, '');
      color.set(MUSCLE_PALETTE[hashString(baseKey) % MUSCLE_PALETTE.length]);
      surfaceMode = 2;
      roughness = 0.54;
      clearcoat = 0;
      envMapIntensity = 0.7;
      usePhysical = false;
    } else if (/tendon|aponeurosis/i.test(matName)) {
      color.set('#ead8d2');
      surfaceMode = 3;
      roughness = 0.42;
      clearcoat = 0.08;
      clearcoatRoughness = 0.38;
      envMapIntensity = 0.65;
      usePhysical = true;
    } else {
      surfaceMode = 3;
      roughness = 0.54;
      envMapIntensity = 0.65;
    }
  } else if (system === 'vascular') {
    if (metalness > 0.25) {
      color.set('#c4282e');
    } else {
      color.offsetHSL(0, 0.12, 0.03);
    }
    surfaceMode = 5;
    roughness = 0.36;
    clearcoat = 0.12;
    clearcoatRoughness = 0.34;
    envMapIntensity = 0.9;
    usePhysical = true;
  } else if (system === 'organs') {
    if (/^organ/i.test(matName) || /^bronchi/i.test(matName) || /^lymph/i.test(matName)) {
      color.set(getOrganColorByName(partName));
    }
    color.offsetHSL(0, 0.1, 0.03);
    surfaceMode = 4;
    roughness = 0.38;
    clearcoat = 0.1;
    clearcoatRoughness = 0.36;
    envMapIntensity = 0.85;
    usePhysical = true;
  } else if (system === 'nervous') {
    if (/^frontal lobe/i.test(matName)) color.set('#e69484');
    else if (/^parietal lobe/i.test(matName)) color.set('#e0b182');
    else if (/^temporal lobe/i.test(matName)) color.set('#d1957a');
    else if (/^occipital lobe/i.test(matName)) color.set('#bf909c');
    else if (/^limbic lobe/i.test(matName)) color.set('#db7f88');
    else if (/^insula/i.test(matName)) color.set('#cf8578');
    else if (/^interlobar sulci/i.test(matName)) color.set('#73524b');
    else if (/^nerve/i.test(matName)) color.set('#f2cb3d');
    else if (/^bone/i.test(matName)) color.set('#f2e6cf');
    else if (/^cornea/i.test(matName)) color.set('#c8e4f4');
    else if (/^iris/i.test(matName)) color.set('#4a7299');
    else if (/^eye$/i.test(matName)) color.set('#eef2f5');
    else if (/^orbicularis/i.test(matName)) color.set('#c4372f');

    const isNerve = /^nerve/i.test(matName);
    surfaceMode = isNerve ? 5 : 4;
    roughness = 0.48;
    clearcoat = 0.08;
    clearcoatRoughness = 0.42;
    envMapIntensity = 0.65;
    usePhysical = true;
  }

  const baseOpacity = /fascia|peritoneum/i.test(matName)
    ? 0.3
    : /^cornea/i.test(matName)
      ? 0.35
      : (srcMat?.opacity ?? 1);
  const hex = color.getHexString();

  return {
    key: `${system}:${hex}:${side}:${baseOpacity.toFixed(2)}:m${surfaceMode}:mir${isMirrored ? 1 : 0}`,
    color,
    side,
    baseOpacity,
    surfaceMode,
    roughness,
    clearcoat,
    clearcoatRoughness,
    envMapIntensity,
    usePhysical,
    isMirrored,
  };
}

export function getPooledAnatomyMaterial(pool, srcMat, system, partName, isMirrored) {
  const spec = resolveAnatomyMaterialSpec(srcMat, system, partName, isMirrored);
  const existing = pool.get(spec.key);
  if (existing) return existing;

  const baseParams = {
    color: spec.color,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
    roughness: spec.roughness,
    metalness: 0.0,
    envMapIntensity: spec.envMapIntensity,
    side: spec.side,
    transparent: spec.baseOpacity < 0.99,
    opacity: spec.baseOpacity,
    depthWrite: spec.baseOpacity >= 0.99,
  };
  if (srcMat?.normalMap) baseParams.normalMap = srcMat.normalMap;
  if (srcMat?.aoMap) baseParams.aoMap = srcMat.aoMap;

  const mat = spec.usePhysical
    ? new THREE.MeshPhysicalMaterial({
        ...baseParams,
        clearcoat: spec.clearcoat,
        clearcoatRoughness: spec.clearcoatRoughness,
      })
    : new THREE.MeshStandardMaterial(baseParams);

  mat.userData.baseOpacity = spec.baseOpacity;
  mat.userData.baseSide = spec.side;
  mat.userData.isMirrored = spec.isMirrored;
  mat.userData.surfaceMode = spec.surfaceMode;

  if (spec.surfaceMode > 0) {
    patchAnatomyMaterial(mat, spec.surfaceMode, spec.isMirrored);
  }

  pool.set(spec.key, mat);
  return mat;
}

export function setMaterialClipActive(mat, active) {
  const uniforms = mat?.userData?.anatomyUniforms;
  if (uniforms?.uClipActive) {
    uniforms.uClipActive.value = active ? 1 : 0;
  }
}

// Peça clara recebe um tom profundo e peça escura um tom claro: o preenchimento sempre se afasta
// da cor original, em vez de só esquentá-la.
const HIGHLIGHT_FILLS = {
  selected: { onLight: '#c2410c', onDark: '#ffa70f' },
  target: { onLight: '#c2410c', onDark: '#ffa70f' },
  correct: { onLight: '#15803d', onDark: '#4ade80' },
  wrong: { onLight: '#b91c1c', onDark: '#fca5a5' },
};
const LIGHT_BASE_LUMINANCE = 0.3;
export const GHOST_OPACITY = 0.14;

function relativeLuminance({ r, g, b }) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightMaterial(mat) {
  return relativeLuminance(mat.color) > LIGHT_BASE_LUMINANCE;
}

/**
 * Clone dedicado de uma peça em destaque.
 * - `selected`, `target`, `correct`, `wrong`: cor de destaque
 * - `isolated`: cor natural e opaca
 * - `ghost`: cor natural quase transparente, para não encobrir o que está atrás
 * `isLight` pode vir da peça inteira, para músculo e tendão receberem a mesma cor.
 */
export function createHighlightedAnatomyClone(
  baseMat,
  tone = 'selected',
  isLight = isLightMaterial(baseMat),
) {
  const highlighted = baseMat.clone();
  const isNatural = tone === 'isolated' || tone === 'ghost';
  highlighted.userData.toneOpacity = tone === 'ghost' ? GHOST_OPACITY : 1;
  if (isNatural) {
    highlighted.emissive.set('#000000');
    highlighted.emissiveIntensity = 0;
  } else {
    const fill = HIGHLIGHT_FILLS[tone] ?? HIGHLIGHT_FILLS.selected;
    highlighted.color.set(isLight ? fill.onLight : fill.onDark);
    highlighted.emissive.set(isLight ? fill.onLight : fill.onDark);
    highlighted.emissiveIntensity = isLight ? 0.12 : 0.3;
  }
  const opacity = highlighted.userData.toneOpacity;
  highlighted.transparent = opacity < 1;
  highlighted.opacity = opacity;
  highlighted.depthWrite = opacity >= 1;
  highlighted.side = baseMat.side;
  highlighted.clippingPlanes = baseMat.clippingPlanes;
  return highlighted;
}
