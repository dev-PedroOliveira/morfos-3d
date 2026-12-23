/**
 * Diz se um modelo 3D foi publicado, a partir da resposta à checagem inicial (`null` se a rede
 * falhou). Na dúvida responde que sim: a camada pode ser ligada e, se o download também falhar,
 * o palco avisa e oferece "Tentar de novo".
 */
export function isModelPublished(response) {
  if (!response) return true;
  if (response.status === 404 || response.status === 410) return false;
  // Servidor de página única responde a página inicial no lugar do arquivo que não existe
  return !(response.ok && (response.headers.get('content-type') ?? '').includes('text/html'));
}
