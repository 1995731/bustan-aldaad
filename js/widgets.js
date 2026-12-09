import { state, save, arabic } from "./progress.js";

export function node(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (value !== null) el.setAttribute(key, value);
  }
  el.append(...children.flat().filter(child => child != null));
  return el;
}

export const link = (text, href) => node("a", { class: "button", href }, text);
export const button = (text, onclick, secondary = false) =>
  node("button", { class: secondary ? "button secondary" : "button", type: "button", onclick }, text);
export const img = (src, alt = "", cls = "") => node("img", { src: "assets/images/" + src, alt, class: cls, decoding: "async" });
export const paragraph = text => node("p", {}, text);

export function rafiq(...guidance) {
  const summary = node("summary",{},
    img("identity/rafiq.svg",""),node("span",{},"رفيق الضاد"));
  const help = node("details",{class:"rafiq-float"},summary,
    node("div",{class:"rafiq-panel"},node("h2",{},"اسأل رفيق الضاد"),guidance));
  help.addEventListener("keydown",event=>{
    if (event.key === "Escape" && help.open) {
      event.stopPropagation();
      help.open = false;
      summary.focus();
    }
  });
  return help;
}

import { project } from "../content/project.js";

export const audioPath = "assets/audio/quran/surah-al-nahl-05-14.mp3";
const [legacyVoices, legacyRecorded, newVoices, approved, listeningText] = await Promise.all([
  fetch("content/voice.json").then(r => r.json()).catch(() => ({})),
  fetch("content/recorded.json").then(r => r.json()).catch(() => []),
  fetch("content/new-voice.json").then(r => r.json()).catch(() => ({})),
  fetch("content/approved-audio.json").then(r => r.json()).catch(() => ({})),
  fetch("content/listening.txt").then(r => r.ok ? r.text() : "").catch(() => ""),
]);

export const hasNewAudio = id => approved[id] === true;
export const voices = {...legacyVoices, ...Object.fromEntries(Object.entries(newVoices)
  .filter(([id])=>hasNewAudio(id)).map(([id,value])=>[id,value.text]))};
export const recorded = [...new Set([...legacyRecorded,...Object.keys(approved).filter(hasNewAudio)])];

export function stopAudio(except) {
  for (const audio of document.querySelectorAll("audio")) {
    if (audio !== except) audio.pause();
  }
}
window.addEventListener("pagehide", () => stopAudio());

export function player(id, { transcript = true } = {}) {
  const quran = id === "recitation";
  const text = id === "listening-story" ? listeningText.trim() : voices[id];
  const playable = quran ? project.recitationApproved : recorded.includes(id);
  if (quran && !playable) return paragraph("التلاوة موقوفة حتى التحقق من القارئ والرواية وحقوق الاستخدام.");
  if (!playable && (!transcript || !text)) return null;
  const role = hasNewAudio(id) ? newVoices[id]?.role : "teacher";
  const label = quran ? "تلاوة سورة النحل — "+project.reciter : {rafiq:"صوت رفيق الضاد",narrator:"صوت الراوي",teacher:"صوت المعلمة"}[role] || "التسجيل التعليمي";
  const panel = node("div", { class: "voice-panel" });
  if (playable) {
    const audio = node("audio", {
      controls: "", preload: "none", "aria-label": label,
      src: quran ? audioPath : "assets/audio/" + (hasNewAudio(id) ? "approved/" : "wiam/") + id + ".mp3",
      onplay: () => stopAudio(audio),
      onerror: () => { if (!panel.querySelector("[role=status]")) panel.append(node("p",{role:"status"},"تعذّر تشغيل التسجيل. تحقّق من الاتصال ثم أعد تحميل الصفحة.")); },
      onvolumechange: () => {
        const mutedChanged = state.muted !== audio.muted;
        if (!mutedChanged && state.volume === audio.volume) return;
        state.volume = audio.volume;
        state.muted = audio.muted;
        save();
        if (mutedChanged) document.dispatchEvent(new Event("bustan:mutechange"));
      },
    });
    audio.volume = state.volume;
    audio.muted = state.muted;
    const replay = button("إِعَادَةُ الصَّوْتِ", () => { audio.currentTime = 0; audio.play().catch(() => {}); }, true);
    const mute = button("كَتْمُ الصَّوْتِ", () => {
      audio.muted = !audio.muted;
    }, true);
    mute.setAttribute("aria-pressed", String(audio.muted));
    audio.addEventListener("volumechange", () => mute.setAttribute("aria-pressed", String(audio.muted)));
    panel.append(node("strong", {}, label), audio);
    const controls = node("div", {class:"actions"}, replay, mute);
    if (quran) {
      controls.prepend(button("تشغيل التلاوة",()=>audio.play().catch(()=>{}),true));
      controls.append(button("وقفة",()=>audio.pause(),true),button("إيقاف",()=>{
        audio.pause();
        audio.currentTime = 0;
      },true),node("label",{},node("input",{type:"checkbox",onchange:event=>{audio.loop=event.target.checked;}}),"تكرار"));
    }
    panel.append(controls);
  }
  if (transcript && text) {
    panel.append(node("details", {}, node("summary", {}, "النَّصُّ الْمَكْتُوبُ"),
      node("div", { class: "transcript" }, text.split(/\n+/).map(paragraph)),
      id === "listening-story" && !hasNewAudio(id) && playable
        ? paragraph("في التسجيل الحالي يُنطق اسم المسافر «عمر»، وفي النص المعتمد للدرس «عمرو».") : null));
  }
  return panel;
}

