"use client";

import { useState, useEffect } from "react";
import { staffMembers } from "@/data/team";
import { useVisitorName } from "@/components/StaffWelcome";
import { CommunityProvider } from "@/components/Community";
import { ChristmasCard } from "@/components/ChristmasCard";
import { PartyPoll } from "@/components/PartyPoll";
import { Navbar } from "@/components/Navbar";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SnowOverlay } from "@/components/SnowOverlay";
import { CompanyWish } from "@/components/CompanyWish";
import { VvhWrapped } from "@/components/VvhWrapped";
import { SnowGlobe3D } from "@/components/SnowGlobe3D";
import { TeamChristmasTree } from "@/components/TeamChristmasTree";
import { TeamAwardsAndWall } from "@/components/TeamAwardsAndWall";
import { FortuneOracle } from "@/components/FortuneOracle";
import { ChristmasPhotoStudio } from "@/components/ChristmasPhotoStudio";
import { DebugGrinchGame } from "@/components/DebugGrinchGame";
import { sound } from "@/lib/sound";

function HolidayExperience() {
  const memberName = useVisitorName();
  const member = staffMembers.find(person => person.name.toLowerCase() === memberName.toLowerCase());
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(() => sound.muted);

  useEffect(() => {
    sound.setMuted(muted);
    if (!muted) sound.startAmbientMusic();
    return () => sound.stopAmbientMusic();
  }, [muted]);

  return (
    <div className="luxury-canvas relative min-h-screen">
      <ScrollProgress active={active} setActive={setActive} />
      <SnowOverlay intense />

      <Navbar
        active={active}
        muted={muted}
        onToggleMute={() => setMuted(current => !current)}
        memberName={memberName}
      />

      <main className="relative z-10">
        <CompanyWish memberName={memberName} />
        <PartyPoll memberName={memberName} />
        <ChristmasCard memberName={memberName} />
        <VvhWrapped />
        <SnowGlobe3D member={member} />
        <TeamChristmasTree member={member} />
        <TeamAwardsAndWall memberName={memberName} />
        <FortuneOracle />
        <ChristmasPhotoStudio memberName={memberName} />
        <DebugGrinchGame memberName={memberName} />
      </main>

      <footer className="relative z-10 border-t border-white/[0.07] bg-black/50 py-10 text-center text-xs text-zinc-500">
        <p className="font-serif text-base font-medium text-white">
          VVH Solutions — <span className="gold-gradient-text italic">Innovate. Design. Inspire.</span>
        </p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
          Merry Christmas &amp; Happy New Year 2027
        </p>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return <CommunityProvider><HolidayExperience /></CommunityProvider>;
}
