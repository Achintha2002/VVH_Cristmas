"use client";

import { useState, useMemo } from "react";
import { SceneLabel } from "./SceneLabel";
import { SceneEffects, useSceneVisibility } from "./SceneEffects";
import { useReducedMotion } from "framer-motion";
import { Canvas } from "@react-three/fiber";
import { Shape } from "three";
import { Billboard, OrbitControls, Environment, Lightformer, Sparkles } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Sparkles as SparklesIcon, Wine, Plus } from "lucide-react";
import { staffMembers, type StaffMember } from "@/data/team";
import { cleanName, nameKeyFor } from "@/data/names";
import { useVisitorName } from "./StaffWelcome";
import type { TreeOrnament } from "@/app/api/community/route";
import { useCommunity, postCommunity } from "./Community";
import { sound } from "@/lib/sound";

const ORNAMENT_STYLES: {
  id: TreeOrnament["style"];
  label: string;
  bg: string;
}[] = [
  { id: "gold", label: "Champagne Gold", bg: "#F3E5AB" },
  { id: "ruby", label: "Velvet Ruby", bg: "#E11D48" },
  { id: "emerald", label: "Pine Emerald", bg: "#10B981" },
  { id: "diamond", label: "Ice Diamond", bg: "#BAE6FD" },
];

const star = new Shape();
for (let i = 0; i < 10; i++) {
  const angle = i * Math.PI / 5;
  const radius = i % 2 ? 0.1 : 0.23;
  if (!i) star.moveTo(0, radius);
  else star.lineTo(Math.sin(angle) * radius, Math.cos(angle) * radius);
}
star.closePath();

function TreeScene3D({
  ornaments,
  selectedId,
  litUp,
  onSelect,
}: {
  ornaments: TreeOrnament[];
  selectedId: string | null;
  litUp: boolean;
  onSelect: (o: TreeOrnament) => void;
}) {
  const reduced = useReducedMotion();
  // Match the outer edge of the three overlapping cones, including their vertical offset.
  const positionedOrnaments = useMemo(() => {
    return ornaments.map((orn) => {
      const h = 1.13 - Math.min(1, Math.max(0, (orn.y - 24) / 52)) * 2.25;
      const y3d = h - 0.25;
      const radius = 0.09 + Math.max(
        h >= 0.325 ? (1.375 - h) * 0.7 / 1.05 : 0,
        h >= -0.445 ? (0.805 - h) * 1.05 / 1.25 : 0,
        (0.125 - h) * 1.38 / 1.35
      );
      const angle = Array.from(orn.id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 0) * 2.39996;
      return {
        orn,
        pos: [Math.cos(angle) * radius, y3d, Math.sin(angle) * radius] as [number, number, number],
      };
    });
  }, [ornaments]);

  return (
    <>
      <color attach="background" args={["#0d1015"]} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="rect" intensity={2.5} color="#ffffff" position={[0, 5, -2]} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={2.2} color="#F3E5AB" position={[-4, 2, 3]} scale={[4, 6, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#D4AF37" position={[4, 0, 2]} scale={[4, 5, 1]} />
        </group>
      </Environment>

      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 4]} intensity={1.4} color="#FFFBEB" />
      <pointLight position={[0, 2.0, 0]} intensity={litUp ? 1.5 : 0.85} color="#F3E5AB" />

      {/* 3D Architectural Evergreen Tree */}
      <group position={[0, -0.25, 0]}>
        {/* Trunk & Pedestal */}
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[0.18, 0.24, 0.55, 24]} />
          <meshStandardMaterial color="#24160E" roughness={0.85} />
        </mesh>
        <mesh position={[0, -1.55, 0]}>
          <cylinderGeometry args={[0.95, 1.1, 0.18, 48]} />
          <meshStandardMaterial color="#101218" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Bottom Tier */}
        <mesh position={[0, -0.55, 0]}>
          <coneGeometry args={[1.38, 1.35, 32]} />
          <meshStandardMaterial color="#0A291F" roughness={0.75} metalness={0.1} />
        </mesh>
        {/* Middle Tier */}
        <mesh position={[0, 0.18, 0]}>
          <coneGeometry args={[1.05, 1.25, 32]} />
          <meshStandardMaterial color="#0E382B" roughness={0.7} metalness={0.12} />
        </mesh>
        {/* Top Tier */}
        <mesh position={[0, 0.85, 0]}>
          <coneGeometry args={[0.7, 1.05, 32]} />
          <meshStandardMaterial color="#134636" roughness={0.65} metalness={0.15} />
        </mesh>

        {[[1.14, -0.95, 24], [0.9, -0.22, 18], [0.65, 0.45, 12]].map(([radius, height, bulbs]) => (
          <group key={height} position={[0, height, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[radius, 0.009, 8, 64]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.8} roughness={0.3} />
            </mesh>
            {Array.from({ length: bulbs }, (_, i) => {
              const angle = i * 2 * Math.PI / bulbs;
              return (
                <mesh key={i} position={[radius * Math.cos(angle), 0, radius * Math.sin(angle)]}>
                  <sphereGeometry args={[0.023, 8, 6]} />
                  <meshStandardMaterial emissive={i % 3 ? "#ffc562" : "#fff3cc"} emissiveIntensity={litUp ? 2.25 : 1.25} />
                </mesh>
              );
            })}
          </group>
        ))}

        <Billboard position={[0, 1.57, 0]}>
          <mesh>
            <extrudeGeometry args={[star, { depth: 0.04, bevelSize: 0.012, bevelThickness: 0.014 }]} />
            <meshStandardMaterial
              color="#F3E5AB"
              emissive="#D4AF37"
              emissiveIntensity={litUp ? 1.65 : 0.95}
              metalness={0.9}
              roughness={0.15}
            />
          </mesh>
        </Billboard>
      </group>

      {/* 3D Team Member Bauble Ornaments */}
      {positionedOrnaments.map(({ orn, pos }) => {
        const st = ORNAMENT_STYLES.find((s) => s.id === orn.style) || ORNAMENT_STYLES[0];
        const isSelected = selectedId === orn.id;
        return (
          <group key={orn.id} position={pos}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                if (e.delta > 5) return;
                onSelect(orn);
              }}
            >
              <sphereGeometry args={[isSelected ? 0.145 : 0.115, 24, 24]} />
              <meshPhysicalMaterial
                color={st.bg}
                emissive={st.bg}
                emissiveIntensity={litUp || isSelected ? 0.5 : 0.22}
                metalness={0.75}
                roughness={0.12}
                clearcoat={1}
              />
            </mesh>
            {isSelected && <SceneLabel text={orn.author} position={[0, 0.26, 0]} />}
          </group>
        );
      })}

      <Sparkles
        count={litUp ? 78 : 45}
        scale={3.8}
        size={litUp ? 2.1 : 1.45}
        speed={litUp ? 1.4 : 0.35}
        color="#F3E5AB"
      />

      <SceneEffects subtle distance={5.6} bright={litUp} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3.5}
        maxPolarAngle={Math.PI / 1.85}
        autoRotate={!reduced}
        autoRotateSpeed={litUp ? 2.5 : 0.55}
      />
    </>
  );
}