const normalize = text => text.normalize("NFC").replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670]/gu, "").trim();
const normEqual = (left, right) => normalize(left) === normalize(right);
const options = ["اِخْتَرْ إِجَابَةً", "حَدِّدْ الْمُطَابِقَ"];
function selectItems(items, label, answer, change) {
  const field = node("select", { "aria-label": label, onchange: e => change(e.target.value) },
    node("option", { value: "" }, options[1]),
    items.map(item => node("option", { value: item }, item)));
  field.value = answer ?? "";
  return field;
}

function questionControls(question, value, change) {
  if (question.type === "fill") {
    return node("input", { type: "text", value: value || "", autocomplete: "off",
      "aria-label": question.prompt, oninput: e => change(e.target.value) });
  }
  if (question.type === "choice") {
    if (question.answers.length === 3 && question.answers.includes("حَرْفٌ")) {
      const current = node("div", { class: "card word-token", draggable: "true", ondragstart: e => e.dataTransfer.setData("text/plain", "word") }, question.prompt);
      const targets = node("div", { class: "choices basket-options" });
      const entries = question.answers.map((answer, i) => {
        const pick = () => {
          for (const target of targets.children) target.setAttribute("aria-pressed", "false");
          entry.setAttribute("aria-pressed", "true");
          change(i);
        };
        const entry = node("button", { type:"button", class:"target", "aria-pressed": String(i === value),
          onclick: pick, ondragover: e => e.preventDefault(), ondrop: e => {
            e.preventDefault();
            if (e.dataTransfer.getData("text/plain") === "word") pick();
          } }, img("rewards/wicker-basket.webp"), answer);
        return entry;
      });
      targets.append(...entries);
      return node("div", {}, current, targets);
    }
    return node("fieldset", { class:"choices" }, node("legend", {class:"visually-hidden"}, options[0]),
      question.answers.map((answer, i) => {
        const radio = node("input", { name:"answer", type:"radio", onchange: () => change(i) });
        radio.checked = i === value;
        return node("label", {}, radio, answer);
      }));
  }
  if (question.type === "match") {
    const pairs = value ? [...value] : Array(question.pairs.length).fill("");
    const choices = Array.from(new Set(question.pairs.map(pair => pair[1]))).sort((a,b) => a.localeCompare(b,"ar"));
    return node("div", { class:"match-list" }, question.pairs.map(([label], i) =>
      node("label", {}, label, selectItems(choices,label,pairs[i],answer => { pairs[i] = answer; change([...pairs]); }))));
  }
  const order = value ? [...value] : [];
  const area = node("div");
  function draw() {
    area.replaceChildren(
      node("ol", { class:"ordered-answer", "aria-label":"تَرْتِيبُكَ" }, order.map(i => node("li",{},question.answers[i]))),
      node("div", { class:"choices" }, question.answers.map((text,i) => {
        const pick = button(text, () => { order.push(i); change([...order]); draw(); }, true);
        pick.disabled = order.includes(i);
        return pick;
      })),
      button("مَسْحُ التَّرْتِيبِ", () => { order.length=0; change([]); draw(); }, true),
    );
  }
  draw();
  return area;
}

function validAnswer(q,value) {
  if (q.type === "fill") return typeof value === "string" ? value : undefined;
  if (q.type === "choice") return Number.isInteger(value) && q.answers[value] ? value : undefined;
  if (!Array.isArray(value)) return undefined;
  if (q.type === "match") return value.length === q.pairs.length && value.every(x => typeof x === "string") ? value : undefined;
  return new Set(value).size === value.length && value.every(x => Number.isInteger(x) && q.answers[x]) ? value : undefined;
}

