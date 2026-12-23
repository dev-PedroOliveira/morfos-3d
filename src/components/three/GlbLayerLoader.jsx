import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Component, Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  createHighlightedAnatomyClone,
  getPooledAnatomyMaterial,
  isLightMaterial,
  setMaterialClipActive,
} from '../../utils/anatomyMaterials';
import { isPosteriorStructure } from '../../utils/camera';
import { isPointClipped } from '../../utils/cutPlane';
import { computeSystemExplodeOffsets } from '../../utils/explode';
import { isOrganPartInSubsystem } from '../../utils/organSubsystems';
import { isFasciaOrBursa, resolveDynamicAnatomyEntry } from '../../utils/zAnatomyCatalog';
import { pickAnatomyTarget } from '../../utils/pickTarget';
import { disposeMaterialPool } from '../../utils/webglLifecycle';
import { getOutlinedMeshes, registerAnatomyLayer } from './anatomyLayers';
import { modelLoads, sharedGltfCache, trackModelLoads, useModelLoad } from './gltfCache';
import { EXPLODE_FRAME_PRIORITY, explodeWrapperName } from './useExplodeFollow';

const NOOP_RAYCAST = () => {};
const DEFAULT_RAYCAST = THREE.Mesh.prototype.raycast;
const EMPTY_CLIPPING_PLANES = [];
const ZERO_VEC = new THREE.Vector3();
const EMPTY_IDS = [];
const OUTLINED_TONES = new Set(['selected', 'target', 'correct', 'wrong']);

const CROSSFADE_DURATION_SEC = 0.18;
const SCALE_FROM = 0.985;
const SCALE_PIVOT_Y = 0.96;
const EXPLODE_DAMP_LAMBDA = 7.5;
const OPACITY_DAMP_LAMBDA = 11.0;

