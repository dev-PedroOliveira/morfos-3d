import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';

export const explodeWrapperName = (partId) => `explode:${partId}`;

// Prioridades negativas rodam antes dos useFrame padrão (inclusive o do <Html>)
// sem assumir o render: primeiro o osso anda, depois quem o segue.
export const EXPLODE_FRAME_PRIORITY = -2;
const FOLLOW_FRAME_PRIORITY = -1;

/** Mantém um grupo deslocado junto com o osso enquanto ele está separado. */
export function useExplodeFollow(partId) {
  const ref = useRef(null);
  const wrapperRef = useRef(null);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const targetName = partId ? explodeWrapperName(partId) : null;

  // Limpa cache O(1) e pede novo quadro quando o osso seguido muda.
  useEffect(() => {
    wrapperRef.current = null;
    invalidate();
  }, [invalidate, partId]);

  useFrame(() => {
    if (!ref.current) return;
    let wrapper = wrapperRef.current;
    if (targetName) {
      if (!wrapper || !wrapper.parent || wrapper.name !== targetName) {
        wrapper = scene.getObjectByName(targetName) ?? null;
        wrapperRef.current = wrapper;
      }
    } else {
      wrapper = null;
      wrapperRef.current = null;
    }

    if (wrapper) {
      ref.current.position.copy(wrapper.position);
    } else {
      ref.current.position.set(0, 0, 0);
    }
  }, FOLLOW_FRAME_PRIORITY);

  return ref;
}
