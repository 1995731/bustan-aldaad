import { project, trees, rubricRequired } from "../content/project.js";

const key = "bustan-progress-v1";
const ids = Object.keys(trees);
const maps = ["mastery", "assessed", "practice", "routes", "games", "activityStars", "stages", "visits", "formative", "history", "drafts", "selfChecks"];
export const preferenceDefaults = Object.freeze({ volume:1, muted:false, reduced:false, fontSize:100, theme:"light" });
const empty = () => ({
  ...Object.fromEntries(maps.map(name => [name, {}])),
  version: 2, profile: null, diagnostic: null, assessment: null, certificate: null,
  writing: "", current: "", ...preferenceDefaults,
});
const record = value => value && typeof value === "object" && !Array.isArray(value);
export const isScore = n => Number.isFinite(n) && n >= 0 && n <= 100;
export const track = n => !isScore(n) ? null : n < project.basic ? 0 : n < project.mastery ? 1 : 2;
export const threshold = project.mastery;
export function restore(raw) {
  const clean = empty();
  if (!record(raw)) return clean;
  for (const name of maps) if (record(raw[name])) clean[name] = raw[name];
  for (const name of ["practice","assessed","games","activityStars","stages"]) {
    clean[name] = Object.fromEntries(Object.entries(clean[name]).filter(([, n]) => isScore(n)));
  }
  for (const name of ["formative","history"]) {
    clean[name] = Object.fromEntries(ids.filter(id => Array.isArray(clean[name][id])).map(id => [id,
      clean[name][id].filter(item => record(item) && isScore(item.score))]));
  }
  clean.drafts = Object.fromEntries(Object.entries(clean.drafts).filter(([id,value])=>
    /^(diagnostic|assessment)-[a-z]+$/.test(id) && record(value)));
  for (const id of ["diagnostic-handwriting","assessment-handwriting"]) {
    if (clean.drafts[id] && !record(clean.drafts[id].ratings)) clean.drafts[id].ratings = {};
  }
  clean.mastery = Object.fromEntries(ids.filter(id=>typeof clean.mastery[id] === "string" &&
    Number.isFinite(Date.parse(clean.mastery[id]))).map(id=>[id,clean.mastery[id]]));
  clean.routes = Object.fromEntries(ids.filter(id => [0,1,2].includes(clean.routes[id])).map(id => [id,clean.routes[id]]));
  clean.profile = record(raw.profile) ? {name: typeof raw.profile.name === "string" ? raw.profile.name.slice(0,32) : "", avatar:raw.profile.avatar} : null;
  for (const name of ["muted","reduced"]) clean[name] = raw[name] === true;
  if (Number.isFinite(raw.volume) && raw.volume >= 0 && raw.volume <= 1) clean.volume = raw.volume;
  if (["light","dark"].includes(raw.theme)) clean.theme = raw.theme;
  if ([90,100,110,120,130].includes(raw.fontSize)) clean.fontSize = raw.fontSize;
  if (typeof raw.writing === "string") clean.writing = raw.writing;
  if (ids.includes(raw.current)) clean.current = raw.current;
  // The previous test showed the listening transcript and used recognition items for handwriting.
  if (raw.version !== 2) {
    for (const name of ["mastery","routes","practice"]) clean[name] = {};
    return clean;
  }
  for (const name of ["assessment","diagnostic"]) {
    if (record(raw[name]?.skills)) {
      const skills = Object.fromEntries(ids.map(id => [id, isScore(raw[name].skills[id]) ? raw[name].skills[id] : null]));
      clean[name] = {...raw[name], skills};
    }
  }
  clean.certificate = typeof raw.certificate === "string" && Number.isFinite(Date.parse(raw.certificate)) ? raw.certificate : null;
  return clean;
}
function load() {
  try {
    return restore(JSON.parse(localStorage.getItem(key)));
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
    if (!document.getElementById("storage-notice")) {
      const notice = document.createElement("p");
      notice.id = "storage-notice";
      notice.setAttribute("role","status");
      notice.textContent = "تعذّر حفظ التقدم في هذا المتصفح. صدّر تقريرك قبل إغلاق الصفحة.";
      document.body.append(notice);
    }
  }
}
export function restart() {
  state = {...empty(), ...Object.fromEntries(Object.keys(preferenceDefaults).map(name=>[name,state[name]]))};
  save();
}
export const arabic = num => new Intl.NumberFormat("ar", { numberingSystem:"arab", maximumFractionDigits:0 }).format(num);
export const medals = () => ids.filter(id => state.mastery[id]).length;
export const stars = () => [...Object.values(state.games), ...Object.values(state.activityStars)].reduce((sum, value) => sum + value, 0);
export const improvement = (before, after) => isScore(before) && isScore(after) ? after - before : null;
export const canCertify = data => ids.every(id => data.mastery[id] && data.assessment?.skills[id] >= threshold);
export function routeFrom(id, score, source) {
  const route = track(score);
  if (route === null) return;
  if (state.routes[id] !== route) {
    (state.history[id] ||= []).push({route, score, source, date:new Date().toISOString()});
  }
  state.routes[id] = route;
}
export function updateCertificate() {
  state.certificate = canCertify(state) ? state.certificate || new Date().toISOString() : null;
}
export function updateMastery(id) {
  const methodScore = state.assessed[id] ?? -1;
  const ready = (state.practice[id] ?? -1) >= threshold &&
    (!rubricRequired.includes(id) || methodScore >= threshold);
  const wasReady = Boolean(state.mastery[id]);
  if (ready) state.mastery[id] ||= new Date().toISOString();
  else delete state.mastery[id];
  updateCertificate();
  save();
  return ready && !wasReady;
}
export function growth(id) {
  if (state.mastery[id]) return ["fruit","مثمرة"];
  if (Object.hasOwn(state.practice,id)) return ["bloom","مزهرة"];
  if (state.visits[id]) return ["sprout","بدأت بالنمو"];
  return ["seed","تحتاج إلى العناية"];
}
