import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Casing, Lid } from './MachineCase';
import { Keyboard } from './Keyboard';
import { Lampboard } from './Lampboard';
import { RotorUnit } from './RotorUnit';
import { Plugboard } from './Plugboard';
import { RatchetMechanism } from './RatchetMechanism';
import { SignalFlow } from './SignalFlow';
import { CameraRig } from './CameraRig';
import { applyXray } from './materials';
import { useEnigma } from '../../store/useEnigma';

function XrayController() {
  const xray = useEnigma((s) => s.xray);
  useEffect(() => applyXray(xray), [xray]);
  return null;
}

export function EnigmaMachine() {
  return (
    <group>
      <Casing />
      <Lid />
      <Keyboard />
      <Lampboard />
      <RotorUnit />
      <Plugboard />
      <RatchetMechanism />
      <SignalFlow />
    </group>
  );
}

export function Scene() {
  const setPending = useEnigma.setState;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.5, 5.5, 7.5], fov: 38, near: 0.05, far: 60 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => setPending({ pendingPlug: null })}
    >
      <color attach="background" args={['#0b0f14']} />
      <fog attach="fog" args={['#0b0f14', 9, 20]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight args={['#cfd9e6', '#20160b', 0.35]} />
      <directionalLight
        position={[3.5, 7, 4.5]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <spotLight position={[-4, 5, -2]} angle={0.5} penumbra={0.8} intensity={30} color="#9fb6d1" />

      {/* Procedural studio environment — no HDR download required */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-5, 2, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#dfe8f2" />
        <Lightformer form="rect" intensity={0.9} position={[5, 2, -1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#ffd9a8" />
        <Lightformer form="ring" intensity={1.5} position={[0, 2, 6]} scale={3} color="#ffffff" />
      </Environment>

      <Suspense fallback={null}>
        <EnigmaMachine />
      </Suspense>

      {/* desk surface */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#141210" roughness={0.92} metalness={0} />
      </mesh>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.65} scale={9} blur={2.6} far={2.5} resolution={512} />

      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={1} maxDistance={11} maxPolarAngle={1.52} target={[0, 0.55, 0]} />
      <CameraRig />
      <XrayController />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={1.1} />
        <Vignette offset={0.3} darkness={0.55} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
}
