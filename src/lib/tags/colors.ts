export const PRESET_TAG_COLORS = [
  "#00aeef",
  "#163356",
  "#1e4976",
  "#0284c7",
  "#4CAF50",
  "#E91E63",
  "#9C27B0",
  "#FF5722",
];

export function pickTagColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PRESET_TAG_COLORS[Math.abs(hash) % PRESET_TAG_COLORS.length];
}
