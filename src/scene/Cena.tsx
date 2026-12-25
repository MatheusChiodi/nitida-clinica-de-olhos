import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { DepthOfField, EffectComposer, Bloom, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';
import { maxPixelRatio, quality } from '../lib/device';
import { estado } from './estado';
import { Foroptero } from './Foroptero';
import { LenteDeProva } from './LenteDeProva';
import { Maestro } from './Maestro';
import { Mesa } from './Mesa';
import { materialParede, prepararParede } from './optica';

const alta = quality === 'high';
const EXPOSICAO = 1;

const Parede = () => {
  const gl = useThree((s) => s.gl);
  const material = useMemo(() => {
    prepararParede(gl.capabilities.getMaxAnisotropy());
    return materialParede();
  }, [gl]);
  return (
    <mesh material={material}>
      <planeGeometry args={[120, 70]} />
    </mesh>
  );
};

/** HDRI de estúdio com softboxes: são elas que desenham o metal e o vidro. */
const Estudio = () => (
  <Environment files="/hdri/estudio.exr" resolution={alta ? 512 : 256} frames={1} environmentIntensity={0.9}>
    <Lightformer form="rect" intensity={5} color="#f4faff" position={[-6, 6, 5]} scale={[5, 5, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={3.2} color="#dcecff" position={[7, 2, 3]} scale={[1.2, 8, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[0, 9, -2]} scale={[9, 3, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.05} color="#07141d" position={[2.5, 0.5, 9]} scale={[3, 7, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.05} color="#07141d" position={[-9, -3, -1]} scale={[4, 5, 1]} target={[0, 0, 0]} />
  </Environment>
);

/** Luz do examinador: some quando a cena desce para a mesa, que tem luz própria. */
const LuzDaSala = () => {
  const luz = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    luz.current!.intensity = estado.p.otica > 0 || estado.p.agenda > 0 ? 0 : 0.7;
  });
  return <directionalLight ref={luz} position={[-7, 9, 21]} intensity={0.7} color="#fff8ef" />;
};

const Efeitos = () => {
  const dof = useRef<DepthOfFieldEffect>(null);
  useFrame(() => {
    if (!dof.current) return;
    dof.current.target = estado.foco;
    dof.current.bokehScale = estado.bokeh;
    const mesa = estado.p.otica > 0 || estado.p.agenda > 0;
    dof.current.cocMaterial.focusRange = mesa ? 1.5 : 4;
  });
  return (
    <EffectComposer multisampling={4}>
      <DepthOfField ref={dof} focusRange={2} bokehScale={2} resolutionScale={0.5} />
      <Bloom mipmapBlur intensity={0.22} luminanceThreshold={3} luminanceSmoothing={0.4} />
      <Vignette offset={0.32} darkness={0.32} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
};

/** Avisa a página depois que o primeiro quadro foi de fato desenhado. */
const Pronto = ({ aoFicar, ativa }: { aoFicar: () => void; ativa: boolean }) => {
  const quadros = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (ativa) invalidate();
  }, [invalidate, ativa]);
  useFrame(() => {
    if (++quadros.current === 3) aoFicar();
    if (quadros.current < 3) {
      estado.entrada = 0;
      invalidate();
    }
  });
  return null;
};

export default function Cena({ aoFicarPronta, ativa }: { aoFicarPronta: () => void; ativa: boolean }) {
  return (
    <Canvas
      frameloop={ativa ? 'demand' : 'never'}
      dpr={[1, maxPixelRatio]}
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ fov: 28, near: 0.05, far: 90, position: [0, 2, 20] }}
      gl={{ antialias: !alta, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = alta ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = EXPOSICAO;
        gl.transmissionResolutionScale = 0.6;
        if (new URLSearchParams(location.search).has('medir')) {
          estado.direto = true;
          Object.assign(window, { __gl: gl, __estado: estado });
        }
      }}
    >
      <Suspense fallback={null}>
        <Maestro />
        <Estudio />
        <Parede />
        <LuzDaSala />
        <LenteDeProva />
        <Foroptero />
        <Mesa />
        {alta && <Efeitos />}
        <Pronto aoFicar={aoFicarPronta} ativa={ativa} />
      </Suspense>
    </Canvas>
  );
}