export function TeamChristmasTree({ member }: { member?: StaffMember }) {
  const { ref, visible, ready } = useSceneVisibility();
  const store = useCommunity();
  const ornaments = store?.ornaments ?? [];
  const cheers = store?.cheers ?? 12;
  const visitor = useVisitorName();
  const [adding, setAdding] = useState(!member);
  const [entered, setEntered] = useState(member ? "" : visitor);
  const name = cleanName(entered);
  const match = adding ? ornaments.find(o => nameKeyFor(o.author) === nameKeyFor(name)) : undefined;
  const taken = !!match && !match.id.startsWith("guest-");
  const own = adding ? (taken ? undefined : match) : ornaments.find(o => o.id === member?.id);
  const [selectedId, setSelectedId] = useState(member?.id ?? staffMembers[0].id);
  const selected = ornaments.find(o => o.id === selectedId) ?? own;
  const [error, setError] = useState("");
  const [litUp, setLitUp] = useState(false);

  const [draftNote, setNote] = useState<string | null>(null);
  const [draftStyle, setStyle] = useState<TreeOrnament["style"] | null>(null);
  const note = draftNote ?? own?.note ?? "";
  const style = draftStyle ?? own?.style ?? "gold";
  const [submitting, setSubmitting] = useState(false);

  const handleHangOrnament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || taken || (!own && !name)) return;
    setSubmitting(true);
    setError("");
    try {
      const updated = await postCommunity({
        type: "ornament", ...(own ? { memberId: own.id } : { name }), note, style,
      });
      const saved = own ?? updated.ornaments.find(o => o.author === name);
      if (saved) setSelectedId(saved.id);
      sound.playCompileSuccess();
      setNote(null);
      setStyle(null);
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t save your ornament. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLightUp = () => {
    setLitUp(true);
    sound.playUnlockVictory();
    confetti({
      particleCount: 95,
      spread: 90,
      origin: { y: 0.55 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF", "#10B981"],
    });
    window.setTimeout(() => setLitUp(false), 3800);
  };

  const handleCheers = async () => {
    setError("");
    try {
      await postCommunity({ type: "cheers" });
    } catch {
      setError("Couldn’t send your cheer. Please retry.");
      return;
    }
    sound.playSnowChime();
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.7 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
    });
  };

  return (
    <section id="team-tree" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Collaborative 3D Experience • Live Sync
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          The Shared <span className="gold-gradient-text italic">3D Christmas Tree</span>
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
          Rotate the tree and choose a staff ornament to read a holiday wish.
        </p>
      </div>

      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Left: Interactive 3D WebGL Tree */}
        <div className="luxury-card gold-hairline relative flex flex-col items-center justify-center overflow-hidden rounded-3xl p-3 sm:p-6 lg:col-span-7">
          <div ref={ref} className="scene-window w-full overflow-hidden rounded-2xl">
            {ready ? (
              <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.5]} camera={{ position: [0, 0.4, 4.9], fov: 44 }}>
                <TreeScene3D
                  ornaments={ornaments}
                  selectedId={selected?.id ?? null}
                  litUp={litUp}
                  onSelect={(o) => {
                    sound.playKey();
                    setSelectedId(o.id);
                  }}
                />
              </Canvas>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                Preparing 3D Christmas Tree...
              </div>
            )}
          </div>

          <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-2 [&>button]:justify-center max-sm:[&>button]:w-full">
            <button
              type="button"
              onClick={handleLightUp}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F3E5AB] transition hover:bg-[#D4AF37]/25 cursor-pointer"
            >
              <SparklesIcon className="h-3.5 w-3.5 text-[#D4AF37]" />
              Illuminate Tree ({ornaments.length})
            </button>

            <button
              type="button"
              onClick={handleCheers}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#D4AF37]/50 hover:text-[#F3E5AB] cursor-pointer"
            >
              <Wine className="h-3.5 w-3.5 text-[#D4AF37]" />
              Toast to 2027 ({cheers})
            </button>
          </div>
        </div>

        {/* Right: Hang Your Ornament Form + Selected Ornament Card */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <select aria-label="Read an ornament" value={selected?.id ?? ""}
            className="w-full max-w-full rounded-full sm:w-auto border border-white/15 bg-[#101218] px-4 py-2 text-xs text-[#F3E5AB]"
            onChange={e => setSelectedId(e.target.value)}>
            {ornaments.map(o => <option key={o.id} value={o.id}>{o.author} · {o.style}</option>)}
          </select>
          {error && <p role="alert">{error}</p>}
          <AnimatePresence mode="wait">
            {selected && (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="luxury-card gold-hairline rounded-3xl p-6 [overflow-wrap:anywhere]"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                  {staffMembers.find(person => person.id === selected.id)?.role ?? "Staff Member"}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                  {selected.author}
                </h3>
                <p className="mt-2 text-sm italic leading-relaxed text-zinc-300">
                  {selected.note ? `“${selected.note}”` : "Merry Christmas & Happy 2027!"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {store && (
            <form onSubmit={handleHangOrnament} className="luxury-card rounded-3xl p-6 space-y-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                Personalise Your Ornament
              </p>

              {member && <button type="button" disabled={submitting}
                className="cursor-pointer text-sm text-[#F3E5AB] underline underline-offset-4"
                onClick={() => {
                  setAdding(!adding);
                  setError("");
                  setNote(null);
                  setStyle(null);
                }}>
                {adding ? "Use my staff name" : "Name not listed? Add a name"}
              </button>}
              <input
                type="text"
                value={adding ? entered : member?.name}
                aria-label="Your staff name"
                readOnly={!adding}
                required
                disabled={submitting}
                onChange={event => {
                  setEntered(event.target.value);
                  setError("");
                }}
                placeholder="Enter your name"
                maxLength={40}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#D4AF37]/60"
              />
              {adding && <p className="text-xs leading-5 text-[#F3E5AB]">
                {taken ? "That staff name is already on the tree. Try adding your surname."
                  : own ? "Staff Member · Edit this ornament in the browser where you added it."
                  : "Staff Member · Your name and wish will be public. Use this browser to edit your ornament later."}
              </p>}

              <input
                type="text"
                disabled={submitting}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Short 2027 wish for the tree..."
                maxLength={100}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#D4AF37]/60"
              />

              <div className="flex flex-wrap gap-2">
                {ORNAMENT_STYLES.map((s) => (
                  <button
                    key={s.id}
                    disabled={submitting}
                    type="button"
                    onClick={() => {
                      sound.playKey();
                      setStyle(s.id);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition cursor-pointer ${
                      style === s.id
                        ? "border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#F3E5AB]"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: s.bg }}
                    />
                    {s.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting || taken || (!own && !name)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/20 px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F3E5AB] transition hover:bg-[#D4AF37]/30 disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-[#D4AF37]" />
                {submitting ? "Saving..." : own ? "Save ornament" : "Add ornament"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
