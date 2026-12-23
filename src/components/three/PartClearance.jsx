import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getAnatomyLayers } from './anatomyLayers';
import { findPartBlockers } from './idBuffer';

const SETTLE_MS = 160;
// O fim amortecido do voo da câmera já conta como parada
const STILL_DELTA = 2e-3;

/**
 * Com uma peça escolhida na busca, informa quais outras a encobrem do ângulo atual, para que
 * fiquem quase transparentes. Só mede quando a câmera para, nunca durante o movimento.
 */
export function PartClearance({ partId, sceneKey, onChange }) {
  const timerRef = useRef(null);
  const lastViewRef = useRef(null);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    lastViewRef.current = null;
    invalidate();
  }, [invalidate, partId, sceneKey]);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      onChange([]);
    },
    [onChange],
  );

  useFrame(({ camera }) => {
    // Uma camada que termina de baixar também muda o que está na frente
    let activeLayers = 0;
    for (const layer of getAnatomyLayers().values()) if (layer.isActive()) activeLayers += 1;
    const view = [...camera.position.toArray(), ...camera.quaternion.toArray(), activeLayers];
    const last = lastViewRef.current;
    if (last && view.every((value, i) => Math.abs(value - last[i]) < STILL_DELTA)) return;
    lastViewRef.current = view;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const blockers = findPartBlockers(gl, { partId, camera });
      if (blockers) onChange(blockers);
    }, SETTLE_MS);
  });

  return null;
}