function complete(q, value) {
  if (q.type === "fill") return Boolean(value?.trim());
  if (q.type === "match") return value?.length === q.pairs.length && value.every(Boolean);
  if (q.type === "order") return value?.length === q.answers.length;
  return value !== undefined;
}
function correct(q,value) {
  if (!complete(q,value)) return false;
  if (q.type === "fill") return q.correct.some(answer => normEqual(answer,value));
  if (q.type === "match") return q.pairs.every((pair,i) => value[i] === pair[1]);
  if (q.type === "order") return q.correct.every((index,i) => value[i] === index);
  return q.correct === value;
}

export function quiz(questions, config = {}) {
  const { formal, onDone, feedback, support, resources, draft, onDraft, canProceed } = config;
  const answers = Array.from({length:questions.length}, (_,i) => validAnswer(questions[i],draft?.answers?.[i]));
  let index = Number.isInteger(draft?.index) ? Math.max(0,Math.min(questions.length-1,draft.index)) : 0;
  const persist = () => onDraft?.({index, answers});
  let results = [];
  let checked = false;
  const area = node("div", { class:"quiz card" });
  function score() {
    return questions.map((q,i) => ({skill:q.skill, correct:correct(q,answers[i])}));
  }
  function render(focus = true) {
    const item = questions[index];
    const title = node("h3", { tabindex:"-1" }, item.prompt);
    const report = node("div",{class:"feedback", role:"status"});
    const step = node("p", {}, "السُّؤَالُ " + arabic(index+1) + " مِنْ " + arabic(questions.length));
    const progress = node("progress",{max:questions.length,value:index+1,"aria-label":"تَقَدُّمُ الْأَسْئِلَةِ"});
    const fields = questionControls(item,answers[index], value => {
      answers[index]=value;
      persist();
      if (checked) { checked=false; report.replaceChildren(); }
    });
    const controls = node("div", {class:"actions"});
    const following = button(index+1 === questions.length ? (formal ? "مُرَاجَعَةُ الْإِجَابَاتِ" : "عَرْضُ النَّتِيجَةِ") : "التَّالِي", () => {
      const gate = canProceed?.();
      if (typeof gate === "string") { report.textContent = gate; return; }
      if (!complete(item,answers[index])) {
        report.textContent="أَكْمِلِ الْإِجَابَةَ قَبْلَ الْمُتَابَعَةِ.";
        return;
      }
      if (!formal && !checked) {
        checkAnswer();
        return;
      }
      if (index + 1 === questions.length) {
        if (formal) {
          const missing = questions.findIndex((q,i) => !complete(q,answers[i]));
          if (missing >= 0) { index=missing; persist(); render(); return; }
          review();
        }
        else onDone(score(),area);
      } else {
        stopAudio();
        index++;
        persist();
        checked=false;
        render();
      }
    });
    function checkAnswer() {
      if (!complete(item, answers[index])) {
        report.textContent="أَكْمِلِ الْإِجَابَةَ أَوَّلًا.";
        return;
      }
      checked=true;
      const passed = correct(item,answers[index]);
      results[index] = (results[index] || 0)+Number(!passed);
      stopAudio();
      const voice = feedback?.(passed);
      report.replaceChildren(paragraph((passed ? "إِجَابَةٌ صَحِيحَةٌ. " : "حَاوِلْ مَرَّةً أُخْرَى. ") + (passed ? (voices[voice] || "أَحْسَنْتَ!") : item.hint)),
        !passed && results[index] >= 2 && support ? paragraph(support) : null,
        voice ? player(voice,{transcript:false}) : null);
    }
    if (index > 0) controls.append(button("السَّابِقُ", () => { stopAudio(); index--; persist(); checked=false; render(); },true));
    if (!formal) controls.append(button("تَحَقَّقْ",checkAnswer,true));
    controls.append(following);
    area.replaceChildren(step,progress,title,resources?.(item),item.audio ? player(item.audio,{transcript:false}) : null,fields,
      formal ? null : node("details",{},node("summary",{},"تَلْمِيحٌ"),paragraph(item.hint)),
      report,controls);
    if (focus) title.focus();
  }
  function review() {
    const title = node("h3",{tabindex:"-1"},"رَاجِعْ إِجَابَاتِكَ");
    const summary = node("ol",{}, questions.map((q,i) => node("li",{},
      button("السُّؤَالُ " + arabic(i+1),() => { index=i; persist(); render(); },true),
      node("span",{}, " " + (q.type === "choice" ? q.answers[answers[i]] :
        q.type === "order" ? answers[i].map(n => q.answers[n]).join(" ← ") :
        q.type === "match" ? q.pairs.map(([label],n) => label+" ← "+answers[i][n]).join(" • ") : answers[i])))));
    stopAudio();
    area.replaceChildren(title,summary,button("تَسْلِيمُ الْإِجَابَاتِ",() => onDone(score(),area)));
    title.focus();
  }
  render(false);
  return area;
}
