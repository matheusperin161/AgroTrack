import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { BovinoProcedural } from './bovino-procedural';
import type { ParametrosBovino } from './parametros';

useGLTF.setDecoderPath('/draco/');

/** Modelo GLB licenciado (quando existir). Recolore materiais com "pelagem" no nome. */
function BovinoGlb({ url, cor }: { url: string; cor?: string }) {
    const { scene } = useGLTF(url, '/draco/');
    const clone = useMemo(() => {
        const c = scene.clone(true);
        c.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.isMesh) {
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const mat = mesh.material as THREE.MeshStandardMaterial;
                if (cor && mat?.name?.toLowerCase().includes('pelagem')) {
                    mesh.material = mat.clone();
                    (mesh.material as THREE.MeshStandardMaterial).color = new THREE.Color(cor);
                }
            }
        });
        return c;
    }, [scene, cor]);
    return <primitive object={clone} />;
}

/** Ajusta a distância da câmera ao formato da área (retrato x paisagem). */
function Enquadrar({ cenario }: { cenario: 'pasto' | 'neutro' }) {
    const { camera, size } = useThree();
    useEffect(() => {
        const aspecto = size.width / Math.max(size.height, 1);
        const base = cenario === 'pasto' ? 6.4 : 5.0;
        const d = base * Math.max(1, 1.35 / aspecto);
        const dir = new THREE.Vector3(3.4, cenario === 'pasto' ? 2.3 : 1.6, 3.6).normalize();
        camera.position.copy(dir.multiplyScalar(d)).add(new THREE.Vector3(0, 0.6, 0));
        camera.updateProjectionMatrix();
    }, [camera, size.width, size.height, cenario]);
    return null;
}

/** Pasto estilizado: disco de grama com tufos e flores. */
function Pasto() {
    const tufos = useMemo(() => {
        const r = (seed: number) => {
            const x = Math.sin(seed * 9301 + 49297) * 233280;
            return x - Math.floor(x);
        };
        return Array.from({ length: 160 }, (_, i) => {
            const ang = r(i) * Math.PI * 2;
            const dist = 0.9 + r(i + 500) * 2.1;
            return {
                x: Math.cos(ang) * dist,
                z: Math.sin(ang) * dist,
                h: 0.08 + r(i + 900) * 0.12,
                cor: r(i + 77) > 0.5 ? '#5ea83a' : '#78b84a',
                flor: r(i + 33) > 0.94,
            };
        });
    }, []);
    return (
        <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.001, 0]}>
                <circleGeometry args={[3.3, 64]} />
                <meshStandardMaterial color="#9cc26b" roughness={1} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
                <circleGeometry args={[3.55, 64]} />
                <meshStandardMaterial color="#6f9a45" roughness={1} />
            </mesh>
            <mesh position={[0, -0.23, 0]}>
                <cylinderGeometry args={[3.55, 3.3, 0.42, 64, 1, true]} />
                <meshStandardMaterial color="#7a5a3c" roughness={1} side={THREE.DoubleSide} />
            </mesh>
            {tufos.map((t, i) => (
                <group key={i} position={[t.x, 0, t.z]}>
                    <mesh position={[0, t.h / 2, 0]} castShadow>
                        <coneGeometry args={[0.035, t.h, 4]} />
                        <meshStandardMaterial color={t.cor} roughness={1} />
                    </mesh>
                    {t.flor && (
                        <mesh position={[0, t.h + 0.02, 0]}>
                            <sphereGeometry args={[0.03, 6, 6]} />
                            <meshStandardMaterial color={i % 2 ? '#fff4c2' : '#ffffff'} />
                        </mesh>
                    )}
                </group>
            ))}
        </group>
    );
}

export default function Cena({
    p,
    interativo,
    girar,
    cenario,
    animar,
}: {
    p: ParametrosBovino;
    interativo: boolean;
    girar: boolean;
    cenario: 'pasto' | 'neutro';
    animar: boolean;
}) {
    return (
        <Canvas
            shadows
            dpr={[1, 1.75]}
            camera={{ position: [3.4, 2.0, 3.6], fov: 34 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
            frameloop={girar || animar ? 'always' : 'demand'}
            aria-label="Modelo 3D do bovino"
        >
            <Enquadrar cenario={cenario} />
            <hemisphereLight args={['#fffbe8', '#5d7d3a', 1.1]} />
            <directionalLight
                position={[4, 6, 3]}
                intensity={1.9}
                castShadow
                shadow-mapSize={[1024, 1024]}
                shadow-camera-left={-3}
                shadow-camera-right={3}
                shadow-camera-top={3}
                shadow-camera-bottom={-3}
            />
            <directionalLight position={[-4, 3, -2]} intensity={0.45} color="#d9e7c4" />
            <directionalLight position={[-2, 2.5, -5]} intensity={0.9} color="#ffffff" />
            <Suspense fallback={null}>
                <group position={[-0.1, 0, 0]}>
                    {p.modeloUrl ? <BovinoGlb url={p.modeloUrl} cor={p.cor} /> : <BovinoProcedural p={p} animar={animar} />}
                </group>
                {cenario === 'pasto' ? <Pasto /> : <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={6} blur={2.4} far={2} />}
            </Suspense>
            <OrbitControls
                enabled={interativo}
                enablePan={false}
                enableZoom={interativo}
                minDistance={2.6}
                maxDistance={8}
                minPolarAngle={0.35}
                maxPolarAngle={Math.PI / 2.05}
                autoRotate={girar}
                autoRotateSpeed={0.9}
                target={[0, 0.85, 0]}
                makeDefault
            />
        </Canvas>
    );
}
