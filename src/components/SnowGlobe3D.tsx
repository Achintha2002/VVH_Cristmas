"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { SceneEffects, useSceneVisibility } from "./SceneEffects";
import { useReducedMotion } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer, Float, Html } from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { X, Hand } from "lucide-react";
import { staffOrnament, type StaffMember, type TeamMember } from "@/data/team";
import { useCommunity } from "./Community";
import { sound } from "@/lib/sound";

// Realistic swirling 3D snow particles constrained inside the glass dome
function SwirlingSnow({ shakeRef }: { shakeRef: React.MutableRefObject<number> }) {
  const count = 420;
  const pointsRef = useRef<THREE.Points>(null);

  const [{ positions, velocities, phases }] = useState(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const ph = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Random point inside sphere of radius 1.82 above snow floor y = -0.85
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = Math.cbrt(Math.random()) * 1.78;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = Math.max(-0.82, r * Math.cos(phi));
      const z = r * Math.sin(phi) * Math.sin(theta);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      vel[i * 3] = (Math.random() - 0.5) * 0.008;
      vel[i * 3 + 1] = -(0.004 + Math.random() * 0.008);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.008;
      ph[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, velocities: vel, phases: ph };
  });

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const t = clock.getElapsedTime();

    // Decay shake energy smoothly
    shakeRef.current = Math.max(0, shakeRef.current * 0.975);
    const boost = shakeRef.current;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      let x = arr[ix];
      let y = arr[iy];
      let z = arr[iz];

      if (boost > 0.05) {
        // Vortex swirl + upward lift when shaken
        const angle = 0.045 * boost;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const nx = x * cosA - z * sinA;
        const nz = x * sinA + z * cosA;
        x = nx;
        z = nz;
        y += (Math.sin(t * 3 + phases[i]) * 0.015 + 0.012) * boost;
      } else {
        // Gentle winter drift
        x += velocities[ix] + Math.sin(t * 1.2 + phases[i]) * 0.002;
        y += velocities[iy];
        z += velocities[iz] + Math.cos(t * 1.1 + phases[i]) * 0.002;
      }

      // Respawn at top if flake settles on the snow mound
      if (y < -0.85) {
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.random() * 1.35;
        x = Math.cos(angle) * rad;
        z = Math.sin(angle) * rad;
        y = 1.2 + Math.random() * 0.55;
      }

      // Keep inside glass sphere (radius 1.85)
      const distSq = x * x + y * y + z * z;
      if (distSq > 1.84 * 1.84) {
        const scale = 1.82 / Math.sqrt(distSq);
        x *= scale;
        y *= scale;
        z *= scale;
      }

      arr[ix] = x;
      arr[iy] = y;
      arr[iz] = z;
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        color="#F0F9FF"
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// Snow-capped miniature pine tree
function PineTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.24, 12]} />
        <meshStandardMaterial color="#4A2E1B" roughness={0.9} />
      </mesh>
      {/* Bottom Foliage */}
      <mesh position={[0, 0.34, 0]}>
        <coneGeometry args={[0.3, 0.42, 16]} />
        <meshStandardMaterial color="#0F3D2E" roughness={0.8} />
      </mesh>
      {/* Snow Cap 1 */}
      <mesh position={[0, 0.42, 0]}>
        <coneGeometry args={[0.21, 0.2, 16]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.65} />
      </mesh>
      {/* Middle Foliage */}
      <mesh position={[0, 0.56, 0]}>
        <coneGeometry args={[0.22, 0.36, 16]} />
        <meshStandardMaterial color="#14533C" roughness={0.8} />
      </mesh>
      {/* Top Snow-tipped Foliage */}
      <mesh position={[0, 0.75, 0]}>
        <coneGeometry args={[0.14, 0.28, 16]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
      </mesh>
    </group>
  );
}

