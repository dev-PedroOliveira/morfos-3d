import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SYSTEM_GLB_PATHS } from '../../hooks/useAvailableGlbSystems';
import { useTrackpadOrbitControls } from '../../hooks/useTrackpadOrbitControls';
import { getAnatomyName } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { DEFAULT_CAMERA_POS, DEFAULT_CAMERA_TARGET, resolveCameraGoal } from '../../utils/camera';
import { describeCanvas } from '../../utils/canvasDescription';
import { createClipPlane, updateThreeClipPlane } from '../../utils/cutPlane';
import { prefersReducedMotion } from '../../utils/reducedMotion';
import { clampLabelPosition, normalizeInsets } from '../../utils/viewportInsets';
import { GlbLayerLoader } from './GlbLayerLoader';
import { findClearCameraPosition, pickTouchedPart } from './idBuffer';
import { LandmarkClearance } from './LandmarkClearance';
import { PartClearance } from './PartClearance';
import { LandmarkPins } from './LandmarkPins';
import { SectionPieceScene } from './SectionPieceScene';
import { SelectionOutline } from './SelectionOutline';
import { StageLoading } from './StageLoading';
import { useExplodeFollow } from './useExplodeFollow';
import { ViewportInsets } from './ViewportInsets';

const CAMERA_TRAVEL_S = 0.9;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const MIN_DISTANCE = 0.05;
const MAX_DISTANCE = 6.5;
// Deslize que ainda conta como toque, em px
const TAP_SLOP_PX = 10;
const EMPTY_IDS = [];

function clampCameraTarget(target) {
  target.x = THREE.MathUtils.clamp(target.x, -1.6, 1.6);
  target.y = THREE.MathUtils.clamp(target.y, -0.3, 2.3);
  target.z = THREE.MathUtils.clamp(target.z, -1.6, 1.6);
}

const CLINICAL_TONE_MAPPING = THREE.AgXToneMapping ?? THREE.NeutralToneMapping;

function CameraFillLight({ intensity = 0.28 }) {
  const lightRef = useRef(null);

  useFrame(({ camera }) => {
    const light = lightRef.current;
    if (!light) return;
    light.position.copy(camera.position);
  });

  return <directionalLight ref={lightRef} intensity={intensity} color="#f5f8ff" />;
}

function createStudioBackgroundTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.44,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.72,
    );
    grad.addColorStop(0, '#20242d');
    grad.addColorStop(0.55, '#13161c');
    grad.addColorStop(1, '#0a0b0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function CameraRig({ command, focusPartId = null }) {
  const controlsRef = useRef(null);
  const { camera, gl, invalidate } = useThree();
  const animRef = useRef({
    active: false,
    elapsed: 0,
    goalPos: new THREE.Vector3(...DEFAULT_CAMERA_POS),
    goalTarget: new THREE.Vector3(...DEFAULT_CAMERA_TARGET),
    fromTarget: new THREE.Vector3(),
    from: new THREE.Spherical(),
    to: new THREE.Spherical(),
  });
  const heldRef = useRef(null);
  const lastCommandIdRef = useRef(null);

  const focusPartIdRef = useRef(focusPartId);
  useEffect(() => {
    focusPartIdRef.current = focusPartId;
  }, [focusPartId]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!command || !controls) return;
    // O StrictMode roda o efeito duas vezes, e um comando relativo não pode valer em dobro
    if (lastCommandIdRef.current === command.id) return;
    lastCommandIdRef.current = command.id;
    const anim = animRef.current;
    const current = anim.active
      ? { position: anim.goalPos.toArray(), target: anim.goalTarget.toArray() }
      : { position: camera.position.toArray(), target: controls.target.toArray() };
    const goal = resolveCameraGoal(command, current);
    // Ao focar um acidente, procura um ângulo em que nada fique na frente dele
    const position =
      command.focus && focusPartIdRef.current
        ? findClearCameraPosition(gl, {
            point: command.focus.point,
            partId: focusPartIdRef.current,
            position: goal.position,
          })
        : goal.position;
    anim.goalPos.set(...position);
    anim.goalTarget.set(...goal.target);
    anim.fromTarget.copy(controls.target);
    anim.from.setFromVector3(camera.position.clone().sub(controls.target));
    anim.to.setFromVector3(anim.goalPos.clone().sub(anim.goalTarget));
    // Pelo caminho mais curto em volta do corpo, nunca por dentro
    const turn = anim.to.theta - anim.from.theta;
    anim.to.theta = anim.from.theta + Math.atan2(Math.sin(turn), Math.cos(turn));
    // O controle de Separação acompanha o dedo, sem percurso
    anim.elapsed = command.rescale || prefersReducedMotion() ? CAMERA_TRAVEL_S : 0;
    anim.active = true;
    heldRef.current = null;
    invalidate();
  }, [camera, command, gl, invalidate]);

  const cancelCameraAnimation = useCallback(() => {
    animRef.current.active = false;
  }, []);

  // Um clique no meio do percurso só pausa; arrastar passa o controle para a pessoa
  const handleControlsStart = useCallback(() => {
    heldRef.current = animRef.current.active ? camera.position.clone() : null;
    animRef.current.active = false;
  }, [camera]);
  const handleControlsEnd = useCallback(() => {
    const held = heldRef.current;
    heldRef.current = null;
    if (!held || held.distanceToSquared(camera.position) > 1e-8) return;
    animRef.current.active = true;
    invalidate();
  }, [camera, invalidate]);

  useTrackpadOrbitControls({
    controlsRef,
    camera,
    gl,
    invalidate,
    minDistance: MIN_DISTANCE,
    maxDistance: MAX_DISTANCE,
    clampTarget: clampCameraTarget,
    onInteract: cancelCameraAnimation,
  });

  useFrame((state, delta) => {
    const anim = animRef.current;
    if (!anim.active || !controlsRef.current) return;

    const controls = controlsRef.current;
    const cam = state.camera;
    anim.elapsed += Math.min(delta, 0.05);
    const t = Math.min(anim.elapsed / CAMERA_TRAVEL_S, 1);
    if (t < 1) {
      const k = easeInOut(t);
      controls.target.lerpVectors(anim.fromTarget, anim.goalTarget, k);
      cam.position
        .setFromSphericalCoords(
          THREE.MathUtils.lerp(anim.from.radius, anim.to.radius, k),
          THREE.MathUtils.lerp(anim.from.phi, anim.to.phi, k),
          THREE.MathUtils.lerp(anim.from.theta, anim.to.theta, k),
        )
        .add(controls.target);
      controls.update();
      invalidate();
    } else {
      cam.position.copy(anim.goalPos);
      controls.target.copy(anim.goalTarget);
      controls.update();
      anim.active = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={DEFAULT_CAMERA_TARGET}
      enableDamping
      dampingFactor={0.08}
      enableZoom
      enablePan
      screenSpacePanning
      rotateSpeed={0.95}
      panSpeed={1.25}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.PAN,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={handleControlsStart}
      onEnd={handleControlsEnd}
    />
  );
}

const LABEL_LIFT_PX = 10;
const labelPoint = new THREE.Vector3();

function FloatingLabel({ structure, activeLandmark, anatomyLanguage, showLatinSubtitle, insets }) {
  const groupRef = useExplodeFollow(structure.id);
  const boxRef = useRef(null);
  const { top, right, bottom, left } = normalizeInsets(insets);
  // O nome nunca passa por baixo das barras nem sai da tela
  const placeLabel = useCallback(
    (anchor, camera, size) => {
      anchor.getWorldPosition(labelPoint).project(camera);
      return clampLabelPosition({
        x: ((labelPoint.x + 1) / 2) * size.width,
        y: ((1 - labelPoint.y) / 2) * size.height - LABEL_LIFT_PX,
        width: boxRef.current?.offsetWidth ?? 0,
        height: boxRef.current?.offsetHeight ?? 0,
        stage: size,
        insets: { top, right, bottom, left },
      });
    },
    [bottom, left, right, top],
  );
  const [x, y, z] = activeLandmark ? activeLandmark.position : structure.focusTarget;
  const primaryName = activeLandmark
    ? getAnatomyName(activeLandmark, anatomyLanguage)
    : getAnatomyName(structure, anatomyLanguage);
  const latinName = activeLandmark ? activeLandmark.names.la : structure.names.la;
  const showLatin =
    showLatinSubtitle &&
    anatomyLanguage !== 'la' &&
    Boolean(latinName) &&
    latinName !== primaryName;

  return (
    <group ref={groupRef}>
      <Html
        position={[x, y + (activeLandmark ? 0.045 : 0.05), z]}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
        calculatePosition={placeLabel}
      >
        <div
          ref={boxRef}
          className="whitespace-nowrap rounded-lg border border-white/15 bg-zinc-950/95 px-2.5 py-1.5 text-center shadow-xl"
        >
          <p className="text-xs font-medium text-zinc-100">{primaryName}</p>
          {showLatin && <p className="text-[10px] italic text-zinc-400">{latinName}</p>}
        </div>
      </Html>
    </group>
  );
}

const NOOP_RAYCAST = () => {};

const GUIDE_GEOMETRY = new THREE.BufferGeometry().setFromPoints(
  [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
);
const GUIDE_MARGIN = 0.08;
const GUIDE_MIN_SIZE = 0.18;
// Rotação do contorno e os eixos do corpo que dão a sua largura e altura
const GUIDE_PLANES = {
  x: { rotation: [0, Math.PI / 2, 0], sides: [2, 1] },
  y: { rotation: [-Math.PI / 2, 0, 0], sides: [0, 2] },
  z: { rotation: [0, 0, 0], sides: [0, 1] },
};
const AXIS_ORDER = ['x', 'y', 'z'];

function CutPlaneSync({ clipPlane, cutState, guideBounds }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (cutState?.enabled) {
      updateThreeClipPlane(clipPlane, cutState);
    }
    invalidate();
  }, [
    clipPlane,
    cutState,
    cutState?.axis,
    cutState?.enabled,
    cutState?.inverted,
    cutState?.position,
    invalidate,
  ]);

  if (!cutState?.enabled || !cutState.showGuide) return null;

  const { min, max } = guideBounds;
  const { rotation, sides } = GUIDE_PLANES[cutState.axis];
  const position = AXIS_ORDER.map((axis, i) =>
    axis === cutState.axis ? cutState.position : (min[i] + max[i]) / 2,
  );
  const [width, height] = sides.map((i) =>
    Math.max(max[i] - min[i] + GUIDE_MARGIN, GUIDE_MIN_SIZE),
  );

  // Só o contorno: uma placa preenchida mancha a tela quando a câmera chega perto
  return (
    <lineLoop
      geometry={GUIDE_GEOMETRY}
      position={position}
      rotation={rotation}
      scale={[width, height, 1]}
      raycast={NOOP_RAYCAST}
    >
      <lineBasicMaterial color="#f59e0b" transparent opacity={0.85} depthWrite={false} />
    </lineLoop>
  );
}