function easeOutCubic(t) {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function getOriginalNodeName(node) {
  return node?.userData?.name || node?.name || '';
}

function resolvePartId(object, sceneRoot) {
  if (!object) return null;
  if (object.userData?.partId) return object.userData.partId;

  const parent = object.parent;
  if (parent && parent !== sceneRoot && parent.type === 'Group') {
    if (parent.userData?.partId) return parent.userData.partId;
    const parentName = getOriginalNodeName(parent);
    if (parentName && !/\.[jtg]$/.test(parentName)) {
      return parentName;
    }
  }

  let current = object;
  while (current && current !== sceneRoot) {
    const rawName = getOriginalNodeName(current);
    if (rawName && !/\.[jtg]$/.test(rawName)) {
      return rawName;
    }
    current = current.parent;
  }
  return null;
}

/** Material da maior malha da peça: é o que se vê primeiro nela. */
function getMainMaterial(meshes) {
  const size = (mesh) => mesh.geometry.attributes.position?.count ?? 0;
  const main = meshes.reduce((best, mesh) => (size(mesh) > size(best) ? mesh : best));
  const material = main.userData.pooledMaterial;
  return Array.isArray(material) ? material[0] : material;
}

function applyMaterialOpacity(mat, opacity) {
  const finalOpacity = Math.min(1, Math.max(0, opacity));
  const nextTransparent = finalOpacity < 0.99;
  const nextDepthWrite = !nextTransparent;
  const changed = mat.transparent !== nextTransparent || mat.depthWrite !== nextDepthWrite;
  mat.transparent = nextTransparent;
  mat.opacity = nextTransparent ? finalOpacity : 1;
  mat.depthWrite = nextDepthWrite;
  if (changed) {
    mat.needsUpdate = true;
  }
}

function applyMaterialClip(mat, planes, hasClipPlane) {
  const nextSide = hasClipPlane ? THREE.DoubleSide : (mat.userData.baseSide ?? THREE.FrontSide);
  const hadPlanes = (mat.clippingPlanes?.length ?? 0) > 0;
  const hasPlanes = planes.length > 0;
  mat.clippingPlanes = planes;
  setMaterialClipActive(mat, hasPlanes);
  if (mat.side !== nextSide || hadPlanes !== hasPlanes) {
    mat.side = nextSide;
    mat.needsUpdate = true;
  }
}

function GlbScene({
  system,
  url,
  active = true,
  layer,
  showFascia,
  activeOrganSubsystem = 'all',
  selectedId,
  selectedIds = [],
  isolatedIds = [],
  quizHighlightId,
  quizHighlightTone,
  hiddenIds,
  explodeMode,
  explodeIntensity = 0.5,
  layerOffsetX = 0,
  detachedOffsetsById = null,
  clipPlane,
  clipSelectedOnly = false,
  clipTargetIds = null,
  ghostIds = EMPTY_IDS,
  naturalSelectionColor = false,
  isTouchPick,
  onSelect,
  onCatalogDiscovered,
}) {
  const gltf = useGLTF(url, '/draco/', true, trackModelLoads);
  const invalidate = useThree((state) => state.invalidate);
  const clipTargetIdSet = useMemo(() => new Set(clipTargetIds ?? []), [clipTargetIds]);

  const systemGroupRef = useRef(null);
  const explodeActiveRef = useRef(false);
  const layerOffsetXRef = useRef(0);
  const targetLayerOffsetXRef = useRef(0);
  const prevSelectedMeshesRef = useRef([]);

  // Estado de crossfade (0 = oculto, 1 = totalmente visível)
  // Inicia em 0 para fazer fade-in suave ao entrar na cena
  const fadeRef = useRef({
    progress: 0,
    target: layer.visible ? 1 : 0,
    active: layer.visible,
  });

  const {
    clonedScene,
    discoveredStructures,
    meshesByPartId,
    partWrappersMap,
    partExplodeData,
    materialPool,
  } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);

    const pool = new Map();
    const structuresMap = new Map();
    const partMeshesMap = new Map();
    const explodeData = new Map();
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();

    clone.traverse((obj) => {
      obj.matrixAutoUpdate = false;
      if (!(obj instanceof THREE.Mesh)) return;

      const rawObjName = getOriginalNodeName(obj);
      if (/\.[jtg]$/.test(rawObjName)) {
        obj.visible = false;
        obj.layers.set(1);
        obj.raycast = NOOP_RAYCAST;
        return;
      }

      const partId = resolvePartId(obj, clone);
      if (!partId) return;

      const isMirrored = obj.matrixWorld.determinant() < 0;

      if (obj.material) {
        const assigned = Array.isArray(obj.material)
          ? obj.material.map((m) => getPooledAnatomyMaterial(pool, m, system, partId, isMirrored))
          : getPooledAnatomyMaterial(pool, obj.material, system, partId, isMirrored);
        obj.material = assigned;
        obj.userData.pooledMaterial = assigned;
      }

      const list = partMeshesMap.get(partId);
      if (list) {
        list.push(obj);
      } else {
        partMeshesMap.set(partId, [obj]);
      }

      if (!structuresMap.has(partId)) {
        const targetObject =
          obj.parent && obj.parent !== clone && obj.parent.type === 'Group' ? obj.parent : obj;
        box.setFromObject(targetObject);
        box.getCenter(center);
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.02);
        const dist = THREE.MathUtils.clamp(maxDim * 3.1, 0.26, 1.05);

        const entry = resolveDynamicAnatomyEntry(partId, system);
        if (entry) {
          const posterior = isPosteriorStructure(entry, center.z);
          const sideSign = center.x < -0.015 ? -1 : 1;
          entry.focusTarget = [center.x, center.y, center.z];
          entry.cameraOffset = [
            sideSign * dist * 0.36,
            dist * 0.16,
            posterior ? -dist : dist,
          ];
          entry.bounds = {
            min: [box.min.x, box.min.y, box.min.z],
            max: [box.max.x, box.max.y, box.max.z],
          };
          structuresMap.set(partId, entry);
        }
      }
    });

    const computedOffsets = computeSystemExplodeOffsets(structuresMap.values(), { system });

    const wrappersMap = new Map();
    for (const [partId, meshes] of partMeshesMap.entries()) {
      const wrapper = new THREE.Group();
      wrapper.name = explodeWrapperName(partId);
      wrapper.matrixAutoUpdate = true;
      wrapper.userData.partId = partId;
      wrapper.userData.layerOffsetXRef = layerOffsetXRef;
      clone.add(wrapper);
      for (const mesh of meshes) {
        wrapper.attach(mesh);
        if (!mesh.userData.baseLocalPosition) {
          mesh.userData.baseLocalPosition = mesh.position.clone();
        }
      }
      wrapper.userData.baseLocalPosition = wrapper.position.clone();
      wrappersMap.set(partId, wrapper);

      const entry = structuresMap.get(partId);
      const offsets = computedOffsets.get(partId) ?? {
        systemOffset: [0, 0, 0],
        selectedOffset: [0, 0, 0],
      };
      explodeData.set(partId, {
        systemTarget: new THREE.Vector3(...offsets.systemOffset),
        selectedTarget: new THREE.Vector3(...offsets.selectedOffset),
      });
      if (entry) {
        entry.explodeOffset = offsets.systemOffset;
        entry.explodeSelectedOffset = offsets.selectedOffset;
      }
    }

    clone.updateMatrixWorld(true);

    return {
      clonedScene: clone,
      discoveredStructures: Array.from(structuresMap.values()),
      meshesByPartId: partMeshesMap,
      partWrappersMap: wrappersMap,
      partExplodeData: explodeData,
      materialPool: pool,
    };
  }, [gltf.scene, system]);

  useEffect(() => {
    sharedGltfCache.acquire(url, gltf.scene, { disposeOnEvict: true });
    return () => {
      sharedGltfCache.release(url);
    };
  }, [gltf.scene, url]);

  useEffect(() => {
    return () => {
      disposeMaterialPool(materialPool);
    };
  }, [materialPool]);

  useEffect(
    () =>
      registerAnatomyLayer(system, {
        meshesByPartId,
        isActive: () => active && layer.visible && fadeRef.current.target > 0,
      }),
    [active, layer.visible, meshesByPartId, system],
  );

  useEffect(() => {
    onCatalogDiscovered?.(system, discoveredStructures);
  }, [discoveredStructures, onCatalogDiscovered, system]);

  const targetLayerOpacityRef = useRef(layer.opacity);
  const currentLayerOpacityRef = useRef(layer.opacity);
  const opacityAnimActiveRef = useRef(false);

  const syncMaterialsOpacity = useCallback(
    (fadeMultiplier) => {
      const effectiveOpacity = currentLayerOpacityRef.current * fadeMultiplier;
      for (const mat of materialPool.values()) {
        const baseOpacity = mat.userData.baseOpacity ?? 1;
        applyMaterialOpacity(mat, effectiveOpacity * baseOpacity);
      }

      for (const mesh of prevSelectedMeshesRef.current) {
        const currentMat = mesh.material;
        if (Array.isArray(currentMat)) {
          currentMat.forEach((m) =>
            applyMaterialOpacity(m, fadeMultiplier * (m.userData.toneOpacity ?? 1)),
          );
        } else if (currentMat) {
          applyMaterialOpacity(
            currentMat,
            fadeMultiplier * (currentMat.userData.toneOpacity ?? 1),
          );
        }
      }
    },
    [materialPool],
  );

  // Atualiza alvo do crossfade quando a visibilidade da camada muda
  useEffect(() => {
    const fade = fadeRef.current;
    fade.target = layer.visible ? 1 : 0;
    if (Math.abs(fade.progress - fade.target) > 1e-4) {
      fade.active = true;
      if (systemGroupRef.current && layer.visible) {
        systemGroupRef.current.visible = true;
      }
      invalidate();
    } else if (systemGroupRef.current) {
      systemGroupRef.current.visible = layer.visible;
    }
  }, [invalidate, layer.visible]);

  // Atualiza alvos de separação (extração em world space, sistema e camadas lado a lado)
  useEffect(() => {
    const clampedIntensity = THREE.MathUtils.clamp(explodeIntensity, 0, 1);
    const parentInvMatrix = new THREE.Matrix4();
    const baseWorldVec = new THREE.Vector3();
    const shiftedWorldVec = new THREE.Vector3();
    const worldOffsetVec = new THREE.Vector3();

    clonedScene.updateMatrixWorld(true);

    for (const [partId, wrapper] of partWrappersMap.entries()) {
      const data = partExplodeData.get(partId);
      const basePos = wrapper.userData.baseLocalPosition ?? ZERO_VEC;
      let target = wrapper.userData.explodeTarget;
      if (!target) {
        target = new THREE.Vector3();
        wrapper.userData.explodeTarget = target;
      }

      const detachedWorldOffset = detachedOffsetsById?.[partId];
      if (explodeMode === 'all' && data?.systemTarget) {
        target.copy(basePos).addScaledVector(data.systemTarget, clampedIntensity);
      } else if (Array.isArray(detachedWorldOffset)) {
        // Converte o deslocamento em world space para o espaço local do pai (respeita rotação/escala do .glb)
        worldOffsetVec.set(
          detachedWorldOffset[0] || 0,
          detachedWorldOffset[1] || 0,
          detachedWorldOffset[2] || 0,
        );
        const parent = wrapper.parent;
        if (parent) {
          baseWorldVec.copy(basePos).applyMatrix4(parent.matrixWorld);
          shiftedWorldVec.copy(baseWorldVec).add(worldOffsetVec);
          parentInvMatrix.copy(parent.matrixWorld).invert();
          target.copy(shiftedWorldVec).applyMatrix4(parentInvMatrix);
        } else {
          target.copy(basePos).add(worldOffsetVec);
        }
      } else {
        target.copy(basePos);
      }
    }

    targetLayerOffsetXRef.current = explodeMode === 'layers' ? layerOffsetX : 0;
    explodeActiveRef.current = true;
    invalidate();
  }, [
    clonedScene,
    detachedOffsetsById,
    explodeIntensity,
    explodeMode,
    invalidate,
    layerOffsetX,
    partExplodeData,
    partWrappersMap,
  ]);

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.05);
    let needsNextFrame = false;
    const group = systemGroupRef.current;

    // 1. Crossfade (180ms, easeOutCubic) + escala sutil (0.985 -> 1) + damp de opacidade
    const fade = fadeRef.current;
    let shouldSyncOpacity = false;

    if (opacityAnimActiveRef.current) {
      const nextOpacity = THREE.MathUtils.damp(
        currentLayerOpacityRef.current,
        targetLayerOpacityRef.current,
        OPACITY_DAMP_LAMBDA,
        dt,
      );
      if (Math.abs(nextOpacity - targetLayerOpacityRef.current) > 0.002) {
        currentLayerOpacityRef.current = nextOpacity;
        needsNextFrame = true;
      } else {
        currentLayerOpacityRef.current = targetLayerOpacityRef.current;
        opacityAnimActiveRef.current = false;
      }
      shouldSyncOpacity = true;
    }

    if (fade.active) {
      const step = dt / CROSSFADE_DURATION_SEC;
      if (fade.target > fade.progress) {
        fade.progress = Math.min(1, fade.progress + step);
      } else {
        fade.progress = Math.max(0, fade.progress - step);
      }

      const eased = easeOutCubic(fade.progress);
      const effectiveFadeOpacity = eased * currentLayerOpacityRef.current;
      syncMaterialsOpacity(eased);
      shouldSyncOpacity = false;

      if (group) {
        // Escala sutil apenas no fade-in; no fade-out mantém 1 para evitar penetração/Z-fighting sobre ossos
        const s = fade.target > 0 ? THREE.MathUtils.lerp(SCALE_FROM, 1, eased) : 1;
        group.scale.setScalar(s);
        group.position.y = SCALE_PIVOT_Y * (1 - s);
        group.visible = effectiveFadeOpacity > 0.02 || (fade.target > 0 && fade.progress > 0.001);
      }

      if (Math.abs(fade.progress - fade.target) <= 1e-4) {
        fade.progress = fade.target;
        fade.active = false;
        const finalEased = easeOutCubic(fade.progress);
        syncMaterialsOpacity(finalEased);
        if (group) {
          group.scale.setScalar(1);
          group.position.y = 0;
          group.visible = fade.target > 0;
        }
      } else {
        needsNextFrame = true;
      }
    } else if (shouldSyncOpacity) {
      syncMaterialsOpacity(easeOutCubic(fade.progress));
    }

    // 2. Separação anatômica com damp suave (inércia)
    if (explodeActiveRef.current) {
      let stillMoving = false;

      // Deslocamento horizontal da camada inteira (modo Camadas)
      const nextLayerX = THREE.MathUtils.damp(
        layerOffsetXRef.current,
        targetLayerOffsetXRef.current,
        EXPLODE_DAMP_LAMBDA,
        dt,
      );
      if (Math.abs(nextLayerX - targetLayerOffsetXRef.current) > 0.0005) {
        layerOffsetXRef.current = nextLayerX;
        stillMoving = true;
      } else {
        layerOffsetXRef.current = targetLayerOffsetXRef.current;
      }
      if (group) {
        group.position.x = layerOffsetXRef.current;
      }

      // Deslocamento controlado das peças individuais (interpolação suave entre baseLocalPosition e target)
      for (const wrapper of partWrappersMap.values()) {
        const target = wrapper.userData.explodeTarget ?? wrapper.userData.baseLocalPosition ?? ZERO_VEC;
        if (wrapper.position.distanceToSquared(target) > 0.000004) {
          wrapper.position.x = THREE.MathUtils.damp(
            wrapper.position.x,
            target.x,
            EXPLODE_DAMP_LAMBDA,
            dt,
          );
          wrapper.position.y = THREE.MathUtils.damp(
            wrapper.position.y,
            target.y,
            EXPLODE_DAMP_LAMBDA,
            dt,
          );
          wrapper.position.z = THREE.MathUtils.damp(
            wrapper.position.z,
            target.z,
            EXPLODE_DAMP_LAMBDA,
            dt,
          );
          wrapper.updateMatrix();
          stillMoving = true;
        } else if (!wrapper.position.equals(target)) {
          wrapper.position.copy(target);
          wrapper.updateMatrix();
        }
      }

      if (!stillMoving) {
        explodeActiveRef.current = false;
      } else {
        needsNextFrame = true;
      }
    }

    if (needsNextFrame) {
      invalidate();
    }
  }, EXPLODE_FRAME_PRIORITY);

  // Atualiza alvo de opacidade/isolamento (animado suavemente via damp) e visibilidade de fáscias
  useEffect(() => {
    const isLayerDimmed = isolatedIds.length > 0;
    const nextTarget = isLayerDimmed ? Math.min(layer.opacity, 0.12) : layer.opacity;
    targetLayerOpacityRef.current = nextTarget;
    if (Math.abs(currentLayerOpacityRef.current - nextTarget) > 0.002) {
      opacityAnimActiveRef.current = true;
    } else {
      currentLayerOpacityRef.current = nextTarget;
      syncMaterialsOpacity(easeOutCubic(fadeRef.current.progress));
    }

    for (const [partId, meshes] of meshesByPartId.entries()) {
      const hiddenFascia =
        (system === 'muscular' || system === 'organs' || system === 'nervous') &&
        !showFascia &&
        isFasciaOrBursa(partId);
      const hiddenByUser = hiddenIds.includes(partId);
      const hiddenBySubsystem =
        system === 'organs' &&
        activeOrganSubsystem !== 'all' &&
        !isOrganPartInSubsystem(partId, activeOrganSubsystem);
      for (const mesh of meshes) {
        const isHidden = hiddenFascia || hiddenByUser || hiddenBySubsystem;
        mesh.visible = !isHidden;
        mesh.layers.set(isHidden ? 1 : 0);
        mesh.raycast = isHidden ? NOOP_RAYCAST : DEFAULT_RAYCAST;
      }
    }

    invalidate();
  }, [
    activeOrganSubsystem,
    hiddenIds,
    invalidate,
    isolatedIds,
    layer.opacity,
    meshesByPartId,
    showFascia,
    syncMaterialsOpacity,
    system,
  ]);

  // Aplica/remove plano de corte anatômico no pool de materiais (ou apenas nas peças focadas)
  useEffect(() => {
    const clipWholePool = Boolean(clipPlane) && !clipSelectedOnly;
    const poolPlanes = clipWholePool ? [clipPlane] : EMPTY_CLIPPING_PLANES;

    for (const mat of materialPool.values()) {
      applyMaterialClip(mat, poolPlanes, clipWholePool);
    }

    for (const mesh of prevSelectedMeshesRef.current) {
      const partId = mesh.userData.highlightPartId;
      const clipThisMesh = Boolean(clipPlane) && (!clipSelectedOnly || clipTargetIdSet.has(partId));
      const meshPlanes = clipThisMesh ? [clipPlane] : EMPTY_CLIPPING_PLANES;
      const currentMat = mesh.material;
      if (Array.isArray(currentMat)) {
        currentMat.forEach((m) => applyMaterialClip(m, meshPlanes, clipThisMesh));
      } else if (currentMat) {
        applyMaterialClip(currentMat, meshPlanes, clipThisMesh);
      }
    }

    invalidate();
  }, [clipPlane, clipSelectedOnly, clipTargetIdSet, invalidate, materialPool]);

  // Destaca todas as estruturas selecionadas (e cria clones dedicados para peças isoladas/focadas em corte)
  useEffect(() => {
    const restorePrevious = () => {
      for (const mesh of prevSelectedMeshesRef.current) {
        const currentMat = mesh.material;
        const pooledMat = mesh.userData.pooledMaterial;
        delete mesh.userData.highlightPartId;
        getOutlinedMeshes().delete(mesh);
        if (pooledMat && currentMat !== pooledMat) {
          mesh.material = pooledMat;
          if (Array.isArray(currentMat)) {
            currentMat.forEach((m) => m.dispose());
          } else {
            currentMat?.dispose();
          }
        }
      }
      prevSelectedMeshesRef.current = [];
    };

    restorePrevious();

    const toneByPartId = new Map();
    if (quizHighlightId) {
      toneByPartId.set(quizHighlightId, quizHighlightTone ?? 'target');
    } else {
      const effectiveSelected =
        selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
      for (const id of isolatedIds) {
        toneByPartId.set(id, 'isolated');
      }
      if (clipPlane && clipSelectedOnly) {
        for (const id of clipTargetIdSet) {
          if (!toneByPartId.has(id)) {
            toneByPartId.set(id, 'isolated');
          }
        }
      }
      // Peças que encobrem o acidente em foco ficam quase transparentes
      for (const id of ghostIds) {
        if (!toneByPartId.has(id)) toneByPartId.set(id, 'ghost');
      }
      for (const id of effectiveSelected) {
        toneByPartId.set(id, 'selected');
      }
    }

    if (toneByPartId.size > 0) {
      const highlightOpacity =
        fadeRef.current.target > 0 ? 1 : easeOutCubic(fadeRef.current.progress);
      for (const [partId, tone] of toneByPartId.entries()) {
        const targetMeshes = meshesByPartId.get(partId);
        if (!targetMeshes) continue;
        const clipThisMesh = Boolean(clipPlane) && (!clipSelectedOnly || clipTargetIdSet.has(partId));
        const meshPlanes = clipThisMesh ? [clipPlane] : EMPTY_CLIPPING_PLANES;

        const mainMaterial = getMainMaterial(targetMeshes);
        const isLight = mainMaterial ? isLightMaterial(mainMaterial) : true;
        const isOutlined = OUTLINED_TONES.has(tone);
        // Isolada ou com um acidente em foco, a peça mostra a própria superfície e só o contorno a marca
        const materialTone =
          tone === 'selected' && (naturalSelectionColor || isolatedIds.includes(partId))
            ? 'isolated'
            : tone;

        for (const mesh of targetMeshes) {
          const base = mesh.userData.pooledMaterial;
          if (!base) continue;
          const cloned = Array.isArray(base)
            ? base.map((m) => {
                const c = createHighlightedAnatomyClone(m, materialTone, isLight);
                c.userData.baseSide = m.userData?.baseSide ?? THREE.FrontSide;
                applyMaterialOpacity(c, highlightOpacity * c.userData.toneOpacity);
                applyMaterialClip(c, meshPlanes, clipThisMesh);
                return c;
              })
            : (() => {
                const c = createHighlightedAnatomyClone(base, materialTone, isLight);
                c.userData.baseSide = base.userData?.baseSide ?? THREE.FrontSide;
                applyMaterialOpacity(c, highlightOpacity * c.userData.toneOpacity);
                applyMaterialClip(c, meshPlanes, clipThisMesh);
                return c;
              })();
          mesh.material = cloned;
          mesh.userData.highlightPartId = partId;
          prevSelectedMeshesRef.current.push(mesh);
          if (isOutlined) getOutlinedMeshes().set(mesh, tone);
        }
      }
    }

    invalidate();
    return restorePrevious;
  }, [
    clipPlane,
    clipSelectedOnly,
    clipTargetIdSet,
    ghostIds,
    invalidate,
    isolatedIds,
    meshesByPartId,
    naturalSelectionColor,
    quizHighlightId,
    quizHighlightTone,
    selectedId,
    selectedIds,
  ]);

  // Id clicável desta camada na interseção (null se inativa, oculta ou no trecho cortado)
  const resolvePick = useCallback(
    (hit) => {
      if (!active || !layer.visible || fadeRef.current.target === 0) return null;
      const id = resolvePartId(hit.object, clonedScene);
      if (!id) return null;
      const isTargetClipped = Boolean(clipPlane) && (!clipSelectedOnly || clipTargetIdSet.has(id));
      return isTargetClipped && isPointClipped(hit.point, clipPlane) ? null : id;
    },
    [active, clipPlane, clipSelectedOnly, clipTargetIdSet, clonedScene, layer.visible],
  );
  const pickUserData = useMemo(() => ({ resolvePick }), [resolvePick]);

  return (
    <group
      ref={systemGroupRef}
      userData={pickUserData}
      onClick={(e) => {
        // O toque é resolvido pelo palco, com tolerância ao tamanho do dedo
        if (e.delta > 6 || isTouchPick?.()) return;
        // Decide entre todas as camadas sob o cursor: uma translúcida não barra o que está atrás
        const picked = pickAnatomyTarget(e.intersections);
        if (!picked) return;
        e.stopPropagation();
        onSelect(picked.id, {
          multi: Boolean(e.shiftKey || e.metaKey || e.ctrlKey),
        });
      }}
    >
      <primitive object={clonedScene} />
    </group>
  );
}

class GlbErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function GlbLayerLoader(props) {
  const { url } = props;
  // Cada nova tentativa remonta a camada; sem a chave, a falha anterior ficaria presa
  const { attempt } = useModelLoad(url);
  return (
    <GlbErrorBoundary key={attempt} fallback={null} onError={() => modelLoads.fail(url)}>
      <Suspense fallback={null}>
        <GlbScene {...props} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
