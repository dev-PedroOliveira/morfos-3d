import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { DEPTH_RANGE, isPinHidden } from '../../utils/pinVisibility';

const MAP_WIDTH = 320;
const CHECK_INTERVAL_MS = 120;

function createDepthMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexShader: `
      varying float vDistance;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vDistance = -viewPosition.z;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      varying float vDistance;
      void main() {
        float value = clamp(vDistance / ${DEPTH_RANGE.toFixed(1)}, 0.0, 0.9999);
        vec3 packed = fract(value * vec3(1.0, 255.0, 65025.0));
        packed.xy -= packed.yz / 255.0;
        gl_FragColor = vec4(packed, 1.0);
      }
    `,
  });
}

/**
 * Esconde os pins que ficaram atrás da peça. Desenha a peça opaca em um mapa de profundidade
 * pequeno e compara todos os pins de uma vez, só quando a câmera muda.
 * Devolve `registerPin(id, position)`, que cria a ref do elemento de cada pin.
 */
export function usePinOcclusion({ root, enabled, isTransparentMesh, activeId }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const pinsRef = useRef(new Map());
  const probeRef = useRef(null);
  const activeIdRef = useRef(activeId);

  const applyPin = useCallback((id, pin) => {
    const dimmed = pin.hidden && activeIdRef.current === id;
    // O pin selecionado continua à vista, apagado, para não sumir de quem o escolheu.
    pin.element.style.opacity = pin.hidden ? (dimmed ? '0.4' : '0') : '1';
    pin.element.style.visibility = pin.hidden && !dimmed ? 'hidden' : 'visible';
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(1, 1, 1);
    const material = createDepthMaterial();
    const copy = root.clone(true);
    copy.traverse((obj) => {
      if (!obj.isMesh) return;
      if (isTransparentMesh(obj)) obj.visible = false;
      obj.material = material;
    });
    scene.add(copy);
    scene.updateMatrixWorld(true);

    const height = Math.max(1, Math.round((MAP_WIDTH * size.height) / Math.max(1, size.width)));
    const target = new THREE.WebGLRenderTarget(MAP_WIDTH, height);
    const pixels = new Uint8Array(MAP_WIDTH * height * 4);
    const point = new THREE.Vector3();
    const lastView = new THREE.Matrix4().set(...new Array(16).fill(0));
    let timer = null;
    let lastCheck = -Infinity;
    let busy = false;
    let disposed = false;

    const check = async () => {
      timer = null;
      if (disposed || busy) return;
      busy = true;
      lastCheck = performance.now();
      camera.updateMatrixWorld();
      lastView.copy(camera.matrixWorldInverse);
      const view = camera.matrixWorldInverse.clone();
      const projection = camera.projectionMatrix.clone();
      const previousTarget = gl.getRenderTarget();
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(previousTarget);
      try {
        await gl.readRenderTargetPixelsAsync(target, 0, 0, MAP_WIDTH, height, pixels);
      } catch {
        // Contexto perdido: mantém os pins como estavam.
        busy = false;
        return;
      }
      busy = false;
      if (disposed) return;
      for (const [id, pin] of pinsRef.current) {
        point.fromArray(pin.position).applyMatrix4(view);
        const distance = -point.z;
        point.applyMatrix4(projection);
        const hidden = isPinHidden(
          pixels,
          MAP_WIDTH,
          height,
          { x: point.x, y: point.y, distance },
          pin.hidden,
        );
        if (hidden !== pin.hidden) {
          pin.hidden = hidden;
          applyPin(id, pin);
        }
      }
      // A câmera andou durante a leitura: confere de novo com a posição final.
      if (!camera.matrixWorldInverse.equals(lastView)) schedule();
    };

    const schedule = () => {
      if (timer !== null || busy || disposed) return;
      timer = setTimeout(check, Math.max(0, lastCheck + CHECK_INTERVAL_MS - performance.now()));
    };

    probeRef.current = { schedule, lastView };
    schedule();
    const pins = pinsRef.current;
    return () => {
      disposed = true;
      if (timer !== null) clearTimeout(timer);
      probeRef.current = null;
      target.dispose();
      material.dispose();
      for (const [id, pin] of pins) {
        pin.hidden = false;
        applyPin(id, pin);
      }
    };
  }, [applyPin, camera, enabled, gl, isTransparentMesh, root, size.height, size.width]);

  useEffect(() => {
    activeIdRef.current = activeId;
    for (const [id, pin] of pinsRef.current) applyPin(id, pin);
  }, [activeId, applyPin]);

  useFrame(() => {
    const probe = probeRef.current;
    if (probe && !camera.matrixWorldInverse.equals(probe.lastView)) probe.schedule();
  });

  return useCallback(
    (id, position) => (element) => {
      if (!element) return undefined;
      const pin = { element, position, hidden: false };
      pinsRef.current.set(id, pin);
      probeRef.current?.schedule();
      return () => {
        if (pinsRef.current.get(id) === pin) pinsRef.current.delete(id);
      };
    },
    [],
  );
}
