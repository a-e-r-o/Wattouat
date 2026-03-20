"use client";

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Vehicle } from "@/lib/types";
import { RACE_DIST, buildPhys, sim } from "@/lib/dragPhysics";
import type { Phys } from "@/lib/dragPhysics";

// Chemin statique vers le modèle GLB servi par Next.js depuis /public/models/
const CAR_MODEL_PATH = "/models/nissan_silvia_s13_updated.glb";

/* ═══════════════════════════════════════════════════════
   HUD data bridge (shared between R3F and React)
   ═══════════════════════════════════════════════════════ */

// Données de télémétrie partagées entre la boucle R3F (useFrame, côté WebGL)
// et les composants React du HUD. On utilise un ref plutôt que du state pour
// éviter de déclencher des re-renders à chaque frame (60 fps).
interface HudData {
  time: number;  // chronomètre global en secondes
  posA: number;  // position voiture A en mètres
  velA: number;  // vitesse voiture A en m/s
  posB: number;
  velB: number;
}

/* ═══════════════════════════════════════════════════════
   Car model (loaded from GLB)
   ═══════════════════════════════════════════════════════ */

// useGLTF charge le modèle depuis le serveur une seule fois (mis en cache).
// scene est le THREE.Group racine du fichier GLB.
function CarModel({ color, glow }: { color: string; glow: string }) {
  const { scene } = useGLTF(CAR_MODEL_PATH);

  const cloned = useMemo(() => {
    // On clone la scène entière pour avoir deux instances indépendantes.
    // Sans clone, les deux voitures partageraient le même objet Three.js
    // et ne pourraient pas être positionnées séparément.
    const clone = scene.clone(true);

    // Première passe : clonage des matériaux.
    // scene.clone(true) clone la hiérarchie mais PAS les matériaux :
    // ils restent partagés entre les instances. On doit les cloner
    // manuellement pour pouvoir teinter chaque voiture différemment.
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else {
          mesh.material = mesh.material.clone();
        }
      }
    });

    // Deuxième passe : application de la teinte néon.
    // On cible UNIQUEMENT la carrosserie (peinture) via un seuil de luminosité élevé.
    // Les pneus (noir, lum ~0), les vitres (semi-transparent) et l'habitacle sombre
    // ne sont pas touchés. Seule la peinture claire (lum > 0.5) reçoit la teinte.
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const m of mats) {
          const mat = m as THREE.MeshStandardMaterial;
          if (!mat.isMeshStandardMaterial) continue;
          const { l: lum } = mat.color.getHSL({ h: 0, s: 0, l: 0 });
          // Seuil élevé : uniquement la peinture claire (carrosserie, capot, ailes)
          if (lum > 0.5) {
            // Mélange léger : 30% couleur de teinte, 70% couleur originale
            mat.color.lerp(new THREE.Color(color), 0.30);
            // Émission subtile uniquement sur les surfaces teintées
            mat.emissive = new THREE.Color(glow);
            mat.emissiveIntensity = 0.4;
          }
        }
      }
    });
    return clone;
  }, [scene, color, glow]); // recalcul uniquement si le modèle ou la couleur change

  return (
    <>
      {/*
        Pas de rotation Y : le modèle GLB oriente son avant vers +Z par défaut,
        ce qui correspond au sens de déplacement des voitures sur la piste.
        scale 1.2 : ajustement visuel de la taille sur la piste.
      */}
      <primitive object={cloned} scale={1.2} />
      {/* Halo néon sous la voiture pour l'effet underglow */}
      <pointLight
        color={glow}
        intensity={2}
        distance={5}
        position={[0, 0.05, 0]}
      />
    </>
  );
}

// Préchargement du modèle dès le chargement du module (avant le premier rendu),
// pour éviter un flash / pop-in lorsque l'utilisateur sélectionne ses véhicules.
useGLTF.preload(CAR_MODEL_PATH);

