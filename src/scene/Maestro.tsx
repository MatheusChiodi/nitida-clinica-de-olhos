import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { cameraInicial, fovPara, LINHAS } from '../lib/quadro';
import { progress } from '../lib/scroll';
import { estado, limitar, MESA_Y, mistura, trecho } from './estado';
import { parede } from './optica';
import { LUGAR } from './Oculos';

type Pose = { pos: THREE.Vector3; olhar: THREE.Vector3; fov: number };
const pose = (): Pose => ({ pos: new THREE.Vector3(), olhar: new THREE.Vector3(), fov: 28 });
const misturar = (a: Pose, b: Pose, t: number) => {
  a.pos.lerp(b.pos, t);
  a.olhar.lerp(b.olhar, t);
  a.fov = mistura(a.fov, b.fov, t);
};

/** Lê a rolagem, suaviza e decide câmera, foco e desfoque de cada quadro. */
export const Maestro = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  const ritmo = useMemo(() => ({ quadros: 0, soma: 0, continuo: false, reduzido: false }), []);
  const [atual, outra] = useMemo(() => [pose(), pose()], []);

  useEffect(() => {
    const acordar = () => invalidate();
    estado.acordar = acordar;
    const mover = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      estado.ponteiro.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
      acordar();
    };
    window.addEventListener('scroll', acordar, { passive: true });
    window.addEventListener('pointermove', mover, { passive: true });
    return () => {
      window.removeEventListener('scroll', acordar);
      window.removeEventListener('pointermove', mover);
    };
  }, [invalidate]);

  useEffect(() => {
    const a = size.width / size.height;
    estado.aspecto = a;
    estado.retrato = a < 1;
    const c = cameraInicial(a);
    const texto = document.querySelector<HTMLElement>('.otica-textos');
    if (texto) estado.livreOtica = Math.min(0.36, (texto.offsetHeight - 72) / 2 / size.height);
    if (a >= 1) estado.abertura.set(c.x + 0.98 * a, 2.15, 12);
    else estado.abertura.set(0, c.y + c.alturaVisivel * 0.4 * 0.21, 12);
    invalidate();
  }, [size, invalidate]);

  useFrame((_, dt) => {
    const passo = Math.min(dt, 0.05);
    let mexendo = false;
    const seguir = (de: number, para: number, vel: number) => {
      if (estado.direto) {
        if (de !== para) mexendo = true;
        return para;
      }
      const n = THREE.MathUtils.damp(de, para, vel, passo);
      if (Math.abs(n - para) < 1e-4) return para;
      mexendo = true;
      return n;
    };
    const p = estado.p;
    for (const k of ['abertura', 'exame', 'otica', 'agenda'] as const) p[k] = seguir(p[k], progress[k] ?? 0, 9);
    estado.ponteiroSuave.x = seguir(estado.ponteiroSuave.x, estado.ponteiro.x, 4);
    estado.ponteiroSuave.y = seguir(estado.ponteiroSuave.y, estado.ponteiro.y, 4);
    estado.escolhaSuave = seguir(estado.escolhaSuave, estado.escolha, 7);
    if (estado.entrada < 1) {
      estado.entrada = Math.min(1, estado.entrada + (estado.direto ? 1 : passo / 1.9));
      mexendo = true;
    }

    const { aspecto, retrato, abertura } = estado;
    const base = fovPara(aspecto);
    const px = estado.ponteiroSuave;
    const inicio = cameraInicial(aspecto);

    // 1. Diante do quadro, com a sala fora de foco.
    atual.pos.set(inicio.x, inicio.y, inicio.z);
    atual.olhar.set(inicio.x, inicio.y, 0);
    atual.fov = base;

    // 2. Atravessa a lente certa e lê até a última linha.
    const e = p.exame;
    if (e > 0) {
      const alinha = trecho(e, 0.74, 0.86);
      const cruza = trecho(e, 0.76, 0.93);
      const le = trecho(e, 0.86, 1);
      const fim = LINHAS[retrato ? 3 : 6];
      const x = mistura(mistura(inicio.x, abertura.x, alinha), 0, le);
      const y = mistura(mistura(inicio.y, abertura.y, alinha), fim.y + (retrato ? 1.4 : 1.15), le);
      // Em tela de pé, dá um passo atrás no fim para as linhas caberem inteiras.
      const recua = retrato ? trecho(e, 0.93, 1) * 9 : 0;
      atual.pos.set(x, y, recua + mistura(20, retrato ? 9.4 : Math.min(11.2, 10.6 * Math.max(1, 1.55 / aspecto)), cruza));
      atual.olhar.set(x, y, 0);
    }

    // 3. Desce para a mesa atrás dos óculos.
    if (p.otica > 0) {
      const q = p.otica;
      const lado = retrato ? 0 : 0.33 * Math.min(aspecto, 1.9);
      const baixo = retrato ? -estado.livreOtica * 7 * Math.tan((base * Math.PI) / 360) : 0;
      const k = trecho(q, 0.2, 0.68);
      const orbita = trecho(q, 0.62, 1);
      atual.pos.set(
        mistura(1.5, mistura(-0.35, 0.35, orbita), k) - lado * 0.8,
        MESA_Y + mistura(3.5, mistura(1.05, 0.72, orbita), k),
        LUGAR.z + mistura(4.6, mistura(3.8, 3.5, orbita), k)
      );
      atual.olhar.set(LUGAR.x - lado, MESA_Y + mistura(2.4, 0.17, k) + baixo, LUGAR.z - 0.1);
      atual.fov = retrato ? fovPara(aspecto) * 0.98 : mistura(30, 25, orbita);
    }

    // 4. Abaixa até ver o quadro pela lente dos óculos.
    if (p.agenda > 0) {
      const l = estado.lenteOculos;
      const lado = retrato ? 0 : 0.15 * Math.min(aspecto, 1.9);
      const baixo = retrato ? -0.27 : 0.015;
      outra.pos.set(l.x - lado + 0.06, l.y + 0.03, l.z + 1.42);
      outra.olhar.set(l.x - lado, l.y + baixo, l.z);
      if (retrato) outra.pos.y += 0.02;
      outra.fov = retrato ? fovPara(aspecto) * 0.92 : 27;
      misturar(atual, outra, trecho(p.agenda, 0, 0.85));
    }

    const amplitude = p.agenda > 0.3 ? 0.03 : p.otica > 0 ? 0.12 : 0.28 * (1 - limitar(p.exame * 8 - 5.6));
    camera.position.copy(atual.pos);
    camera.position.x += px.x * amplitude;
    camera.position.y += px.y * amplitude * 0.5;
    camera.lookAt(atual.olhar);
    if (camera.fov !== atual.fov || camera.aspect !== aspecto) {
      camera.fov = atual.fov;
      camera.updateProjectionMatrix();
    }

    // Foco: a sala começa borrada e só fica nítida depois da lente certa.
    const naMesa = p.otica > 0 || p.agenda > 0;
    parede.uDesfoque.value = naMesa
      ? 0.6
      : mistura(mistura(0.46, 0.34, trecho(e, 0.1, 0.6)), 0, trecho(e, 0.72, 0.88));
    if (naMesa) estado.foco.copy(p.agenda > 0.5 ? estado.lenteOculos : LUGAR).setY(naMesa && p.otica < 0.6 && p.agenda === 0 ? estado.lenteOculos.y : LUGAR.y);
    else estado.foco.set(camera.position.x, camera.position.y, mistura(12, 0, trecho(e, 0.76, 0.88)));
    estado.bokeh = naMesa ? 3 : 1.6;

    // Máquina sem fôlego: baixa a resolução uma vez, em vez de engasgar na rolagem.
    if (ritmo.continuo && !ritmo.reduzido && !estado.direto && dt < 0.25) {
      ritmo.soma += dt;
      if (++ritmo.quadros === 45) {
        if (ritmo.soma / 45 > 0.024) {
          ritmo.reduzido = true;
          setDpr(1);
        }
        ritmo.quadros = ritmo.soma = 0;
      }
    }
    ritmo.continuo = mexendo;
    if (mexendo) invalidate();
  }, -1);

  return null;
};
