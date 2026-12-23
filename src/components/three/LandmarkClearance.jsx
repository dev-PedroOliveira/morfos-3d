import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { findBlockingParts } from './idBuffer';
import { useExplodeFollow } from './useExplodeFollow';

const SETTLE_MS = 160;
const worldPoint = new THREE.Vector3();

/**
 * Com um acidente em foco, informa quais peças o encobrem do ângulo atual, para que fiquem
 * quase transparentes. Só mede quando a câmera para, nunca durante o movimento.
 */
export function LandmarkClearance({ landmark, partId, sceneKey, onChange }) {
  const groupRef = useExplodeFollow(partId);
  const pointRef = useRef(null);
  const timerRef = useRef(null);
  const lastViewRef = useRef(null);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  // Camada ligada, opacidade ou peça oculta mudam o que está na frente
  useEffect(() => {
    lastViewRef.current = null;
    invalidate();
  }, [invalidate, landmark.id, partId, sceneKey]);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      onChange([]);
    },
    [onChange],
  );

  useFrame(({ camera }) => {
    const { x, y, z } = camera.position;
    pointRef.current.getWorldPosition(worldPoint);
    const view = [x, y, z, worldPoint.x, worldPoint.y, worldPoint.z];
    const last = lastViewRef.current;
    if (last && view.every((value, i) => Math.abs(value - last[i]) < 1e-4)) return;
    lastViewRef.current = view;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChange(
        findBlockingParts(gl, { point: view.slice(3), partId, position: view.slice(0, 3) }),
      );
    }, SETTLE_MS);
  });

  return (
    <group ref={groupRef}>
      <group ref={pointRef} position={landmark.position} />
    </group>
  );
}
