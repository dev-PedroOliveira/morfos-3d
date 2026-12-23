import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { getAnatomyName } from '../../i18n/localeHelpers';
import { useExplodeFollow } from './useExplodeFollow';

const PIN_GEOMETRY = new THREE.SphereGeometry(0.006, 12, 12);
const PIN_ACTIVE_GEOMETRY = new THREE.SphereGeometry(0.0085, 12, 12);
const PIN_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#e4e4e7',
  depthTest: false,
});
const PIN_ACTIVE_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#fbbf24',
  depthTest: false,
});

// Abaixo deste cosseno entre a face do acidente e a câmera, ele está do outro lado do osso.
const BACK_FACING_LIMIT = -0.25;
const toCamera = new THREE.Vector3();

function LandmarkPin({ landmark, isActive, anatomyLanguage, onSelectLandmark }) {
  const meshRef = useRef(null);
  const buttonRef = useRef(null);

  useFrame(({ camera }) => {
    if (!landmark.dir) return;
    meshRef.current.getWorldPosition(toCamera).subVectors(camera.position, toCamera).normalize();
    const [x, y, z] = landmark.dir;
    const visible =
      isActive || toCamera.x * x + toCamera.y * y + toCamera.z * z > BACK_FACING_LIMIT;
    meshRef.current.visible = visible;
    if (buttonRef.current) buttonRef.current.style.visibility = visible ? 'visible' : 'hidden';
  });

  return (
    <group position={landmark.position}>
      <mesh
        ref={meshRef}
        geometry={isActive ? PIN_ACTIVE_GEOMETRY : PIN_GEOMETRY}
        material={isActive ? PIN_ACTIVE_MATERIAL : PIN_MATERIAL}
        onClick={(e) => {
          if (!e.object.visible) return;
          e.stopPropagation();
          e.nativeEvent.landmarkHandled = true;
          onSelectLandmark(landmark);
        }}
      />

      <Html center zIndexRange={[10, 0]}>
        <button
          ref={buttonRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLandmark(landmark);
          }}
          title={getAnatomyName(landmark, anatomyLanguage)}
          className={`flex h-5 min-w-5 items-center justify-center rounded-full border px-1 text-[10px] font-semibold shadow-lg transition ${
            isActive
              ? 'scale-115 border-amber-200 bg-amber-400 text-zinc-950 ring-2 ring-amber-400/40'
              : 'border-white/30 bg-zinc-950/90 text-zinc-100 hover:scale-110 hover:border-white hover:bg-white hover:text-zinc-950'
          }`}
        >
          {landmark.index}
        </button>
      </Html>
    </group>
  );
}

export function LandmarkPins({
  landmarks,
  activeLandmarkId,
  anatomyLanguage = 'pt',
  onSelectLandmark,
  partId,
}) {
  const groupRef = useExplodeFollow(partId);

  if (!landmarks || landmarks.length === 0) return null;

  return (
    <group ref={groupRef} name="bone_landmark_pins">
      {landmarks.map((lm) => (
        <LandmarkPin
          key={lm.id}
          landmark={lm}
          isActive={activeLandmarkId === lm.id}
          anatomyLanguage={anatomyLanguage}
          onSelectLandmark={onSelectLandmark}
        />
      ))}
    </group>
  );
}
