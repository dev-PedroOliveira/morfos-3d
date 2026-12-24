import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/reducedMotion';
import { getInsetView, normalizeInsets } from '../../utils/viewportInsets';

const DAMP_LAMBDA = 9;
const SIDES = ['top', 'right', 'bottom', 'left'];

/** Mantém o centro da câmera na área do palco que os painéis deixam livre. */
export function ViewportInsets({ insets }) {
  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);
  const { top, right, bottom, left } = normalizeInsets(insets);
  const currentRef = useRef(null);
  const goalRef = useRef(null);
  const movingRef = useRef(false);

  useEffect(() => {
    goalRef.current = { top, right, bottom, left };
    // Na abertura já nasce no lugar; depois desliza
    if (!currentRef.current || prefersReducedMotion()) currentRef.current = { ...goalRef.current };
    movingRef.current = true;
    invalidate();
  }, [bottom, camera, height, invalidate, left, right, top, width]);

  useFrame((_, delta) => {
    if (!movingRef.current) return;
    const current = currentRef.current;
    const goal = goalRef.current;
    let settled = true;
    for (const side of SIDES) {
      const next = THREE.MathUtils.damp(current[side], goal[side], DAMP_LAMBDA, Math.min(delta, 0.05));
      if (Math.abs(next - goal[side]) > 0.5) {
        current[side] = next;
        settled = false;
      } else {
        current[side] = goal[side];
      }
    }
    const view = getInsetView({ width, height, insets: current });
    if (view) {
      camera.setViewOffset(view.fullWidth, view.fullHeight, view.x, view.y, view.width, view.height);
    } else if (camera.view) {
      camera.clearViewOffset();
    }
    movingRef.current = !settled;
    if (!settled) invalidate();
  }, -3);

  return null;
}
