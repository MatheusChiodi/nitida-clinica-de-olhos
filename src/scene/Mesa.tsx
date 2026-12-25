import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { quality } from '../lib/device';
import { estado, MESA_Y } from './estado';
import { anel, lente } from './geometria';
import { acoPolido, cartao, regua, tampo } from './materiais';
import { LUGAR, Oculos } from './Oculos';

/** Folha com espessura e uma curvatura quase imperceptível, como papel de verdade. */
const folha = (l: number, a: number) => {
  const g = new THREE.BoxGeometry(l, 0.006, a, 24, 1, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / l, z = p.getZ(i) / a;
    p.setY(i, p.getY(i) + 0.004 + 0.05 * Math.max(0, x * 0.8 + z * 0.9 - 0.45) ** 2 + 0.016 * Math.max(0, -x - z - 0.6));
  }
  g.computeVertexNormals();
  return g;
};

export const Mesa = () => {
  const raiz = useRef<THREE.Group>(null);
  const luz = useRef<THREE.DirectionalLight>(null);
  const pecas = useMemo(() => {
    const papel = new THREE.MeshPhysicalMaterial({ map: cartao(), roughness: 0.78, envMapIntensity: 0.34 });
    const aco = acoPolido();
    aco.map = regua();
    aco.color.set('#b9c4cb');
    aco.envMapIntensity = 0.6;
    aco.roughness = 0.36;
    aco.metalness = 0.85;
    return {
      tampo: Object.assign(tampo(), { envMapIntensity: 0.24 }),
      papel,
      folha: folha(1.48, 2.07),
      regua: aco,
      aro: anel(0.17, 0.2, 0, 0.032, 0.006, 80),
      aco: acoPolido(),
      lente: lente(0.172, 0.014, 0.01, 64),
      vidro: new THREE.MeshPhysicalMaterial({ roughness: 0.02, transmission: 1, thickness: 0.06, ior: 1.6, envMapIntensity: 0.6 }),
      alvo: new THREE.Object3D(),
    };
  }, []);

  useFrame(({ scene }) => {
    const { otica, agenda } = estado.p;
    const visivel = otica > 0 || agenda > 0;
    raiz.current!.visible = visivel;
    // envMapIntensity só vale com o mapa no material, não com o da cena.
    if (scene.environment && pecas.tampo.envMap !== scene.environment)
      raiz.current!.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (m?.isMeshPhysicalMaterial) m.envMap = scene.environment;
      });
    luz.current!.shadow.autoUpdate = visivel;
  });

  return (
    <>
      <primitive object={pecas.alvo} position={[LUGAR.x, MESA_Y, LUGAR.z]} />
      <directionalLight
        ref={luz}
        target={pecas.alvo}
        position={[LUGAR.x - 4.6, MESA_Y + 5.6, LUGAR.z - 2.4]}
        intensity={2.9}
        color="#fff6ea"
        castShadow
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-radius={quality === 'high' ? 5 : 3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.004}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-2.4}
        shadow-camera-near={1}
        shadow-camera-far={14}
      />
      <group ref={raiz}>
        <RoundedBox args={[26, 0.4, 13]} radius={0.06} smoothness={4} position={[0, MESA_Y - 0.2, 10]} material={pecas.tampo} receiveShadow />
        <mesh geometry={pecas.folha} material={pecas.papel} position={[LUGAR.x + 0.42, MESA_Y, LUGAR.z + 0.2]} rotation={[0, -0.22, 0]} castShadow receiveShadow />
        <mesh material={pecas.regua} position={[LUGAR.x - 0.15, MESA_Y + 0.008, LUGAR.z + 0.98]} rotation={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.62, 0.014, 0.174]} />
        </mesh>
        <group position={[LUGAR.x + 1.42, MESA_Y + 0.002, LUGAR.z - 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh geometry={pecas.aro} material={pecas.aco} castShadow receiveShadow />
          <mesh geometry={pecas.lente} material={pecas.vidro} position={[0, 0, 0.02]} />
        </group>
        <ContactShadows
          position={[LUGAR.x, MESA_Y + 0.012, LUGAR.z]}
          scale={3.4}
          far={0.5}
          blur={1.1}
          opacity={0.78}
          resolution={quality === 'high' ? 512 : 256}
          color="#1d3341"
        />
        <Oculos />
      </group>
    </>
  );
};
