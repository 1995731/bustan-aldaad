import { trees } from "../content/project.js";
import { skills } from "../content/activities.js";
import { state, save, growth, medals, stars, arabic } from "./progress.js";
import { node, img, player, stopAudio, hasNewAudio, rafiq, link, paragraph } from "./widgets.js";

document.querySelector(".hero-actions").after(node("details",{class:"hero-welcome"},
  node("summary",{},"استمع إلى الترحيب"),player("welcome")));
if (hasNewAudio("map")) document.querySelector("#orchard .section-head").append(player("map"));
const map = document.querySelector("#orchard .wrap");
if (state.profile?.name) {
  const avatar = Object.hasOwn(skills,state.profile.avatar) ? state.profile.avatar : "reading";
  map.querySelector(".section-head h2").after(node("p",{class:"map-greeting"},img("stations/"+avatar+"-tree.webp"),
    "أَهْلًا بِكَ، ",node("bdi",{},state.profile.name)));
}
const cards = document.querySelector("#station-cards");
const goals = document.querySelector("#goal-cards");
const goalTitles = {
  listening:"أفهم ما أسمع", reading:"أفهم ما أقرأ", grammar:"أميز أقسام الكلمة",
  spelling:"أكتب لام التعريف", handwriting:"أتدرب على خط النسخ", expression:"أعبر بجملة سليمة",
};
for (const [id, name] of Object.entries(trees)) {
  const [stage, label] = growth(id);
  const goalArt = img("stations/" + id + "-tree.webp", "", "goal-art");
  goalArt.loading = "lazy";
  goals.append(node("li",{"data-station":id},goalArt,
    node("div",{},node("h3",{},goalTitles[id]),paragraph(skills[id].goal),
      node("a",{href:"sections.html#"+id},name+" ←"))));
  const titleId = "station-" + id;
  const art = img("stations/" + id + "-tree.webp", "", "station-art");
  art.loading = "lazy";
  const action = stage === "seed" ? "ابدأ المحطة" : stage === "fruit" ? "راجع المحطة" : "تابع المحطة";
  cards.append(node("li", {}, node("article", {class:"station-card","data-station":id,"aria-labelledby":titleId},
    node("div",{class:"station-meta"},
      node("span",{},skills[id].title),
      node("span",{class:"station-status","data-growth":stage},label)),
    art,
    node("h3",{id:titleId},name),
    node("p",{},skills[id].topic),
    node("a",{class:"button station-link",href:"sections.html#" + id,"aria-describedby":titleId},
      action,node("span",{"aria-hidden":"true"},"←")))));
}
const container = document.querySelector(".trail");
for (const anchor of container.querySelectorAll("a")) {
  const id = anchor.hash.slice(1);
  anchor.setAttribute("aria-label", trees[id]+"، "+skills[id].title+"، "+(growth(id)[1]));
  anchor.dataset.growth = growth(id)[0];
  if (state.mastery[id]) anchor.append(img("rewards/"+id+".webp","","map-fruit"));
  if (state.mastery[id]) anchor.dataset.mastered = "";
}
const goalsSection = document.querySelector("#goals");
function openLinkedGoals() {
  if (location.hash === "#goals") goalsSection.open = true;
}
window.addEventListener("hashchange",openLinkedGoals);
document.querySelector('a[href="./#goals"]').addEventListener("click",()=>{goalsSection.open=true;});
openLinkedGoals();
cards.before(node("div",{class:"map-actions"},
  node("a",{class:"button secondary",href:"sections.html#diagnostic"},"اكتشف قدراتك")));

document.querySelector("#dashboard-percent").textContent = arabic(Math.round(100*medals()/Object.keys(trees).length))+"٪";
document.querySelector("#dashboard-stars").textContent = arabic(stars());
const resume = document.querySelector("#continue");
resume.hidden = !state.current;
if (state.current) resume.href = "sections.html#" + state.current;
const form = document.querySelector("#welcome-form");
const nameField = document.querySelector("#learner-name");
nameField.value = state.profile?.name ?? "";
const gate = document.querySelector(".gate-transition");
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!gate.hidden) return;
  const name = nameField.value.trim();
  if (name || state.profile) {
    state.profile = { ...state.profile, name };
    save();
  }
  stopAudio();
  if (!state.reduced && !matchMedia("(prefers-reduced-motion: reduce)").matches && gate.animate) {
    gate.hidden = false;
    await Promise.all(Array.from(gate.querySelectorAll("i"), (door,i) =>
      door.animate([{transform:"translateX(0)"},{transform:`translateX(${i ? 104 : -104}%)`}],
        {duration:510,easing:"ease-in-out",fill:"forwards"}).finished.catch(() => {})));
  }
  location.assign(form.action);
});
window.addEventListener("hashchange", () => stopAudio());
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });

document.body.append(rafiq(
  paragraph("أهلًا بك في البستان! إذا كانت هذه زيارتك الأولى، ابدأ بالتقويم التشخيصي لأرشدك إلى التدريب المناسب."),
  link("اكتشف قدراتك","sections.html#diagnostic"),
  node("a",{class:"button secondary",href:"#orchard"},"اختر محطة")));
