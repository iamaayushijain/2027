import { CircleDot, Images, ListChecks, Sparkles } from "lucide-react";

/** The four sections of the app, in sidebar order. `key` is the "g then …" shortcut. */
export const NAV = [
  { href: "/wheel", label: "Wheel of life", short: "Wheel", icon: CircleDot, key: "w" },
  { href: "/vision", label: "Vision board", short: "Vision", icon: Images, key: "v" },
  { href: "/rituals", label: "Daily rituals", short: "Rituals", icon: ListChecks, key: "r" },
  { href: "/dreams", label: "What I want", short: "Dreams", icon: Sparkles, key: "d" },
];
