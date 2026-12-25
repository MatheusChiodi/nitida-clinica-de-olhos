import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { quality } from '../lib/device';
import { estado, MESA_Y, mistura, trecho } from './estado';
import { curva, juntar, lente, tornear, varrer } from './geometria';
import { acoPolido, manchas } from './materiais';
import { aplicarOptica, novaOptica } from './optica';

const RAIO = 0.235;
const MEIO = 0.335;
const DOBRADICA = { x: 0.615, y: 0.085, z: -0.045 };
/** Altura do centro das lentes com os óculos apoiados. */
export const APOIO = RAIO + 0.021;
export const LUGAR = new THREE.Vector3(0, MESA_Y + APOIO, 10.4);

const aro = () => {
  // Perfil do aro: arame achatado com canaleta por dentro, onde a lente encaixa.
  const p: [number, number][] = [];
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const canaleta = 0.005 * Math.max(0, -Math.cos(a)) ** 8;
    p.push([RAIO + 0.009 + Math.cos(a) * 0.0115 + canaleta, Math.sin(a) * 0.0165]);
  }
  return tornear(p, 128);
};

const haste = (lado: 1 | -1) => {
  const d = DOBRADICA;
  const queda = -(d.y + APOIO) + 0.024;
  // Curva no referencial da dobradiça, com a ponta descendo atrás da orelha.
  const c = curva(
    [0, 0, 0], [0.012 * lado, 0, -0.3], [0.02 * lado, -0.004, -0.7], [0.012 * lado, -0.012, -0.98],
    [0, -0.05, -1.1], [-0.018 * lado, -0.16, -1.22], [-0.05 * lado, queda, -1.36]
  );
  const metal = varrer(c, () => [0.0085, 0.013], 120, 14);
  const pontos = Array.from({ length: 40 }, (_, i) => c.getPointAt(0.56 + (0.44 * i) / 39));
  const ponteira = varrer(new THREE.CatmullRomCurve3(pontos), (t) => {
    const k = 0.0135 + 0.0095 * THREE.MathUtils.smoothstep(t, 0.02, 0.75);
    return [k * 0.82, k * 1.12];
  }, 90, 22);
  return { metal, ponteira };
};

const cilindro = (raio: number, alto: number, y: number) => {
  const c = 0.0025;
  const g = tornear([[0.0001, -alto / 2], [raio - c, -alto / 2], [raio, -alto / 2 + c], [raio, alto / 2 - c], [raio - c, alto / 2], [0.0001, alto / 2]], 28);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
};

