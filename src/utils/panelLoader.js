/** Falha ao baixar o arquivo de um painel, diferente de um erro dentro dele. */
export class PanelLoadError extends Error {
  constructor(cause) {
    super('Falha ao baixar um painel do app', { cause });
    this.name = 'PanelLoadError';
  }
}

/**
 * `React.lazy` guarda para sempre uma importação que falhou. Aqui cada `renew` cria
 * outro componente, para que "Tentar de novo" baixe o arquivo outra vez.
 */
export function createRenewablePanel(importer, exportName, makeLazy) {
  const create = () =>
    makeLazy(async () => {
      let module;
      try {
        module = await importer();
      } catch (error) {
        throw new PanelLoadError(error);
      }
      return { default: module[exportName] };
    });
  let current = create();
  return {
    get: () => current,
    renew: () => {
      current = create();
    },
  };
}
