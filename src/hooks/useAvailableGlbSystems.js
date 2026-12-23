import { useEffect, useState } from 'react';
import { isModelPublished } from '../utils/modelAvailability';

export const SYSTEM_GLB_PATHS = {
  skeletal: '/models/skeleton.glb',
  muscular: '/models/muscles.glb',
  vascular: '/models/vessels.glb',
  nervous: '/models/nervous.glb',
  organs: '/models/organs.glb',
};

/**
 * Detecta automaticamente quais arquivos .glb existem em public/models/.
 * Só a resposta do servidor de que o arquivo não existe conta como falta.
 * Verifica o content-type para não confundir o fallback HTML do Vite com um arquivo 3D.
 */
export function useAvailableGlbSystems() {
  const [available, setAvailable] = useState({
    skeletal: false,
    muscular: false,
    vascular: false,
    nervous: false,
    organs: false,
  });

  useEffect(() => {
    let active = true;
    const entries = Object.entries(SYSTEM_GLB_PATHS);

    Promise.all(
      entries.map(async ([system, url]) => {
        const res = await fetch(url, { method: 'HEAD' }).catch(() => null);
        return [system, isModelPublished(res)];
      }),
    ).then((results) => {
      if (!active) return;
      setAvailable(Object.fromEntries(results));
    });

    return () => {
      active = false;
    };
  }, []);

  return available;
}
