import { resolveDynamicAnatomyEntry } from './zAnatomyCatalog.js';

const GLB_HEADER_BYTES = 20;
const HELPER_NAME = /\.[jtg]$/;

async function fetchRange(url, start, end, signal) {
  const res = await fetch(url, { headers: { Range: `bytes=${start}-${end - 1}` }, signal });
  if (!res.ok) throw new Error(`Falha ao ler ${url}: ${res.status}`);
  const buffer = await res.arrayBuffer();
  // Servidores sem suporte a Range respondem 200 com o arquivo inteiro
  return res.status === 206 ? buffer : buffer.slice(start, end);
}

/** Lê apenas o bloco JSON de um GLB, sem baixar a geometria. */
export async function fetchGlbJson(url, signal) {
  const header = await fetchRange(url, 0, GLB_HEADER_BYTES, signal);
  const jsonLength = new DataView(header).getUint32(12, true);
  const chunk = await fetchRange(url, GLB_HEADER_BYTES, GLB_HEADER_BYTES + jsonLength, signal);
  return JSON.parse(new TextDecoder().decode(chunk));
}

/**
 * Monta o catálogo de um sistema a partir dos nomes dos nós.
 * Os ids seguem a mesma regra usada ao carregar o modelo (GlbLayerLoader).
 * As entradas não têm posição: a câmera só foca depois que o modelo carrega.
 */
export function buildStructureIndex(gltf, system) {
  const nodes = gltf.nodes ?? [];
  const parents = new Map();
  nodes.forEach((node, index) => {
    node.children?.forEach((child) => parents.set(child, index));
  });

  const entries = new Map();
  nodes.forEach((node, index) => {
    if (node.mesh === undefined || HELPER_NAME.test(node.name ?? '')) return;
    let current = index;
    while (current !== undefined) {
      const { name } = nodes[current];
      if (name && !HELPER_NAME.test(name)) {
        if (!entries.has(name)) {
          const entry = resolveDynamicAnatomyEntry(name, system);
          delete entry.focusTarget;
          entries.set(name, entry);
        }
        return;
      }
      current = parents.get(current);
    }
  });
  return Array.from(entries.values());
}
