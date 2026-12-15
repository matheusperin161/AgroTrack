import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ParametrosBovino } from './parametros';

/**
 * Bovino estilizado desenhado em código (sem arquivo GLB).
 * Frente para +X, patas em Y=0, ~2,2 unidades de comprimento.
 * Varia por raça: cor e padrão da pelagem, cupim, barbela, chifres, orelhas e porte.
 */
export function BovinoProcedural({ p, animar = true }: { p: ParametrosBovino; animar?: boolean }) {
    const cabeca = useRef<THREE.Group>(null);
    const cauda = useRef<THREE.Group>(null);
    const corpo = useRef<THREE.Group>(null);

    const m = useMemo(() => {
        const mat = (cor: string, rough = 0.82) => {
            // Pelagens escuras (Angus, Brangus) ficam "chapadas": clareia um pouco e dá brilho para mostrar o volume
            const c = new THREE.Color(cor);
            const hsl = { h: 0, s: 0, l: 0 };
            c.getHSL(hsl);
            if (hsl.l < 0.11) {
                c.setHSL(hsl.h, hsl.s, 0.11);
                rough = Math.min(rough, 0.5);
            }
            return new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });
        };
        const corPelo = new THREE.Color(p.cor);
        const escura = corPelo.clone().multiplyScalar(0.62).getStyle();
        return {
            pelo: mat(p.cor),
            sec: mat(p.corSecundaria ?? p.cor),
            branca: mat(p.corSecundaria ?? '#f2eee4'),
            escura: mat(escura),
            focinho: mat(corPelo.getHSL({ h: 0, s: 0, l: 0 }).l > 0.55 ? '#4a3a36' : '#2a2220', 0.5),
            casco: mat('#2b2522', 0.6),
            chifre: mat('#e9dfc8', 0.5),
            olho: mat('#120d0c', 0.2),
        };
    }, [p.cor, p.corSecundaria]);

    const zebu = !!p.cupim;
    const femea = p.sexo === 'F';
    const s = (p.escala ?? 1) * (femea ? 0.92 : 1);
    const caraBranca = p.padrao === 'cara_branca';

    const chifres = useMemo(() => {
        if (!p.chifres) return null;
        const lado = (sz: number) => {
            const curva = zebu
                ? new THREE.CatmullRomCurve3([
                      new THREE.Vector3(0, 0, 0.08 * sz),
                      new THREE.Vector3(0.02, 0.1, 0.13 * sz),
                      new THREE.Vector3(-0.02, 0.2, 0.12 * sz),
                  ])
                : new THREE.CatmullRomCurve3([
                      new THREE.Vector3(0, 0, 0.08 * sz),
                      new THREE.Vector3(0.02, 0.03, 0.2 * sz),
                      new THREE.Vector3(0.08, 0.14, 0.28 * sz),
                  ]);
            const g = new THREE.TubeGeometry(curva, 12, 0.028, 8, false);
            const pos = g.attributes.position;
            // afina a ponta
            for (let i = 0; i < pos.count; i++) {
                const t = Math.floor(i / 9) / 12;
                const c = curva.getPoint(Math.min(t, 1));
                const v = new THREE.Vector3()
                    .fromBufferAttribute(pos, i)
                    .sub(c)
                    .multiplyScalar(1 - t * 0.75)
                    .add(c);
                pos.setXYZ(i, v.x, v.y, v.z);
            }
            g.computeVertexNormals();
            return g;
        };
        return [lado(1), lado(-1)];
    }, [p.chifres, zebu]);

    useFrame(({ clock }) => {
        if (!animar) return;
        const t = clock.getElapsedTime();
        if (cabeca.current) {
            cabeca.current.rotation.z = -0.42 + Math.sin(t * 0.7) * 0.05;
            cabeca.current.rotation.y = Math.sin(t * 0.33) * 0.12;
        }
        if (cauda.current) cauda.current.rotation.x = Math.sin(t * 1.6) * 0.18;
        if (corpo.current) corpo.current.scale.y = 1 + Math.sin(t * 1.8) * 0.006; // respiração
    });

    const Esfera = ({
        pos,
        esc,
        mat,
        r = 1,
        seg = 24,
    }: {
        pos: [number, number, number];
        esc?: [number, number, number];
        mat: THREE.Material;
        r?: number;
        seg?: number;
    }) => (
        <mesh position={pos} scale={esc} material={mat} castShadow receiveShadow>
            <sphereGeometry args={[r, seg, Math.round(seg * 0.75)]} />
        </mesh>
    );

    const pernas: [number, number][] = [
        [0.52, 0.2],
        [0.52, -0.2],
        [-0.55, 0.2],
        [-0.55, -0.2],
    ];

    return (
        <group scale={s}>
            <group ref={corpo}>
                {/* tronco */}
                <mesh position={[0, 1.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.82]} material={m.pelo} castShadow receiveShadow>
                    <capsuleGeometry args={[0.4, 1.0, 12, 24]} />
                </mesh>
                <Esfera pos={[0.5, 1.06, 0]} esc={[0.5, 0.46, 0.36]} mat={m.pelo} />
                <Esfera pos={[-0.5, 1.07, 0]} esc={[0.5, 0.44, 0.355]} mat={m.pelo} />
                <Esfera pos={[0, 0.9, 0]} esc={[0.66, 0.3, 0.315]} mat={caraBranca ? m.branca : m.pelo} />
                {/* garupa levemente mais alta em taurinos, cernelha mais alta em zebuínos */}
                {zebu && (
                    <>
                        {/* cupim */}
                        <Esfera pos={[0.5, 1.46, 0]} esc={[0.2, 0.2, 0.15]} mat={p.corSecundaria && !caraBranca ? m.sec : m.pelo} />
                        {/* barbela */}
                        <Esfera pos={[0.82, 0.78, 0]} esc={[0.2, 0.26, 0.07]} mat={m.pelo} />
                    </>
                )}
                {/* manchas */}
                {(p.padrao === 'malhada' || p.padrao === 'pintada') &&
                    (p.padrao === 'malhada'
                        ? [
                              [0.15, 1.12, 0.31, 0.26],
                              [-0.45, 1.0, -0.3, 0.22],
                              [0.45, 0.95, -0.3, 0.18],
                              [-0.2, 1.25, -0.2, 0.2],
                              [-0.6, 1.2, 0.22, 0.17],
                          ]
                        : [
                              [0.1, 1.1, 0.32, 0.1],
                              [-0.3, 1.0, 0.31, 0.08],
                              [0.4, 1.2, -0.3, 0.09],
                              [-0.5, 1.15, -0.3, 0.1],
                              [0, 0.95, -0.32, 0.08],
                              [0.3, 0.9, 0.3, 0.07],
                          ]
                    ).map(([x, y, z, r], i) => <Esfera key={i} pos={[x, y, z]} esc={[r * 1.3, r, 0.06]} mat={m.branca} seg={16} />)}
                {/* pescoço */}
                <mesh position={[0.86, 1.17, 0]} rotation={[0, 0, -0.95]} scale={[1, 1, 0.8]} material={m.pelo} castShadow>
                    <capsuleGeometry args={[0.22, 0.32, 8, 16]} />
                </mesh>
            </group>

            {/* cabeça */}
            <group ref={cabeca} position={[1.06, 1.3, 0]} rotation={[0, 0, -0.42]}>
                <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.82]} material={caraBranca ? m.branca : m.pelo} castShadow>
                    <capsuleGeometry args={[0.15, 0.26, 8, 16]} />
                </mesh>
                <Esfera pos={[0.06, 0.04, 0]} esc={[0.17, 0.17, 0.15]} mat={caraBranca ? m.branca : m.pelo} />
                {/* focinho */}
                <Esfera pos={[0.42, -0.04, 0]} esc={[0.11, 0.1, 0.12]} mat={m.focinho} seg={16} />
                {[0.05, -0.05].map((z) => (
                    <Esfera key={z} pos={[0.52, -0.02, z]} esc={[0.015, 0.02, 0.018]} mat={m.olho} seg={8} />
                ))}
                {/* olhos */}
                {[0.115, -0.115].map((z) => (
                    <Esfera key={z} pos={[0.12, 0.08, z]} r={0.026} mat={m.olho} seg={10} />
                ))}
                {/* orelhas: caídas em zebuínos, horizontais em taurinos */}
                {[1, -1].map((l) => (
                    <mesh
                        key={l}
                        position={[0.0, zebu ? -0.02 : 0.06, l * 0.17]}
                        rotation={[l * (zebu ? 1.1 : 0.35), 0, zebu ? -0.5 : 0]}
                        scale={zebu ? [0.06, 0.15, 0.03] : [0.05, 0.12, 0.025]}
                        material={caraBranca ? m.pelo : m.pelo}
                        castShadow
                    >
                        <sphereGeometry args={[1, 12, 10]} />
                    </mesh>
                ))}
                {/* chifres */}
                {chifres && (
                    <group position={[0.02, 0.13, 0]}>
                        <mesh geometry={chifres[0]} material={m.chifre} castShadow />
                        <mesh geometry={chifres[1]} material={m.chifre} castShadow />
                    </group>
                )}
                {/* topete (taurinos mochos) */}
                {!p.chifres && !zebu && <Esfera pos={[0.02, 0.15, 0]} esc={[0.08, 0.05, 0.1]} mat={m.pelo} seg={12} />}
            </group>

            {/* pernas */}
            {pernas.map(([x, z], i) => (
                <group key={i} position={[x, 0, z]}>
                    <mesh position={[0, 0.42, 0]} material={i < 2 && caraBranca ? m.pelo : m.pelo} castShadow>
                        <capsuleGeometry args={[0.085, 0.5, 6, 12]} />
                    </mesh>
                    <mesh position={[0, 0.05, 0]} material={m.casco} castShadow>
                        <cylinderGeometry args={[0.075, 0.09, 0.1, 12]} />
                    </mesh>
                </group>
            ))}

            {/* cauda */}
            <group ref={cauda} position={[-0.98, 1.22, 0]}>
                <mesh position={[-0.04, -0.32, 0]} rotation={[0, 0, -0.12]} material={m.pelo} castShadow>
                    <cylinderGeometry args={[0.022, 0.03, 0.66, 8]} />
                </mesh>
                <Esfera pos={[-0.08, -0.7, 0]} esc={[0.05, 0.1, 0.05]} mat={m.escura} seg={10} />
            </group>
        </group>
    );
}
