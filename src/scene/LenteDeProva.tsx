import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cameraInicial } from '../lib/quadro';
import { estado, limitar, mistura, PLANO_LENTE, trecho } from './estado';
import { anel, curva, juntar, lente, tornear, varrer } from './geometria';
import { acoPolido, anodizado, gravacao } from './materiais';
import { aplicarOptica, novaOptica } from './optica';

export const RAIO_LENTE = 0.98;

/** Vidro usado na lente de prova e nas aberturas do foróptero. */
export const vidro = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#000000',
    roughness: 0.03,
    ior: 1.6,
    iridescence: 0.55,
    iridescenceIOR: 1.38,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 260,
    envMapIntensity: 0.9,
  });

export const geometriaLente = () => lente(RAIO_LENTE, 0.085, 0.07);

/**
 * A lente que abre a página: aro de aço com cabo, na mão do examinador.
 * Segue o ponteiro sobre o quadro e, com a rolagem, encaixa no foróptero.
 */
export const LenteDeProva = () => {
  const grupo = useRef<THREE.Group>(null);
  const cabo = useRef<THREE.Group>(null);
  const alvo = useMemo(() => new THREE.Vector3(), []);

  const pecas = useMemo(() => {
    const optica = novaOptica(RAIO_LENTE, 0.055, 0);
    return {
      optica,
      vidro: aplicarOptica(vidro(), optica),
      lente: geometriaLente(),
      aro: juntar([
        anel(RAIO_LENTE - 0.012, RAIO_LENTE + 0.085, -0.075, 0.095, 0.018, 128),
        anel(RAIO_LENTE + 0.08, RAIO_LENTE + 0.115, -0.045, 0.05, 0.012, 128),
      ]),
      trava: anel(RAIO_LENTE - 0.045, RAIO_LENTE + 0.004, 0.03, 0.07, 0.01, 128),
      haste: juntar([
        varrer(curva([0, 0, 0], [0.4, 0, 0], [1.1, 0, 0]), () => [0.045, 0.045], 24, 20),
        tornear([[0.001, -0.09], [0.07, -0.085], [0.085, -0.07], [0.085, 0.07], [0.07, 0.085], [0.001, 0.09]], 40),
      ]),
      punho: varrer(curva([1.0, 0, 0], [2.4, 0, 0], [6.5, 0, 0]), (t) => {
        const k = 0.105 + 0.03 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
        return [k, k];
      }, 90, 36),
      virola: juntar([0, 1, 2].map((i) => {
        const g = anel(0.04, 0.125 - i * 0.012, -0.03, 0.03, 0.01, 40);
        g.rotateY(Math.PI / 2);
        g.translate(1.02 - i * 0.075, 0, 0);
        return g;
      })),
      aco: acoPolido(),
      preto: anodizado(),
      grau: gravacao('+1,50', '#26333b', 110),
    };
  }, []);

  useFrame(() => {
    const g = grupo.current;
    if (!g || !cabo.current) return;
    const { abertura, exame } = estado.p;
    const cam = cameraInicial(estado.aspecto);
    const px = estado.ponteiroSuave;
    const desce = trecho(abertura, 0, 0.55);
    const e = 1 - (1 - limitar(estado.entrada)) ** 3;

    // Ponto da parede que a lente mostra; dele sai a posição no plano da lente.
    const wx = mistura(11, -1.7, e) + (px.x * 4.4) * e + desce * 1.6;
    const wy = mistura(-3.5, 3.55, e) + (px.y * 3.0) * e - desce * 3.4;
    const k = (cam.z - PLANO_LENTE) / cam.z;
    alvo.set(cam.x + (wx - cam.x) * k, cam.y + (wy - cam.y) * k, PLANO_LENTE + 0.7);

    // O aro nunca passa por cima do menu.
    const altura = (cam.alturaVisivel * (cam.z - alvo.z)) / cam.z;
    alvo.y = Math.min(alvo.y, cam.y + altura * (0.5 - 72 / window.innerHeight) - RAIO_LENTE - 0.14);

    const encaixe = trecho(abertura, 0.5, 0.98);
    alvo.x = mistura(alvo.x, estado.abertura.x, encaixe);
    alvo.y = mistura(alvo.y, estado.abertura.y, encaixe);
    alvo.z = mistura(alvo.z, PLANO_LENTE + 0.12, encaixe);
    g.visible = exame < 0.3;
    if (!g.visible) return;

    // Depois do encaixe a lente gira junto com o disco (ver Foroptero).
    if (exame > 0) {
      const f = estado.retrato ? 1.05 : -0.87;
      const giro = -estadoRoda.indice * PASSO;
      const cx = estado.abertura.x + Math.cos(f) * RAIO_RODA;
      const cy = estado.abertura.y + Math.sin(f) * RAIO_RODA;
      alvo.x = cx + Math.cos(f + Math.PI + giro) * RAIO_RODA;
      alvo.y = cy + Math.sin(f + Math.PI + giro) * RAIO_RODA;
    }
    g.position.copy(alvo);
    g.rotation.set(-px.y * 0.05 * (1 - encaixe), px.x * 0.07 * (1 - encaixe) + (1 - e) * 0.5, 0);
    cabo.current.rotation.z = estado.retrato ? -0.95 : -0.62;
    const solta = trecho(abertura, 0.8, 1);
    cabo.current.position.set(solta * 5, -solta * 5, 0);
    cabo.current.visible = solta < 1;

    pecas.optica.uCentro.value.copy(alvo);
    pecas.optica.uPotencia.value = 0.055;
    pecas.optica.uTurvo.value = 0.16 * encaixe;
  });

  return (
    <group ref={grupo}>
      <mesh geometry={pecas.lente} material={pecas.vidro} />
      <mesh geometry={pecas.aro} material={pecas.aco} castShadow />
      <mesh geometry={pecas.trava} material={pecas.preto} />
      <group ref={cabo}>
        <group position={[RAIO_LENTE + 0.1, 0, 0]}>
          <mesh geometry={pecas.haste} material={pecas.aco} castShadow />
          <mesh geometry={pecas.virola} material={pecas.aco} castShadow />
          <mesh geometry={pecas.punho} material={pecas.preto} castShadow />
          <mesh material={pecas.grau} position={[1.75, 0, 0.136]}>
            <planeGeometry args={[0.44, 0.165]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const RAIO_RODA = 3;
export const ABERTURAS = 7;
export const PASSO = (Math.PI * 2) / ABERTURAS;
/** Posição do disco do foróptero, em aberturas (1,5 = entre a segunda e a terceira). */
export const estadoRoda = { indice: 0 };
