export interface WrappedStat {
  id: string;
  badge: string;
  value: number;
  suffix: string;
  label: string;
  subtext: string;
  gradient: string;
  accent: string;
  emoji: string;
}

export const WRAPPED_STATS: WrappedStat[] = [
  {
    id: "coffee",
    badge: "TEAM FUEL 2026",
    value: 4280,
    suffix: "+",
    label: "Cups of Coffee & Tea",
    subtext: "Fueling standups, sprint reviews, and those intense 4 PM brainstorms.",
    gradient: "from-[#FFB800]/20 via-[#FF4D00]/10 to-transparent",
    accent: "#FFB800",
    emoji: "☕",
  },
  {
    id: "bugs",
    badge: "MIDNIGHT HEROICS",
    value: 890,
    suffix: "",
    label: "Bugs Squashed Before 2 AM",
    subtext: "Zero Grinches survived our team's code reviews and teamwork.",
    gradient: "from-[#00F0FF]/20 via-[#00E5A3]/10 to-transparent",
    accent: "#00F0FF",
    emoji: "🐛",
  },
  {
    id: "friday",
    badge: "TEAM LEGEND STATUS",
    value: 52,
    suffix: "/52",
    label: "Friday Deploys Survived",
    subtext: "\"It works on my machine\" turned into \"It works everywhere!\" — pure team skill.",
    gradient: "from-[#00E5A3]/20 via-[#00F0FF]/10 to-transparent",
    accent: "#00E5A3",
    emoji: "🚀",
  },
  {
    id: "crew",
    badge: "VVH FAMILY SPIRIT",
    value: 100,
    suffix: "%",
    label: "Unstoppable Team Vibes",
    subtext: "Thank you VVH Crew for making 2026 unforgettable. Ready to level up in 2027!",
    gradient: "from-[#FF4D00]/20 via-[#FFB800]/10 to-transparent",
    accent: "#FF4D00",
    emoji: "🎄",
  },
];