function WebGLContextMonitor({ isAtlasMode, onContextLost, onContextRestored }) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const canvas = gl?.domElement;
    if (!canvas) return undefined;

    const handleContextLost = (event) => {
      event.preventDefault();
      onContextLost?.();
    };

    const handleContextRestored = () => {
      gl.localClippingEnabled = true;
      onContextRestored?.();
      invalidate();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
    };
  }, [gl, invalidate, onContextLost, onContextRestored]);

  useEffect(() => {
    invalidate();
  }, [invalidate, isAtlasMode]);

  return null;
}

// O nome vai no próprio <canvas>: no contêiner, role="img" esconderia os botões dos pins
function CanvasAccessibility({ label, descriptionId, covered }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    canvas.setAttribute('aria-describedby', descriptionId);
    // Com o catálogo do Laboratório aberto por cima, o palco não tem o que anunciar
    canvas.removeAttribute('aria-hidden');
    if (covered) canvas.setAttribute('aria-hidden', 'true');
  }, [covered, descriptionId, gl, label]);

  return null;
}

/** Entrega ao contêiner a busca da peça tocada, que precisa da câmera e do renderizador. */
function TouchPicker({ pickRef }) {
  const get = useThree((state) => state.get);

  useEffect(() => {
    pickRef.current = (clientX, clientY) => {
      const { gl, camera, size } = get();
      const rect = gl.domElement.getBoundingClientRect();
      return pickTouchedPart({
        gl,
        camera,
        width: size.width,
        height: size.height,
        x: clientX - rect.left,
        y: clientY - rect.top,
      });
    };
    return () => {
      pickRef.current = null;
    };
  }, [get, pickRef]);

  return null;
}