function GlobeScene({
  members,
  shakeRef,
  isShaking,
  selectedId,
  onSelectMember,
}: {
  members: TeamMember[];
  shakeRef: React.MutableRefObject<number>;
  isShaking: boolean;
  selectedId: string | null;
  onSelectMember: (m: TeamMember) => void;
}) {
  const reduced = useReducedMotion();
  const ornamentPositions = useMemo(() => {
    // Keep ornaments separated on larger teams and always include the chosen person.
    const visible = members.slice(0, 24);
    const selected = members.find(m => m.id === selectedId);
    if (selected && !visible.includes(selected)) visible[23] = selected;
    const rows = Math.ceil(visible.length / 8);
    return visible.map((member, i) => {
      const row = i % rows;
      const count = Math.ceil((visible.length - row) / rows);
      const angle = Math.floor(i / rows) / count * Math.PI * 2 + 1.24 + row * 0.35;
      const y = rows === 1 ? 0.32 : 0.02 + row * 0.52;
      return {
        member,
        position: [Math.cos(angle) * 1.18, y, Math.sin(angle) * 1.18] as [number, number, number],
      };
    });
  }, [members, selectedId]);

  return (
    <>
      {/* Studio Environment for Realistic Glass Reflections */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 5, -2]} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={2.2} color="#00F0FF" position={[-5, 2, 2]} scale={[4, 6, 1]} />
          <Lightformer form="rect" intensity={2.0} color="#FFB800" position={[5, 1, 2]} scale={[4, 6, 1]} />
        </group>
      </Environment>

      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 4]} intensity={1.8} color="#FFFFFF" />
      <pointLight position={[0, 1.2, 0]} intensity={1.5} color="#FFE4B5" distance={4} />
      <pointLight position={[-2.5, 0.5, 2.5]} intensity={1.2} color="#00F0FF" />

      {/* Snowy Terrain Mound Inside Globe */}
      <group position={[0, -0.92, 0]}>
        <mesh scale={[1, 0.42, 1]}>
          <sphereGeometry args={[1.82, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#EEF6FF" roughness={0.85} metalness={0.05} />
        </mesh>
        {/* Soft snow base cap underneath */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.81, 48]} />
          <meshStandardMaterial color="#DCE8F5" roughness={0.9} />
        </mesh>
      </group>

      {/* Miniature Pine Trees */}
      <PineTree position={[-0.95, -0.82, -0.45]} scale={0.9} />
      <PineTree position={[0.92, -0.82, -0.5]} scale={0.85} />
      <PineTree position={[-0.65, -0.84, 0.78]} scale={0.72} />
      <PineTree position={[0.72, -0.84, 0.72]} scale={0.76} />

      {/* Centerpiece: Golden VVH Star Tree */}
      <group position={[0, -0.78, 0]}>
        <PineTree position={[0, 0, 0]} scale={1.38} />
        <Float speed={2.5} rotationIntensity={0.6} floatIntensity={0.15}>
          <mesh position={[0, 1.28, 0]}>
            <octahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial
              color="#FFD700"
              emissive="#FFB800"
              emissiveIntensity={1.4}
              roughness={0.15}
              metalness={0.9}
            />
          </mesh>
        </Float>
      </group>

      {/* Glossy Team Member Christmas Baubles */}
      {ornamentPositions.map(({ member, position }) => {
        const isSelected = selectedId === member.id;
        return (
          <Float key={member.id} speed={1.6} floatIntensity={0.18}>
            <group position={position}>
              {/* Gold Ornament Cap */}
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.045, 0.055, 0.06, 16]} />
                <meshStandardMaterial color="#FBBF24" metalness={0.9} roughness={0.2} />
              </mesh>
              {/* Bauble Sphere */}
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMember(member);
                }}
              >
                <sphereGeometry args={[isSelected ? 0.2 : 0.165, 32, 32]} />
                <meshPhysicalMaterial
                  color={member.accentColor}
                  emissive={member.accentColor}
                  emissiveIntensity={isSelected ? 0.7 : 0.22}
                  roughness={0.12}
                  metalness={0.65}
                  clearcoat={1}
                />
              </mesh>
              {isSelected && <Html position={[0, 0.4, 0]} center zIndexRange={[12, 0]}>
                <button
                  type="button"
                  onClick={() => onSelectMember(member)}
                  className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-md transition hover:scale-110 cursor-pointer ${
                    isSelected
                      ? "border-[#00F0FF] bg-[#00F0FF]/25 text-white"
                      : "border-white/25 bg-[#07090E]/85 text-slate-100 hover:border-[#00F0FF]"
                  }`}
                >
                  {member.initials}
                </button>
              </Html>}
            </group>
          </Float>
        );
      })}

      {/* Swirling 3D Snowflakes */}
      <SwirlingSnow shakeRef={shakeRef} />

      {/* Realistic Glass Dome */}
      <mesh>
        <sphereGeometry args={[2.04, 64, 64]} />
        <meshPhysicalMaterial
          color="#E6F7FF"
          transparent
          opacity={0.11}
          roughness={0.03}
          metalness={0.05}
          ior={1.5}
          reflectivity={0.95}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={0.85}
          depthWrite={false}
        />
      </mesh>

      {/* Luxury Turned-Wood & Brushed-Gold Pedestal Base */}
      <group position={[0, -1.96, 0]}>
        {/* Gold Collar Ring */}
        <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.52, 0.045, 20, 64]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Upper Base Tier */}
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[1.52, 1.68, 0.34, 64]} />
          <meshStandardMaterial color="#1A1310" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* Lower Base Tier */}
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[1.7, 1.84, 0.24, 64]} />
          <meshStandardMaterial color="#110C0A" roughness={0.42} metalness={0.35} />
        </mesh>
        {/* Subtle Cyan Rim Accent */}
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.69, 0.02, 16, 64]} />
          <meshStandardMaterial color="#00F0FF" emissive="#00F0FF" emissiveIntensity={1.1} />
        </mesh>
        {/* Engraved-Style Front Plaque */}
        <Html position={[0, 0.06, 1.63]} center distanceFactor={6.5} occlude zIndexRange={[12, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-[#F59E0B]/60 bg-[#140E0A]/95 px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#FBBF24] shadow-lg">
            VVH SOLUTIONS • 2027
          </div>
        </Html>
      </group>

      <SceneEffects distance={7.75} bright={isShaking} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.85}
        autoRotate={!reduced}
        autoRotateSpeed={isShaking ? 4.5 : 0.65}
      />
    </>
  );
}

export function SnowGlobe3D({ member }: { member: StaffMember }) {
  const { ref, visible, ready } = useSceneVisibility();
  const [isShaking, setIsShaking] = useState(false);
  const staff = useCommunity()?.staff;
  const members = useMemo(() => (staff?.length ? staff : [member]).map(staffOrnament), [staff, member]);
  const [selectedId, setSelectedId] = useState<string | null>(member.id);
  const selectedMember = members.find(m => m.id === selectedId);
  const shakeRef = useRef(0);

  const triggerShake = () => {
    sound.playSnowChime();
    shakeRef.current = 1.6;
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 2600);
  };

  useEffect(() => {


    let lastAccel = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const total = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (Math.abs(total - lastAccel) > 18) {
        triggerShake();
      }
      lastAccel = total;
    };

    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, []);

  const handleSelect = (member: TeamMember) => {
    sound.playKey();
    setSelectedId(member.id);
  };

  return (
    <section id="act-3" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Interactive 3D Keepsake
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          The Team <span className="gold-gradient-text italic">Snow-Globe</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          Shake the globe and pick an ornament or a staff name for a holiday greeting.
        </p>
      </div>

      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* 3D Canvas Container */}
        <div ref={ref} className="luxury-card gold-hairline relative h-[440px] overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_50%_40%,rgba(212,175,55,0.06),rgba(8,9,12,0.95)_70%)] lg:col-span-7">
          {ready ? (
            <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.5]} camera={{ position: [0, 0.35, 5.75], fov: 44 }}>
              <GlobeScene
                members={members}
                shakeRef={shakeRef}
                isShaking={isShaking}
                selectedId={selectedMember?.id ?? null}
                onSelectMember={handleSelect}
              />
            </Canvas>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">
              Preparing 3D Snow-Globe...
            </div>
          )}

          <button
            type="button"
            onClick={triggerShake}
            className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#08090C]/85 px-4 py-2 text-xs font-medium text-[#F3E5AB] backdrop-blur transition hover:border-[#F3E5AB] hover:bg-[#D4AF37]/15 active:scale-95 cursor-pointer"
          >
            <Hand className="h-3.5 w-3.5 text-[#D4AF37]" />
            {isShaking ? "Swirling Snow" : "Shake Globe"}
          </button>
        </div>

        {/* Team Member Wish Card + Quick Selector */}
        <div className="space-y-5 lg:col-span-5">
          <AnimatePresence mode="wait">
            {selectedMember && (
              <motion.div
                key={selectedMember.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="luxury-card gold-hairline relative rounded-3xl p-7 [overflow-wrap:anywhere]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close wish card"
                  className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-500 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 font-serif text-lg font-semibold text-[#F3E5AB]">
                    {selectedMember.initials}
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-white">
                      {selectedMember.name}
                    </h3>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                      {selectedMember.role}
                    </p>
                  </div>
                </div>

                <blockquote className="mt-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm italic leading-relaxed text-zinc-300">
                  Merry Christmas, {selectedMember.name}! Wishing you a joyful 2027 with the VVH team.
                </blockquote>

              </motion.div>
            )}
          </AnimatePresence>

          {/* Ornament Quick Selector */}
          <div className="luxury-card rounded-2xl p-4">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Staff directory · {members.length}
            </p>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const active = selectedMember?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(m)}
                    aria-pressed={active}
                    className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F3E5AB]"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="[overflow-wrap:anywhere]">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
