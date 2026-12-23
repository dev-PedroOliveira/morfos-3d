import { useGLTF } from '@react-three/drei';
import { useSyncExternalStore } from 'react';
import { createModelLoads } from '../../utils/modelLoads';
import { createGltfCacheManager } from '../../utils/webglLifecycle';

export const sharedGltfCache = createGltfCacheManager({
  clearCache: (url) => useGLTF.clear(url),
});

export const modelLoads = createModelLoads({
  resetFailed: (url) => useGLTF.clear(url),
});

/** Para o 4º argumento de `useGLTF`: liga o acompanhamento de progresso e falha. */
export function trackModelLoads(loader) {
  modelLoads.track(loader);
  // O drei só entrega o decodificador ao loader depois desta chamada
  queueMicrotask(() => {
    const draco = loader.dracoLoader;
    if (!draco) return;
    draco.preload();
    // Sem o decodificador, o GLTFLoader espera para sempre: a falha precisa ser avisada por aqui
    draco.decoderPending.catch(() => {
      draco.decoderPending = null;
      modelLoads.failPending();
    });
  });
}

export function useModelLoad(url) {
  return useSyncExternalStore(modelLoads.subscribe, () => modelLoads.get(url));
}
