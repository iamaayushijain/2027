/** Words for onboarding: the intro, letter starters, and gentle encouragement. */

export const INTRO_LINES = ["2027 is a blank page.", "Before you fill it, let's slow down.", "What do you really want?", "Let's write it together."];

/** Tappable first lines for the letter, one for each thing it should cover. */
export const LETTER_STARTERS = [
  "By the end of 2027, I desperately want to…",
  "The person I want to have become is someone who…",
  "This matters so much to me because…",
];

/** Shown for a moment after a step is done. */
export const CHEERS = ["Beautiful 🌷", "Love that ✨", "Sealed with love 💌", "That's a real one 🌱", "Your future self says thanks 🙌"];

/** How a 1–10 satisfaction score feels, for the wheel rating step. */
export function scoreWord(score: number | null | undefined) {
  if (score == null) return "Tap or drag to score";
  if (score <= 3) return "Struggling";
  if (score <= 5) return "Getting by";
  if (score <= 7) return "Pretty good";
  if (score <= 9) return "Thriving";
  return "Couldn't be better";
}
