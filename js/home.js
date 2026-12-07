import { skills } from "../content/activities.js";
import { state, save } from "./progress.js";
import { node, img, player, stopAudio } from "./widgets.js";

document.querySelector(".hero-copy .unit").after(player("welcome"));
document.querySelector("#orchard .section-head").append(player("map"));
const map = document.querySelector("#orchard .wrap");
if (state.profile?.name) {
  const avatar = Object.hasOwn(skills,state.profile.avatar) ? state.profile.avatar : "reading";
  map.querySelector(".section-head h2").after(node("p",{class:"map-greeting"},img("stations/"+avatar+"-tree.webp"),
    "أَهْلًا بِكَ، ",node("bdi",{},state.profile.name)));
}
const mobile = node("details", { class:"map-list" },
  node("summary", {}, "قَائِمَةُ الْمَحَطَّاتِ وَالثِّمَارِ"),
  node("ul", {}, Object.entries(skills).map(([id, skill]) =>
    node("li", {}, img("rewards/" + id + ".webp"),
      node("a", { href:"sections.html#" + id }, skill.title + " — " + skill.fruit),
      node("strong", {}, state.mastery[id] ? "مُكْتَمِلَةٌ" : "قَيْدُ التَّعَلُّمِ")))));
map.append(mobile);
const container = document.querySelector(".trail");
for (const anchor of container.querySelectorAll("a")) {
  const id = anchor.hash.slice(1);
  anchor.setAttribute("aria-label", skills[id].title+"، "+skills[id].fruit+"، "+(state.mastery[id] ? "مُكْتَمِلَةٌ" : "قَيْدُ التَّعَلُّمِ"));
  anchor.append(img("rewards/"+id+".webp","","map-fruit"));
  if (state.mastery[id]) anchor.dataset.mastered = "";
}
const mapButtons = node("div",{class:"actions map-actions"},
  img("rewards/wicker-basket.webp"),
  node("a",{class:"button",href:"sections.html#diagnostic"},"لِنَكْتَشِفْ مَهَارَاتِنَا"),
  node("a",{class:"button secondary",href:"sections.html#achievements"},"سَلَّةُ الْإِنْجَازِ"));
container.before(mapButtons);

const entry = document.querySelector(".hero-copy > a.button");
const gate = document.querySelector(".gate-transition");
entry.addEventListener("click", async event => {
  if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  stopAudio();
  if (state.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches || !gate.animate) return;
  event.preventDefault();
  if (!gate.hidden) return;
  gate.hidden=false;
  await Promise.all(Array.from(gate.querySelectorAll("i"), (door,i) =>
    door.animate([{transform:"translateX(0)"},{transform:`translateX(${i ? 104 : -104}%)`}],
      {duration:510,easing:"ease-in-out",fill:"forwards"}).finished.catch(() => {})));
  location.assign(entry.href);
});
const motion = document.querySelector("#motion");
function syncMotion() {
  document.documentElement.toggleAttribute("data-reduced", state.reduced);
  motion.setAttribute("aria-pressed", String(state.reduced));
}
motion.addEventListener("click", () => { state.reduced = !state.reduced; save(); syncMotion(); });
syncMotion();

window.addEventListener("hashchange", () => stopAudio());
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
