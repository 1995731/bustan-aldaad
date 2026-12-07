const key = "bustan-progress-v1";
const empty = () => ({
  profile: null, diagnostic: null, mastery: {}, assessed: {}, practice: {}, routes: {},
  games: {}, activityStars: {}, assessment: null, certificate: null, writing: "", volume: 1, muted: false, reduced: false,
});
function load() {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(key)) };
  } catch {
    return empty();
  }
}
export let state = load();
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    document.documentElement.dataset.storageUnavailable = "";
  }
}
export function restart() {
  const { volume, muted, reduced } = state;
  state = { ...empty(), volume, muted, reduced };
  save();
}
export const threshold = 80;
export const track = percent => percent < 60 ? 0 : percent < 80 ? 1 : 2;
export const arabic = num => new Intl.NumberFormat("ar", { numberingSystem: "arab", maximumFractionDigits: 0 }).format(num);
export const medals = () => Object.keys(state.mastery).length;
export const stars = () => [...Object.values(state.games), ...Object.values(state.activityStars)].reduce((sum, value) => sum + value, 0);
export function updateMastery(id) {
  if ((state.practice[id] ?? -1) < threshold) return false;
  if (["reading", "handwriting", "expression"].includes(id) && (state.assessed[id] ?? 0) < threshold) return false;
  if (state.mastery[id]) return false;
  state.mastery[id] = new Date().toISOString();
  save();
  return true;
}
