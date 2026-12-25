import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { estado, mistura, PLANO_LENTE, trecho } from './estado';
import { anel, juntar, tornear } from './geometria';
import { ABERTURAS, estadoRoda, geometriaLente, PASSO, RAIO_LENTE, RAIO_RODA, vidro } from './LenteDeProva';
import { acoPolido, aluminioTorneado, anodizado, gravacao } from './materiais';
import { aplicarOptica, novaOptica, type Optica } from './optica';

const FORA = 4.62;
const FRENTE = 0.16;
/** Grau, aumento e desfoque de cada abertura. A zero fica vazia para a lente de prova. */
const LENTES = [
  { grau: '0,00', potencia: 0, turvo: 0 },
  { grau: '+2,00', potencia: 0.075, turvo: 0.36 },
  { grau: '−0,75', potencia: 0.028, turvo: 0.15 },
  { grau: '−1,25', potencia: 0.012, turvo: 0 },
  { grau: '−2,00', potencia: -0.03, turvo: 0.3 },
  { grau: '+0,50', potencia: 0.05, turvo: 0.45 },
  { grau: '−3,25', potencia: -0.05, turvo: 0.5 },
];

const disco = () => {
  const forma = new THREE.Shape();
  const dentes = 132;
  for (let i = 0; i <= dentes * 4; i++) {
    const a = (i / (dentes * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? FORA : FORA - 0.055;
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let i = 0; i < ABERTURAS; i++) {
    const furo = new THREE.Path();
    furo.absarc(Math.cos(i * PASSO) * RAIO_RODA, Math.sin(i * PASSO) * RAIO_RODA, RAIO_LENTE + 0.13, 0, Math.PI * 2, true);
    forma.holes.push(furo);
  }
  const g = new THREE.ExtrudeGeometry(forma, {
    depth: FRENTE * 2 - 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 64,
  });
  g.translate(0, 0, -FRENTE + 0.025);
  // UV em plano para o mapa de direção da escova.
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (FORA * 2) + 0.5, p.getY(i) / (FORA * 2) + 0.5);
  return g;
};

export const Foroptero = () => {
  const raiz = useRef<THREE.Group>(null);
  const roda = useRef<THREE.Group>(null);
  const tracos = useRef<THREE.InstancedMesh>(null);
  const parafusos = useRef<THREE.InstancedMesh>(null);
  const textos = useRef<(THREE.Mesh | null)[]>([]);

  const pecas = useMemo(() => {
    const opticas: Optica[] = LENTES.map((l) => novaOptica(RAIO_LENTE, l.potencia, l.turvo));
    return {
      opticas,
      vidros: opticas.map((o) => aplicarOptica(vidro(), o)),
      lente: geometriaLente(),
      disco: disco(),
      assento: anel(RAIO_LENTE - 0.03, RAIO_LENTE + 0.14, -0.1, 0.135, 0.02, 96),
      rosca: juntar([0, 1, 2].map((i) => anel(RAIO_LENTE + 0.01 + i * 0.03, RAIO_LENTE + 0.034 + i * 0.03, 0.12, 0.2 - i * 0.012, 0.006, 96))),
      cubo: tornear([
        [1.25, FRENTE], [1.25, 0.3], [1.2, 0.35], [0.86, 0.35], [0.82, 0.39], [0.82, 0.72], [0.76, 0.78], [0.3, 0.78], [0.27, 0.74], [0.001, 0.74],
      ].reverse() as [number, number][], 96),
      parafuso: juntar([
        tornear([[0.001, 0.05], [0.066, 0.05], [0.082, 0.034], [0.082, 0]], 32),
      ]),
      aluminio: aluminioTorneado(),
      aco: acoPolido(),
      preto: anodizado(),
      tinta: new THREE.MeshStandardMaterial({ color: '#16222a', roughness: 0.8 }),
      graus: LENTES.map((l) => gravacao(l.grau, '#16222a', 128)),
      marca: gravacao('Nítida', '#1f6feb', 118),
    };
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < 252; i++) {
      const a = (i / 252) * Math.PI * 2;
      const longo = i % 9 === 0 ? 0.2 : i % 3 === 0 ? 0.14 : 0.09;
      const r = FORA - 0.12 - longo / 2;
      q.setFromAxisAngle(z, a);
      m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, FRENTE + 0.001), q, new THREE.Vector3(longo, i % 9 === 0 ? 0.02 : 0.012, 0.003));
      tracos.current!.setMatrixAt(i, m);
    }
    for (let i = 0; i < ABERTURAS * 2; i++) {
      const a = (Math.floor(i / 2) + 0.5) * PASSO;
      const r = i % 2 ? 3.95 : 2.15;
      q.setFromAxisAngle(z, i * 1.7);
      m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, FRENTE), q, new THREE.Vector3(1, 1, 1));
      parafusos.current!.setMatrixAt(i, m);
    }
    tracos.current!.instanceMatrix.needsUpdate = true;
    parafusos.current!.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(() => {
    const { abertura, exame } = estado.p;
    const visivel = abertura > 0.12 && exame < 0.93;
    raiz.current!.visible = visivel;
    if (!visivel) return;

    estadoRoda.indice =
      trecho(exame, 0.2, 0.28) + trecho(exame, 0.42, 0.5) +
      Math.max(estado.escolhaSuave * trecho(exame, 0.48, 0.52), trecho(exame, 0.63, 0.7));

    const f = estado.retrato ? 1.05 : -0.87;
    const chega = 1 - trecho(abertura, 0.3, 0.95);
    raiz.current!.position.set(
      estado.abertura.x + Math.cos(f) * (RAIO_RODA + chega * 6.5),
      estado.abertura.y + Math.sin(f) * (RAIO_RODA + chega * 6.5),
      PLANO_LENTE
    );
    roda.current!.rotation.z = f + Math.PI - estadoRoda.indice * PASSO + chega * 1.5;

    textos.current.forEach((t, i) => {
      if (t) t.rotation.z = -(f + Math.PI - i * PASSO);
    });
    raiz.current!.updateWorldMatrix(true, true);
    const limpa = trecho(exame, 0.78, 0.86);
    pecas.opticas.forEach((o, i) => {
      const a = roda.current!.rotation.z + i * PASSO;
      o.uCentro.value.set(
        raiz.current!.position.x + Math.cos(a) * RAIO_RODA,
        raiz.current!.position.y + Math.sin(a) * RAIO_RODA,
        PLANO_LENTE
      );
      o.uPotencia.value = mistura(LENTES[i].potencia, 0, limpa);
    });
  });

  return (
    <group ref={raiz}>
      <group ref={roda}>
        <mesh geometry={pecas.disco} material={pecas.aluminio} castShadow receiveShadow />
        <mesh geometry={pecas.cubo} material={pecas.preto} castShadow receiveShadow />
        <instancedMesh ref={tracos} args={[undefined, undefined, 252]} material={pecas.tinta}>
          <boxGeometry />
        </instancedMesh>
        <instancedMesh ref={parafusos} args={[pecas.parafuso, pecas.aco, ABERTURAS * 2]} castShadow />
        {LENTES.map((l, i) => {
          const c = Math.cos(i * PASSO), s = Math.sin(i * PASSO);
          return (
            <group key={l.grau}>
              <group position={[c * RAIO_RODA, s * RAIO_RODA, 0]}>
                <mesh geometry={pecas.assento} material={pecas.preto} receiveShadow />
                <mesh geometry={pecas.rosca} material={pecas.aco} castShadow />
                {i > 0 && <mesh geometry={pecas.lente} material={pecas.vidros[i]} />}
              </group>
              <mesh
                ref={(m) => { textos.current[i] = m; }}
                position={[c * 1.62, s * 1.62, FRENTE + 0.002]}
                material={pecas.graus[i]}
              >
                <planeGeometry args={[0.72, 0.27]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};