export function AnatomyCanvas({
  appMode = 'whole_body',
  theme = 'dark',
  layers,
  activatedSystems,
  showFascia,
  activeOrganSubsystem = 'all',
  showLandmarks,
  landmarks,
  activeLandmarkId,
  selectedId,
  selectedIds = [],
  revealedId = null,
  structurePanelOpen = false,
  isolatedIds = [],
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  showLatinSubtitle,
  catalogById,
  cameraCommand,
  quizHighlightId,
  quizHighlightTone,
  hiddenIds,
  explodeMode,
  explodeIntensity = 0.5,
  detachedOffsetsById = null,
  cutState,
  clipSelectedOnly = false,
  clipTargetIds = null,
  cutGuideBounds,
  activeSectionPiece,
  sectionGuideItems = null,
  sectionActiveGroupId = null,
  sectionPinVisibilityMode = 'group',
  hideSectionPinNames,
  revealedSectionPinIds,
  sectionGridMode = false,
  sectionCalibrateMode = false,
  viewportInsets = null,
  onSectionCalibrateCapture,
  onSelect,
  onSelectSectionStructure,
  onSelectLandmark,
  onCatalogDiscovered,
}) {
  const studioBg = useMemo(() => createStudioBackgroundTexture(), []);
  const clipPlane = useMemo(() => createClipPlane(), []);
  const isLightTheme = theme === 'light';
  const isAtlasMode = appMode === 'whole_body' && !activeSectionPiece;
  const [hasEnteredAtlas, setHasEnteredAtlas] = useState(() => isAtlasMode);
  const [contextLost, setContextLost] = useState(false);

  if (isAtlasMode && !hasEnteredAtlas) {
    setHasEnteredAtlas(true);
  }

  useEffect(() => {
    return () => {
      studioBg.dispose();
    };
  }, [studioBg]);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const handleContextRestored = useCallback(() => {
    setContextLost(false);
  }, []);

  const descriptionId = useId();
  const t = translations[uiLanguage] ?? translations.pt;
  const canvasLabel = describeCanvas({ t, uiLanguage, layers, sectionPiece: activeSectionPiece });

  const activeStructure = selectedId ? catalogById[selectedId] : undefined;
  const activeLandmark = activeLandmarkId
    ? landmarks.find((lm) => lm.id === activeLandmarkId)
    : undefined;

  // Muda quando algo que pode encobrir a peça ou o acidente aparece, some ou fica translúcido
  const revealing = Boolean(activeStructure) && revealedId === selectedId && !isolatedIds.length;
  const clearanceKey = activeLandmark || revealing
    ? JSON.stringify([layers, hiddenIds, isolatedIds, showFascia, activeOrganSubsystem])
    : '';
  const [ghostIds, setGhostIds] = useState(EMPTY_IDS);
  const handleGhostsChange = useCallback((ids) => {
    setGhostIds((prev) => (prev.join() === ids.join() ? prev : ids));
  }, []);

  // O dedo cobre mais que um pixel: no atlas, o toque procura a peça mais próxima na tela
  const pickTouchRef = useRef(null);
  const gestureRef = useRef({ isTouch: false, x: 0, y: 0 });
  const isTouchPick = useCallback(() => gestureRef.current.isTouch, []);

  return (
    <div
      className="canvas-touch-area relative h-full w-full bg-[#0d0f13]"
      onPointerDownCapture={(e) => {
        gestureRef.current = {
          isTouch: isAtlasMode && e.pointerType === 'touch',
          x: e.clientX,
          y: e.clientY,
        };
      }}
      onClick={(e) => {
        const { isTouch, x, y } = gestureRef.current;
        if (!isTouch || !(e.target instanceof HTMLCanvasElement)) return;
        if (e.nativeEvent.landmarkHandled) return;
        if (Math.hypot(e.clientX - x, e.clientY - y) > TAP_SLOP_PX) return;
        onSelect(pickTouchRef.current?.(e.clientX, e.clientY) ?? null);
      }}
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        gl={{
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
          antialias: true,
          toneMapping: CLINICAL_TONE_MAPPING,
          toneMappingExposure: isLightTheme ? 0.98 : 1.08,
        }}
        camera={{ position: DEFAULT_CAMERA_POS, fov: 42, near: 0.01, far: 30 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        onPointerMissed={(e) => {
          if (e.type === 'click' && !isTouchPick()) {
            onSelect(null);
          }
        }}
      >
        <primitive object={studioBg} attach="background" />

        {/* IBL procedural de estúdio médico (resolution=256, frames=1: assa uma única vez, 0 KB externo) */}
        <Environment
          resolution={256}
          frames={1}
          environmentIntensity={isLightTheme ? 0.72 : 0.95}
        >
          {/* Softbox superior neutro */}
          <Lightformer
            form="rect"
            intensity={1.35}
            color="#ffffff"
            position={[0.6, 4.2, 2.4]}
            scale={[6, 5, 1]}
            target={[0, 0.95, 0]}
          />
          {/* Preenchimento lateral frio suave */}
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#dce8ff"
            position={[-3.8, 1.8, 2.2]}
            scale={[4.5, 6, 1]}
            target={[0, 0.95, 0]}
          />
          {/* Recorte traseiro suave */}
          <Lightformer
            form="ring"
            intensity={1.3}
            color="#e4efff"
            position={[-1.2, 3.0, -3.6]}
            scale={4.5}
            target={[0, 0.95, 0]}
          />
          {/* Rebatedor inferior sutil para cavidades */}
          <Lightformer
            form="rect"
            intensity={0.45}
            color="#333a47"
            position={[0, -2.5, 0.5]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[6, 6, 1]}
          />
        </Environment>

        {/* Rig de iluminação de estúdio médico: Hemisphere + 3 pontos + micro-fill de câmera */}
        <hemisphereLight
          args={['#eef3ff', '#2a2f3a', activeSectionPiece ? 0.65 : 0.55]}
        />
        {/* Key Light frontal superior-direita */}
        <directionalLight
          position={[2.6, 3.6, 3.2]}
          intensity={activeSectionPiece ? 1.15 : 1.45}
          color="#fffcf5"
        />
        {/* Fill Light frontal esquerda-baixa */}
        <directionalLight
          position={[-2.8, 1.2, 2.4]}
          intensity={0.45}
          color="#dce8ff"
        />
        {/* Rim Light traseira superior para recorte contra o fundo grafite */}
        <directionalLight
          position={[-1.4, 3.0, -3.2]}
          intensity={isLightTheme ? 0.55 : activeSectionPiece ? 0.72 : 0.9}
          color="#e4efff"
        />
        {/* Micro-fill acoplado à câmera para legibilidade em zoom interno/posterior */}
        <CameraFillLight intensity={activeSectionPiece ? 0.25 : 0.3} />

        {/* Base circular minimalista abaixo dos pés */}
        {isAtlasMode && (
          <group position={[0, 0.02, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.31, 0.322, 64]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.12} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.44, 0.444, 64]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.05} />
            </mesh>
          </group>
        )}

        {activeSectionPiece && (
          <SectionPieceScene
            piece={activeSectionPiece}
            guideItems={sectionGuideItems}
            uiLanguage={uiLanguage}
            anatomyLanguage={anatomyLanguage}
            activeStructureId={selectedId}
            activeGroupId={sectionActiveGroupId}
            pinVisibilityMode={sectionPinVisibilityMode}
            hidePinNames={hideSectionPinNames}
            revealedPinIds={revealedSectionPinIds}
            showGrid={sectionGridMode}
            calibrateMode={sectionCalibrateMode}
            onCalibrateCapture={onSectionCalibrateCapture}
            onSelectStructure={onSelectSectionStructure}
          />
        )}

        {hasEnteredAtlas && (
          <group visible={isAtlasMode}>
            {Object.keys(SYSTEM_GLB_PATHS).map((system) =>
              activatedSystems[system] ? (
                <GlbLayerLoader
                  key={system}
                  system={system}
                  url={SYSTEM_GLB_PATHS[system]}
                  active={isAtlasMode}
                  layer={layers[system]}
                  showFascia={showFascia}
                  activeOrganSubsystem={activeOrganSubsystem}
                  selectedId={selectedId}
                  selectedIds={selectedIds}
                  isolatedIds={isolatedIds}
                  quizHighlightId={quizHighlightId}
                  quizHighlightTone={quizHighlightTone}
                  hiddenIds={hiddenIds}
                  explodeMode={explodeMode}
                  explodeIntensity={explodeIntensity}
                  detachedOffsetsById={detachedOffsetsById}
                  clipPlane={cutState?.enabled ? clipPlane : null}
                  clipSelectedOnly={clipSelectedOnly}
                  clipTargetIds={clipTargetIds}
                  ghostIds={activeLandmark || revealing ? ghostIds : EMPTY_IDS}
                  isTouchPick={isTouchPick}
                  naturalSelectionColor={Boolean(activeLandmark)}
                  onSelect={(id, options) => onSelect(id, options)}
                  onCatalogDiscovered={onCatalogDiscovered}
                />
              ) : null,
            )}
          </group>
        )}

        {isAtlasMode && (
          <>
            {showLandmarks && landmarks.length > 0 && (
              <LandmarkPins
                landmarks={landmarks}
                activeLandmarkId={activeLandmarkId}
                anatomyLanguage={anatomyLanguage}
                onSelectLandmark={onSelectLandmark}
                partId={selectedId}
                clipPlane={
                  cutState?.enabled && (!clipSelectedOnly || clipTargetIds?.includes(selectedId))
                    ? clipPlane
                    : null
                }
              />
            )}

            {activeStructure && (!structurePanelOpen || activeLandmark) && (
              <FloatingLabel
                structure={activeStructure}
                activeLandmark={activeLandmark}
                anatomyLanguage={anatomyLanguage}
                showLatinSubtitle={showLatinSubtitle}
                insets={viewportInsets}
              />
            )}

            {activeLandmark && (
              <LandmarkClearance
                landmark={activeLandmark}
                partId={selectedId}
                sceneKey={clearanceKey}
                onChange={handleGhostsChange}
              />
            )}

            {revealing && !activeLandmark && (
              <PartClearance
                partId={selectedId}
                sceneKey={clearanceKey}
                onChange={handleGhostsChange}
              />
            )}

            <TouchPicker pickRef={pickTouchRef} />

            <SelectionOutline />

            <CutPlaneSync clipPlane={clipPlane} cutState={cutState} guideBounds={cutGuideBounds} />
          </>
        )}

        <CanvasAccessibility
          label={canvasLabel}
          descriptionId={descriptionId}
          covered={appMode !== 'whole_body' && !activeSectionPiece}
        />

        <WebGLContextMonitor
          isAtlasMode={isAtlasMode}
          onContextLost={handleContextLost}
          onContextRestored={handleContextRestored}
        />

        <ViewportInsets insets={viewportInsets} />

        <CameraRig command={cameraCommand} focusPartId={selectedId} />
      </Canvas>

      {isAtlasMode && (
        <StageLoading
          layers={layers}
          activatedSystems={activatedSystems}
          insets={viewportInsets}
          uiLanguage={uiLanguage}
          t={t}
        />
      )}

      <p id={descriptionId} className="sr-only">
        {t.canvasDescription}
      </p>

      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/90 px-4 text-center"
        >
          <div className="max-w-sm rounded-2xl border border-amber-400/30 bg-zinc-900 p-5 shadow-2xl">
            <p className="text-sm font-semibold text-zinc-100">
              {uiLanguage === 'en'
                ? '3D graphics context interrupted'
                : 'Contexto gráfico 3D interrompido'}
            </p>
            <p className="mt-1.5 text-xs text-zinc-400">
              {uiLanguage === 'en'
                ? 'Attempting to restore WebGL automatically. If the model does not reappear, reload the page.'
                : 'Tentando restaurar o WebGL automaticamente. Se o modelo não reaparecer, recarregue a página.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              {uiLanguage === 'en' ? 'Reload page' : 'Recarregar página'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
