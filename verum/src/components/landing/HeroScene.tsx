import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/lib/landingMotion";

// Палитра читается из CSS-переменных проекта — никаких новых оттенков.
function readPalette() {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) =>
        s.getPropertyValue(name).trim() || fallback;
    return {
        accent: v("--accent", "#1e4d3a"),
        accent2: v("--accent-2", "#2a6a4f"),
        accent3: v("--accent-3", "#3d8a68"),
        accentLine: v("--accent-line", "#c3d8cb"),
        line2: v("--line-2", "#d5d1c9"),
        surface3: v("--surface-3", "#eeece5"),
    };
}
type Palette = ReturnType<typeof readPalette>;

const SLABS: { w: number; color: keyof Palette }[] = [
    { w: 2.6, color: "accent" },
    { w: 2.1, color: "line2" },
    { w: 2.4, color: "accent2" },
    { w: 1.7, color: "surface3" },
    { w: 2.2, color: "accent" },
    { w: 1.5, color: "accent3" },
    { w: 1.9, color: "line2" },
];

// Процедурный объект: стопка пластин «профиля кандидата» + сканирующее кольцо.
function ProceduralMonolith({
    palette,
    pointer,
    scroll,
}: {
    palette: Palette;
    pointer: React.MutableRefObject<{ x: number; y: number }>;
    scroll: React.MutableRefObject<number>;
}) {
    const group = useRef<THREE.Group>(null);
    const ring = useRef<THREE.Mesh>(null);
    const orb = useRef<THREE.Mesh>(null);
    const reduce = useMemo(() => prefersReducedMotion(), []);

    useFrame((state, delta) => {
        const g = group.current;
        if (!g) return;
        const t = state.clock.elapsedTime;

        // Реакция на курсор с демпфированием (lerp ~0.06), без рывков.
        const targetY = reduce ? 0 : pointer.current.x * 0.38;
        const targetX = reduce ? 0 : -pointer.current.y * 0.22;
        g.rotation.y += (targetY - g.rotation.y) * 0.06;
        g.rotation.x += (targetX - g.rotation.x) * 0.06;

        // Трансформы при скролле: лёгкий доворот и уход вниз, камера отъезжает.
        const p = scroll.current;
        g.position.y = 0.2 - p * 0.9;
        state.camera.position.z +=
            (7.4 + p * 1.3 - state.camera.position.z) * 0.08;

        if (!reduce) {
            if (ring.current) ring.current.rotation.z += delta * 0.25;
            if (orb.current) {
                const a = t * 0.6;
                orb.current.position.set(
                    Math.cos(a) * 2.35,
                    Math.sin(a) * 0.35,
                    Math.sin(a) * 2.35,
                );
            }
            // Дыхание стопки: пластины чуть расплываются по вертикали.
            g.children.forEach((child, i) => {
                if (child.userData.baseY !== undefined) {
                    child.position.y =
                        child.userData.baseY +
                        Math.sin(t * 0.8 + i * 0.7) * 0.02;
                }
            });
        }
    });

    const gap = 0.36;
    const total = (SLABS.length - 1) * gap;

    return (
        <group ref={group} position={[0, 0.2, 0]}>
            {SLABS.map((s, i) => (
                <mesh
                    key={i}
                    position={[0, total / 2 - i * gap, 0]}
                    userData={{ baseY: total / 2 - i * gap }}
                >
                    <boxGeometry args={[s.w, 0.16, 0.9]} />
                    <meshPhysicalMaterial
                        color={palette[s.color]}
                        roughness={0.32}
                        metalness={0.08}
                        clearcoat={0.55}
                        clearcoatRoughness={0.4}
                    />
                </mesh>
            ))}
            <mesh ref={ring} rotation={[Math.PI / 2.35, 0, 0]}>
                <torusGeometry args={[2.35, 0.012, 12, 128]} />
                <meshBasicMaterial
                    color={palette.accentLine}
                    transparent
                    opacity={0.9}
                />
            </mesh>
            <mesh ref={orb}>
                <sphereGeometry args={[0.07, 24, 24]} />
                <meshPhysicalMaterial
                    color={palette.accent}
                    roughness={0.2}
                    metalness={0.3}
                    clearcoat={1}
                />
            </mesh>
        </group>
    );
}

// Загруженная GLB-сцена заменяет процедурный объект, если файл существует.
function LoadedModel({ model }: { model: THREE.Group }) {
    const ref = useRef<THREE.Group>(null);
    const reduce = useMemo(() => prefersReducedMotion(), []);
    useFrame((_, delta) => {
        if (ref.current && !reduce) ref.current.rotation.y += delta * 0.15;
    });
    return <primitive ref={ref} object={model} position={[0, 0.2, 0]} />;
}

export function HeroScene({
    heroRef,
}: {
    heroRef: React.RefObject<HTMLElement | null>;
}) {
    const [palette, setPalette] = useState<Palette | null>(null);
    const [model, setModel] = useState<THREE.Group | null>(null);
    const pointer = useRef({ x: 0, y: 0 });
    const scroll = useRef(0);

    useEffect(() => {
        setPalette(readPalette());
        let alive = true;
        new GLTFLoader()
            .loadAsync("/models/scene.glb")
            .then((gltf) => {
                if (!alive) return;
                const m = gltf.scene;
                const box = new THREE.Box3().setFromObject(m);
                const center = box.getCenter(new THREE.Vector3());
                const size = box.getSize(new THREE.Vector3());
                const scale = 3 / Math.max(size.x, size.y, size.z, 0.001);
                m.scale.setScalar(scale);
                m.position.copy(center).multiplyScalar(-scale);
                setModel(m);
            })
            .catch(() => {
                /* файла нет — остаётся процедурный объект */
            });
        return () => {
            alive = false;
        };
    }, []);

    // Прогресс скролла первого экрана → ref для useFrame.
    useEffect(() => {
        const hero = heroRef.current;
        if (!hero || prefersReducedMotion()) return;
        const st = ScrollTrigger.create({
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: true,
            onUpdate: (self) => {
                scroll.current = self.progress;
            },
        });
        return () => st.kill();
    }, [heroRef]);

    if (!palette) return <div className="h-full w-full" />;

    return (
        <div
            className="h-full w-full"
            onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
                pointer.current.y = ((e.clientY - r.top) / r.height) * 2 - 1;
            }}
            onPointerLeave={() => {
                pointer.current.x = 0;
                pointer.current.y = 0;
            }}
        >
            <Canvas
                dpr={[1, 2]}
                camera={{ position: [0, 0.6, 7.4], fov: 38 }}
                gl={{
                    antialias: true,
                    alpha: true,
                    powerPreference: "high-performance",
                }}
                style={{ touchAction: "pan-y" }}
            >
                {/* Студийный свет: ключевой направленный + контровой rim, без цветных point-light. */}
                <ambientLight intensity={0.55} />
                <directionalLight position={[4, 5, 4]} intensity={2.1} />
                <directionalLight position={[-4, 3, -6]} intensity={1.35} />
                {model ? (
                    <LoadedModel model={model} />
                ) : (
                    <ProceduralMonolith
                        palette={palette}
                        pointer={pointer}
                        scroll={scroll}
                    />
                )}
            </Canvas>
        </div>
    );
}