export const Oculos = () => {
  const grupo = useRef<THREE.Group>(null);
  const esquerda = useRef<THREE.Group>(null);
  const direita = useRef<THREE.Group>(null);
  const lenteFinal = useRef<THREE.Mesh>(null);

  const pecas = useMemo(() => {
    const vidro = (mistura: number, reflexo: number) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: '#f4fafb', roughness: 0.015, transmission: 1, thickness: 0.05, ior: 1.6, dispersion: 0.4,
        iridescence: 0.35, iridescenceIOR: 1.38, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 240, envMapIntensity: reflexo,
      });
      const o = novaOptica(RAIO, -0.95, 0, mistura, 0.018);
      return { m: aplicarOptica(m, o), o };
    };
    const plaqueta = new THREE.SphereGeometry(1, 28, 20);
    plaqueta.scale(0.016, 0.042, 0.0085);
    const conector = (l: 1 | -1) =>
      juntar([
        varrer(curva([l * (MEIO + RAIO * 0.93), 0.082, 0], [l * 0.585, 0.09, 0.004], [l * 0.607, 0.088, -0.012], [l * DOBRADICA.x, DOBRADICA.y, -0.05]),
          (t) => [mistura(0.011, 0.0105, t), mistura(0.02, 0.0165, t)], 40, 18),
        ...[-0.0165, 0, 0.0165].map((y) => cilindro(0.0135, 0.0145, DOBRADICA.y + y).translate(l * (DOBRADICA.x - 0.012), 0, DOBRADICA.z - 0.006)),
        cilindro(0.0075, 0.056, DOBRADICA.y).translate(l * (DOBRADICA.x - 0.012), 0, DOBRADICA.z - 0.006),
      ]);
    const braco = (l: 1 | -1) =>
      varrer(curva([l * (MEIO - RAIO * 0.94), -0.045, -0.008], [l * 0.108, -0.035, -0.04], [l * 0.092, -0.058, -0.062], [l * 0.087, -0.085, -0.056]), () => [0.0048, 0.0048], 40, 10);
    return {
      aro: aro(),
      lente: lente(RAIO + 0.002, 0.016, 0.012, 96),
      ponte: juntar([
        varrer(curva([-0.108, 0.052, 0], [-0.07, 0.098, 0.006], [0, 0.114, 0.012], [0.07, 0.098, 0.006], [0.108, 0.052, 0]), (t) => {
          const k = Math.sin(t * Math.PI);
          return [0.0115 + 0.003 * k, 0.0105 + 0.003 * k];
        }, 70, 18),
        braco(1), braco(-1), conector(1), conector(-1),
      ]),
      plaqueta,
      hasteE: haste(1),
      hasteD: haste(-1),
      vidroA: vidro(0, 0.75),
      vidroB: vidro(0, 0.3),
      metal: (() => {
        const m = acoPolido();
        m.color.set('#9aa5ad');
        m.roughness = 0.24;
        return m;
      })(),
      acetato: new THREE.MeshPhysicalMaterial({
        color: '#0f4fb8', roughness: 0.22, roughnessMap: manchas(), clearcoat: 1, clearcoatRoughness: 0.06, ior: 1.5,
        sheen: 0.4, sheenColor: new THREE.Color('#5fa0ff'), sheenRoughness: 0.4,
      }),
      silicone: new THREE.MeshPhysicalMaterial({
        color: '#eef4f6', roughness: 0.28, transmission: 0.85, thickness: 0.03, ior: 1.42, attenuationColor: new THREE.Color('#cfe0e6'), attenuationDistance: 0.12,
      }),
    };
  }, []);

  useFrame(({ camera }) => {
    const { otica, agenda } = estado.p;
    const g = grupo.current!;
    // Descida guiada pela rolagem: chega de lado, abre as hastes, assenta.
    const cai = trecho(otica, 0.2, 0.64);
    const abre = trecho(otica, 0.28, 0.58);
    const voo = 1 - cai;
    g.position.set(LUGAR.x + voo * 0.5, LUGAR.y + voo * 2.6, LUGAR.z - voo * 0.5);
    g.rotation.set(voo * 0.85, -0.46 + voo * 1.7 + trecho(agenda, 0, 0.9) * 0.3, voo * 0.5);
    esquerda.current!.rotation.y = mistura(1.5, 0.035, abre);
    direita.current!.rotation.y = mistura(-1.42, -0.035, abre);
    g.updateWorldMatrix(true, true);

    lenteFinal.current!.getWorldPosition(estado.lenteOculos);
    const { o } = pecas.vidroB;
    o.uCentro.value.copy(estado.lenteOculos);
    o.uMistura.value = trecho(agenda, 0.35, 0.8);
    // Prisma: centraliza na lente as quatro linhas grandes do quadro.
    const l = estado.lenteOculos, c = camera.position;
    const k = l.z / (c.z - l.z);
    o.uPrisma.value.set(-(l.x + (l.x - c.x) * k), 1.45 - (l.y + (l.y - c.y) * k));
  });

  const alta = quality === 'high';
  return (
    <group ref={grupo}>
      {[-1, 1].map((l) => (
        <group key={l} position={[l * MEIO, 0, 0]}>
          <mesh geometry={pecas.aro} material={pecas.metal} castShadow receiveShadow />
          <mesh ref={l === 1 ? lenteFinal : undefined} geometry={pecas.lente} material={l === 1 ? pecas.vidroB.m : pecas.vidroA.m} />
        </group>
      ))}
      <mesh geometry={pecas.ponte} material={pecas.metal} castShadow receiveShadow />
      {[-1, 1].map((l) => (
        <mesh key={l} geometry={pecas.plaqueta} material={pecas.silicone} position={[l * 0.085, -0.092, -0.052]} rotation={[0.12, l * 0.95, l * 0.24]} castShadow={alta} />
      ))}
      <group ref={esquerda} position={[DOBRADICA.x, DOBRADICA.y, DOBRADICA.z]}>
        <mesh geometry={pecas.hasteE.metal} material={pecas.metal} castShadow receiveShadow />
        <mesh geometry={pecas.hasteE.ponteira} material={pecas.acetato} castShadow receiveShadow />
      </group>
      <group ref={direita} position={[-DOBRADICA.x, DOBRADICA.y, DOBRADICA.z]}>
        <mesh geometry={pecas.hasteD.metal} material={pecas.metal} castShadow receiveShadow />
        <mesh geometry={pecas.hasteD.ponteira} material={pecas.acetato} castShadow receiveShadow />
      </group>
    </group>
  );
};
