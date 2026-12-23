/** O three usa WebGL 2. Testa num canvas à parte e devolve o contexto em seguida. */
export function isWebglAvailable(createCanvas = () => document.createElement('canvas')) {
  try {
    const gl = createCanvas().getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
