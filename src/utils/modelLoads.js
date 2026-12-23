const IDLE = Object.freeze({ status: 'idle', loaded: 0, total: 0, attempt: 0 });

/**
 * Acompanha o carregamento de cada modelo (.glb) e permite tentar de novo os que falharam.
 * `resetFailed(url)` deve apagar o que ficou guardado da tentativa anterior.
 */
export function createModelLoads({ resetFailed = () => {} } = {}) {
  const loads = new Map();
  const listeners = new Set();
  const tracked = new WeakSet();

  const get = (url) => loads.get(url) ?? IDLE;
  const notify = () => listeners.forEach((listener) => listener());
  const update = (url, changes) => {
    loads.set(url, { ...get(url), ...changes });
    notify();
  };

  const reportProgress = (url, event) => {
    // Sem tamanho confiável (resposta comprimida, por exemplo), não há porcentagem a mostrar
    const total = event.lengthComputable && event.loaded <= event.total ? event.total : 0;
    const prev = get(url);
    const percent = total ? Math.floor((event.loaded / total) * 100) : -1;
    const prevPercent = prev.total ? Math.floor((prev.loaded / prev.total) * 100) : -1;
    if (percent !== prevPercent) update(url, { loaded: event.loaded, total });
  };

  return {
    get,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Passa a observar tudo o que este loader carregar. Pode ser chamado mais de uma vez. */
    track(loader) {
      if (tracked.has(loader)) return;
      tracked.add(loader);
      const load = loader.load.bind(loader);
      loader.load = (url, onLoad, onProgress, onError) => {
        loads.set(url, { ...get(url), status: 'loading', loaded: 0, total: 0 });
        // O carregamento começa durante um render do React, quando ninguém pode ser avisado
        queueMicrotask(notify);
        return load(
          url,
          (result) => {
            update(url, { status: 'ready' });
            onLoad?.(result);
          },
          (event) => {
            reportProgress(url, event);
            onProgress?.(event);
          },
          (error) => {
            update(url, { status: 'error' });
            onError?.(error);
          },
        );
      };
    },

    fail(url) {
      if (get(url).status !== 'error') update(url, { status: 'error' });
    },

    /** Marca como falho tudo o que ainda estava carregando. */
    failPending() {
      for (const [url, { status }] of loads) {
        if (status === 'loading') update(url, { status: 'error' });
      }
    },

    /** Recarrega só este modelo; não faz nada se ele não falhou. */
    retry(url) {
      const { status, attempt } = get(url);
      if (status !== 'error') return;
      resetFailed(url);
      update(url, { status: 'loading', loaded: 0, total: 0, attempt: attempt + 1 });
    },
  };
}

/** Progresso conjunto de 0 a 1, ou null enquanto o tamanho de algum modelo for desconhecido. */
export function getJointProgress(loads) {
  if (!loads.length || loads.some(({ total }) => !total)) return null;
  const sum = (key) => loads.reduce((acc, load) => acc + load[key], 0);
  return sum('loaded') / sum('total');
}