/* ═══════════════════════════════════════════════════════
   Track geometry
   ═══════════════════════════════════════════════════════ */

// dashes : positions Z des tirets centraux, espacés de 7m sur 630m de piste.
// Calculé une seule fois avec useMemo pour ne pas recréer le tableau à chaque frame.
function Track() {
  const dashes = useMemo(
    () => Array.from({ length: 90 }, (_, i) => i * 7),
    []
  );

  return (
    <group>
      {/* ── Sol asphalté — plan horizontal 14m×660m centré sur Z=275 (milieu de piste) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 275]}
        receiveShadow
      >
        <planeGeometry args={[14, 660]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.95} />
      </mesh>
      {/* Sol extérieur (fond de scène, masque le vide autour de la piste) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 275]}>
        <planeGeometry args={[200, 800]} />
        <meshStandardMaterial color="#070710" />
      </mesh>

      {/* ── Tirets de délimitation centrale (ligne de séparation des deux voies) */}
      {dashes.map((z) => (
        <mesh
          key={z}
          position={[0, 0.003, z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.12, 3.5]} />
          <meshBasicMaterial color="#333" />
        </mesh>
      ))}

      {/* ── Bords de voie néon : cyan pour la voiture A (gauche), orange pour B (droite) */}
      <mesh position={[-5.5, 0.003, 275]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.06, 660]} />
        <meshBasicMaterial color="#00f0ff" transparent opacity={0.4} />
      </mesh>
      <mesh position={[5.5, 0.003, 275]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.06, 660]} />
        <meshBasicMaterial color="#ff6a00" transparent opacity={0.4} />
      </mesh>

      {/* ── Ligne de départ (Z=0) */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 0.35]} />
        <meshBasicMaterial color="white" />
      </mesh>
      {/* ── Ligne d'arrivée (Z=400m) en jaune */}
      <mesh position={[0, 0.006, RACE_DIST]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 0.5]} />
        <meshBasicMaterial color="#ffdd00" />
      </mesh>

      {/* ── Portique d'arrivée : deux poteaux verticaux + poutre horizontale */}
      <mesh position={[-6.5, 4, RACE_DIST]}>
        <cylinderGeometry args={[0.06, 0.06, 8, 8]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      <mesh position={[6.5, 4, RACE_DIST]}>
        <cylinderGeometry args={[0.06, 0.06, 8, 8]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      {/* Poutre supérieure avec émission jaune pour l'effet néon */}
      <mesh position={[0, 8, RACE_DIST]}>
        <boxGeometry args={[13, 0.25, 0.25]} />
        <meshStandardMaterial
          color="#333"
          emissive="#ffdd00"
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* ── Panneaux kilométriques à 100m, 200m et 300m
           Côté gauche = couleur A (cyan), côté droit = couleur B (orange) */}
      {[100, 200, 300].map((d) => (
        <group key={d}>
          <mesh position={[-6.2, 0.5, d]}>
            <boxGeometry args={[0.15, 1, 0.08]} />
            <meshStandardMaterial
              color="#222"
              emissive="#00f0ff"
              emissiveIntensity={0.2}
            />
          </mesh>
          <mesh position={[6.2, 0.5, d]}>
            <boxGeometry args={[0.15, 1, 0.08]} />
            <meshStandardMaterial
              color="#222"
              emissive="#ff6a00"
              emissiveIntensity={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* ── Éclairages ponctuels au départ et à l'arrivée
           Simulent des projecteurs de stade pour éclairer les voitures */}
      <pointLight
        position={[0, 12, 0]}
        intensity={6}
        distance={40}
        color="#ffeedd"
        decay={2}
      />
      <pointLight
        position={[0, 12, RACE_DIST]}
        intensity={10}
        distance={50}
        color="#ffeedd"
        decay={2}
      />
    </group>
  );
}

/* ═══════════════════════════════════════════════════════
   Inner scene — runs inside <Canvas>
   ═══════════════════════════════════════════════════════ */

function Scene({
  physA,
  physB,
  phaseRef,
  raceTimeRef,
  hudRef,
  onAllStopped,
}: {
  physA: Phys;
  physB: Phys;
  phaseRef: React.MutableRefObject<string>;
  raceTimeRef: React.MutableRefObject<number>;
  hudRef: React.MutableRefObject<HudData>;
  onAllStopped: () => void;
}) {
  const carA = useRef<THREE.Group>(null!);
  const carB = useRef<THREE.Group>(null!);
  const { camera } = useThree(); // accès direct à la caméra Three.js active
  // lookTarget : point de visée actuel de la caméra, interpolé à chaque frame
  const lookTarget = useRef(new THREE.Vector3(0, 1, 10));
  // stoppedFired : verrou one-shot pour déclencher onAllStopped() une seule fois
  const stoppedFired = useRef(false);

  // Réarme le verrou dès qu'on change de véhicules (nouvelles physiques)
  useEffect(() => {
    stoppedFired.current = false;
  }, [physA, physB]);

  // useFrame est appelé par R3F à chaque frame du rendu WebGL (~60 fps).
  // C'est ici que toute la logique temps-réel se passe : physique, positions, caméra.
  useFrame((_, delta) => {
    const phase = phaseRef.current;
    let posA = 0,
      velA = 0,
      posB = 0,
      velB = 0;

    // Avance le chronomètre uniquement pendant la course active
    if (phase === "racing") {
      raceTimeRef.current += delta;
    }

    // Calcule positions et vitesses via le modèle physique
    if (phase === "racing" || phase === "finished") {
      const t = raceTimeRef.current;
      [posA, velA] = sim(t, physA);
      [posB, velB] = sim(t, physB);

      // Les deux voitures sont arrêtées → transition vers l'état "finished"
      if (
        velA <= 0 &&
        velB <= 0 &&
        phase === "racing" &&
        !stoppedFired.current
      ) {
        stoppedFired.current = true;
        onAllStopped();
      }
    }

    // Déplace les groupes Three.js : position.z = avancée sur la piste en mètres
    // (pendant idle/countdown posA=posB=0, les voitures restent à la ligne de départ)
    if (carA.current) carA.current.position.z = posA;
    if (carB.current) carB.current.position.z = posB;

    // Écrit les données de télémétrie dans le ref partagé avec le HUD React
    hudRef.current = { time: raceTimeRef.current, posA, velA, posB, velB };

    // ── Caméra cinématique ──────────────────────────────────────────────
    // La caméra suit la voiture de tête avec un léger décalage latéral.
    // leadZ : position Z du leader (la voiture la plus avancée)
    const leadZ = Math.max(posA, posB);
    const isStatic = phase === "idle" || phase === "countdown";
    // Position cible : vue de 3/4 arrière au départ, puis travelling latéral pendant la course
    const goalPos = isStatic
      ? new THREE.Vector3(-14, 4, -8)
      : new THREE.Vector3(-22, 6, leadZ - 8);
    // Point de visée : légèrement devant les voitures
    const goalLook = isStatic
      ? new THREE.Vector3(0, 1, 10)
      : new THREE.Vector3(0, 0.5, leadZ + 20);

    // lerp(target, 0.04) = interpolation douce, donne l'effet de caméra "qui suit" sans saccade
    camera.position.lerp(goalPos, 0.04);
    lookTarget.current.lerp(goalLook, 0.04);
    camera.lookAt(lookTarget.current);
  });

  return (
    <>
      {/* Lumière ambiante sombre — teinte légèrement bleue pour l'ambiance nocturne */}
      <ambientLight color="#0e0e1a" intensity={0.6} />
      {/* Source directionnelle : simule un éclairage de stade haut à droite */}
      <directionalLight position={[20, 30, 10]} intensity={0.35} />
      {/* Brouillard exponentiel : cache le bout de la piste et donne de la profondeur */}
      <fog attach="fog" args={["#06060c", 40, 350]} />

      <Track />

      {/* Voiture A — placée sur la voie gauche (X=-2.5) */}
      <group ref={carA} position={[-2.5, 0, 0]}>
        <CarModel color="#0099aa" glow="#00f0ff" />
      </group>
      {/* Voiture B — placée sur la voie droite (X=+2.5) */}
      <group ref={carB} position={[2.5, 0, 0]}>
        <CarModel color="#bb5500" glow="#ff6a00" />
      </group>
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   Exported component
   ═══════════════════════════════════════════════════════ */

type Phase = "idle" | "countdown" | "racing" | "finished";

interface Props {
  vehicleA: Vehicle;
  vehicleB: Vehicle;
  nameA: string;
  nameB: string;
}

export function DragStrip3D({ vehicleA, vehicleB, nameA, nameB }: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [countdown, setCountdown] = useState(3);
  const [hud, setHud] = useState<HudData>({
    time: 0,
    posA: 0,
    velA: 0,
    posB: 0,
    velB: 0,
  });

  const phaseRef = useRef<string>("idle");
  const raceTimeRef = useRef(0);
  const hudRef = useRef<HudData>({
    time: 0,
    posA: 0,
    velA: 0,
    posB: 0,
    velB: 0,
  });
  const countdownTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const physA = useMemo(
    () => buildPhys(vehicleA.zeroTo100!, vehicleA.quarterMile!),
    [vehicleA]
  );
  const physB = useMemo(
    () => buildPhys(vehicleB.zeroTo100!, vehicleB.quarterMile!),
    [vehicleB]
  );

  // Keep phaseRef in sync
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // HUD polling (~20 Hz)
  useEffect(() => {
    if (phase !== "racing" && phase !== "finished") return;
    const id = setInterval(() => setHud({ ...hudRef.current }), 50);
    return () => clearInterval(id);
  }, [phase]);

  // Cleanup timers on unmount
  useEffect(
    () => () => countdownTimers.current.forEach(clearTimeout),
    []
  );

  const reset = useCallback(() => {
    countdownTimers.current.forEach(clearTimeout);
    raceTimeRef.current = 0;
    phaseRef.current = "idle";
    hudRef.current = { time: 0, posA: 0, velA: 0, posB: 0, velB: 0 };
    setHud({ time: 0, posA: 0, velA: 0, posB: 0, velB: 0 });
    setPhase("idle");
    setCountdown(3);
  }, []);

  const start = useCallback(() => {
    countdownTimers.current.forEach(clearTimeout);
    raceTimeRef.current = 0;
    phaseRef.current = "countdown";
    setPhase("countdown");
    setCountdown(3);

    countdownTimers.current = [
      setTimeout(() => setCountdown(2), 1000),
      setTimeout(() => setCountdown(1), 2000),
      setTimeout(() => {
        setCountdown(0);
        phaseRef.current = "racing";
        setPhase("racing");
      }, 3000),
    ];
  }, []);

  // Reset race when vehicles change
  useEffect(() => {
    reset();
  }, [vehicleA.id, vehicleB.id, reset]);

  const kmh = (v: number) => Math.round(v * 3.6);
  const fmt = (s: number) => s.toFixed(2);

  const winner =
    physA.tQM < physB.tQM ? nameA : physA.tQM > physB.tQM ? nameB : null;
  const delta = Math.abs(physA.tQM - physB.tQM);

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden border border-dark-border"
      style={{ height: "55vh", minHeight: 380 }}
    >
      {/* ── 3D Canvas ────────────────────────── */}
      <Canvas
        camera={{ position: [-14, 4, -8], fov: 55, near: 0.1, far: 1000 }}
        gl={{ antialias: true }}
      >
        <Scene
          physA={physA}
          physB={physB}
          phaseRef={phaseRef}
          raceTimeRef={raceTimeRef}
          hudRef={hudRef}
          onAllStopped={() => {
            phaseRef.current = "finished";
            setPhase("finished");
          }}
        />
      </Canvas>

      {/* ── HUD Overlay ──────────────────────── */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
        {/* Top row: car stats + timer */}
        <div className="flex justify-between items-start gap-2">
          {/* Vehicle A */}
          <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 border border-neon-cyan/30 min-w-0">
            <div className="text-[10px] sm:text-xs text-neon-cyan font-mono tracking-wider mb-0.5 truncate">
              {nameA}
            </div>
            <div className="text-lg sm:text-2xl font-[family-name:var(--font-display)] text-neon-cyan leading-none">
              {kmh(hud.velA)}{" "}
              <span className="text-[10px] sm:text-xs">km/h</span>
            </div>
            <div className="text-[10px] sm:text-xs text-white/50 font-mono mt-0.5">
              {Math.min(Math.round(hud.posA), RACE_DIST)}m / {RACE_DIST}m
            </div>
          </div>

          {/* Timer */}
          <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10 text-center shrink-0">
            <div className="text-[10px] text-white/40 font-mono">TIME</div>
            <div className="text-lg sm:text-xl font-[family-name:var(--font-display)] text-white leading-none">
              {fmt(hud.time)}s
            </div>
          </div>

          {/* Vehicle B */}
          <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 border border-neon-orange/30 text-right min-w-0">
            <div className="text-[10px] sm:text-xs text-neon-orange font-mono tracking-wider mb-0.5 truncate">
              {nameB}
            </div>
            <div className="text-lg sm:text-2xl font-[family-name:var(--font-display)] text-neon-orange leading-none">
              {kmh(hud.velB)}{" "}
              <span className="text-[10px] sm:text-xs">km/h</span>
            </div>
            <div className="text-[10px] sm:text-xs text-white/50 font-mono mt-0.5">
              {Math.min(Math.round(hud.posB), RACE_DIST)}m / {RACE_DIST}m
            </div>
          </div>
        </div>

        {/* Center: countdown */}
        {phase === "countdown" && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-7xl sm:text-8xl font-[family-name:var(--font-display)] neon-text-cyan animate-pulse">
              {countdown > 0 ? countdown : "GO!"}
            </div>
          </div>
        )}

        {/* Spacer when not countdown */}
        {phase !== "countdown" && <div className="flex-1" />}

        {/* Bottom: controls */}
        <div className="flex justify-center">
          {phase === "idle" && (
            <button
              onClick={start}
              className="pointer-events-auto font-[family-name:var(--font-display)] text-base sm:text-lg px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg bg-neon-green/20 border border-neon-green/50 text-neon-green hover:bg-neon-green/30 transition-all tracking-widest cursor-pointer"
              style={{
                boxShadow:
                  "0 0 10px rgba(0,255,136,0.3), 0 0 30px rgba(0,255,136,0.1)",
              }}
            >
              ▶ START
            </button>
          )}

          {phase === "finished" && (
            <div className="pointer-events-auto text-center">
              <div className="bg-black/70 backdrop-blur-sm rounded-lg px-5 py-3 border border-white/10 mb-3">
                <div className="text-sm font-mono text-neon-cyan">
                  {nameA}:{" "}
                  <span className="text-white font-bold">
                    {fmt(physA.tQM)}s
                  </span>
                </div>
                <div className="text-sm font-mono text-neon-orange">
                  {nameB}:{" "}
                  <span className="text-white font-bold">
                    {fmt(physB.tQM)}s
                  </span>
                </div>
                {winner && (
                  <div className="text-xs text-neon-green mt-1.5 font-mono">
                    🏆 {winner} gagne par {fmt(delta)}s
                  </div>
                )}
              </div>
              <button
                onClick={reset}
                className="font-[family-name:var(--font-display)] text-sm px-6 py-2 rounded-lg bg-neon-cyan/20 border border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/30 transition-all tracking-widest cursor-pointer"
              >
                ↻ REPLAY
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
