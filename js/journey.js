import { textbook } from "../content/textbook.js";
import { skills, games, routes } from "../content/activities.js";
import { state, save, restart, threshold, track, arabic, medals, stars, updateMastery } from "./progress.js";
import { node, link, button, img, paragraph, player, stopAudio, voices, recorded, quiz } from "./widgets.js";

const main = document.querySelector("#main");
const home = "./#orchard";
const keys = Object.keys(skills);
const screen = id => "sections.html#" + id;
const teacherArt = () => img("identity/cartoon-teacher.webp", "الْمُعَلِّمَةُ تُرْشِدُكَ فِي الْبُسْتَانِ", "guide-teacher");
const fruitArt = id => img("rewards/" + id + ".webp", skills[id].fruit, "fruit");
const back = () => link("الْعَوْدَةُ إِلَى الْبُسْتَانِ", home);
const actions = (...items) => node("div",{class:"actions"},items);
const heading = (tag, text) => node(tag, {}, text);
const card = (...items) => node("section", { class:"card" },items);
const meter = (current,total,label) => node("progress", {value:current,max:total,"aria-label":label});
const percent = n => arabic(n)+"٪";
const objective = ["reading","handwriting","expression"];
const rubric = {
  reading:["سَلَامَةُ النُّطْقِ","الطَّلَاقَةُ","مُرَاعَاةُ الْوَقْفِ"],
  handwriting:["صِحَّةُ شَكْلِ الْحَرْفِ","مَوْضِعُهُ عَلَى السَّطْرِ","وُضُوحُ الْكِتَابَةِ"],
  expression:["سَلَامَةُ الْأَفْكَارِ","تَرَابُطُ الْجُمَلِ","صِحَّةُ اللُّغَةِ","عَلَامَاتُ التَّرْقِيمِ"],
};
const readQuran = fetch("content/quran.json").then(r => {
  if (!r.ok) throw new Error("Quran text unavailable");
  return r.json();
}).catch(() => []);

function scene(title, { voice, art, showTeacher = true } = {}) {
  const h1 = node("h1", {id:"scene-title",tabindex:"-1"}, title);
  const hero = node("header", {class:"scene-hero"},
    node("div", {class:"scene-copy"}, h1, voice ? player(voice) : null),
    node("div", {class:"scene-picture"}, art ? img(art) : null, showTeacher ? teacherArt() : null));
  const body = node("div", {class:"scene-content"});
  main.replaceChildren(hero,body);
  document.title = title + " | بُسْتَانُ الضَّادِ";
  h1.focus({preventScroll:true});
  window.scrollTo(0,0);
  return body;
}

function profile() {
  const body = scene("التَّعَارُفُ", {voice:"profile",art:"identity/book-tree-logo.webp"});
  const name = node("input",{id:"learner-name",maxlength:"32",autocomplete:"off",value:state.profile?.name || ""});
  const avatars = [["listening","الْمُسْتَمِعُ"],["reading","الْقَارِئُ"],["expression","الْمُبْدِعُ"]];
  const choices = node("fieldset",{class:"avatar-choices"},heading("legend","اخْتَرْ شَخْصِيَّةً رَمْزِيَّةً"));
  for (const [id,label] of avatars) {
    const input = node("input",{type:"radio",name:"avatar",value:id});
    input.checked = id === (state.profile?.avatar || "listening");
    choices.append(node("label",{},input,img("stations/"+id+"-tree.webp"),label));
  }
  const form = node("form",{class:"card profile-card",onsubmit:event => {
    event.preventDefault();
    state.profile = {name:name.value.trim(),avatar:new FormData(event.target).get("avatar")};
    save();
    location.assign(home);
  }},
  node("label",{for:"learner-name"},"اسْمُكَ الْأَوَّلُ أَوِ اسْمٌ مُسْتَعَارٌ (اخْتِيَارِيٌّ)"),name,choices,
  paragraph("يُحْفَظُ الِاسْمُ وَالتَّقَدُّمُ فِي هَذَا الْمُتَصَفِّحِ فَقَطْ."),
  node("button",{class:"button",type:"submit"},"هَيَّا بِنَا"));
  body.append(form,back());
}

const score = results => Math.round(100 * results.filter(x => x.correct).length / results.length);
function perSkill(results) {
  return Object.fromEntries(keys.map(id => [id, score(results.filter(x => x.skill === id))]));
}
const pathDescription = (id, result) => skills[id].title + " — " + routes[track(result)].title + " (" + percent(result) + ")";

function assessment(final) {
  const id = final ? "assessment" : "diagnostic";
  const body = scene(final ? "تَحَدِّي بَطَلِ الضَّادِ" : "لِنَكْتَشِفْ مَهَارَاتِنَا",
    {voice:id,art:final ? "sections/assessment-checklist.webp" : "scenes/orchard-growth.webp"});
  const last = final ? state.assessment : state.diagnostic;
  function showResults(result) {
    const list = node("ul",{class:"results"},
      keys.map(skill => {
        const mark = result.skills[skill];
        const before = state.diagnostic?.skills[skill];
        const detail = final
          ? skills[skill].title + " — " + percent(mark) + (typeof before === "number" ? "، قَبْلِيًّا: "+percent(before) : "") + " — " + (mark>=80 ? "نُقْطَةُ قُوَّةٍ" : "يَحْتَاجُ إِلَى تَدْرِيبٍ")
          : pathDescription(skill,mark);
        return node("li",{},detail,mark<80 ? node("a",{href:screen(skill)},"تَدْرِيبٌ فِي الْمَحَطَّةِ") : null);
      }));
    const qualifies = final && result.total>=threshold;
    const message = final ? (qualifies ? "أَحْسَنْتَ! حَقَّقْتَ مِعْيَارَ التَّقْوِيمِ الْخِتَامِيِّ." : "وَاصِلِ التَّدْرِيبَ ثُمَّ أَعِدِ الْمُحَاوَلَةَ.") : "هَذِهِ النَّتِيجَةُ تُسَاعِدُكَ عَلَى اخْتِيَارِ التَّدْرِيبِ، وَلَا تُحْسَبُ فِي الدَّرَجَةِ النِّهَائِيَّةِ.";
    body.replaceChildren(card(heading("h2","نَتِيجَتُكَ: "+percent(result.total)),paragraph(message),
      paragraph("الْإِجَابَاتُ الصَّحِيحَةُ: "+arabic(result.correct)+" مِنْ "+arabic(result.count)),
      final ? player(qualifies?"assessment-mastery":"assessment-retry") : null,list,
      actions(button("إِعَادَةُ التَّقْوِيمِ",start,true), final ? link("شَهَادَةُ إِنْجَازِي",screen("certificate")) : null,back())));
  }
  function start() {
    stopAudio();
    const questions = keys.flatMap(skill => {
      const list = skills[skill].questions;
      const positions = skill === "grammar" || skill === "handwriting"
        ? (final ? [5,6,4,2,0] : [0,1,2,4,5])
        : (final ? [5,6,3,2,0] : [0,1,2,3,5]);
      return positions.map(position => list[position]).filter(q => !q.audio).map(q => ({...q,skill}));
    });
    body.replaceChildren(quiz(questions,{formal:true,resources: item => {
      if (item.skill === "listening") return node("details",{},node("summary",{},"نَصُّ الِاسْتِمَاعِ"),player("listening-story"));
      if (["reading","comprehension"].includes(item.skill)) return node("details",{},node("summary",{},"الْآيَاتُ الْمُقَرَّرَةُ"),quran());
      return null;
    },onDone(results) {
      const result={total:score(results), correct:results.filter(r=>r.correct).length,count:results.length,skills:perSkill(results)};
      if (final) {
        state.assessment=result;
        if (result.total>=threshold && medals()===7) state.certificate ||= new Date().toISOString();
      } else {
        state.diagnostic=result;
        for (const skill of keys) state.routes[skill]=track(result.skills[skill]);
      }
      save();
      showResults(result);
    }}),back());
    body.querySelector("h3").focus();
  }
  if (last) showResults(last);
  else body.append(card(paragraph("سُؤَالٌ وَاحِدٌ فِي كُلِّ خُطْوَةٍ. يُمْكِنُكَ الرُّجُوعُ وَمُرَاجَعَةُ إِجَابَاتِكَ قَبْلَ التَّسْلِيمِ."),paragraph(final?
    "يَسْتَكْمِلُ الْمُعَلِّمُ تَقْوِيمَ الْقِرَاءَةِ الْجَهْرِيَّةِ وَالْخَطِّ وَالتَّعْبِيرِ." :
    "لَا يُحْسَبُ هَذَا التَّقْوِيمُ فِي الدَّرَجَةِ النِّهَائِيَّةِ."),actions(button("ابْدَأِ التَّقْوِيمَ",start),back())));
}

function quran() {
  const list = node("div",{class:"quran-text","aria-label":"سُورَةُ النَّحْلِ، الْآيَاتُ ٥–١٤"});
  readQuran.then(verses => {
    if (!verses.length) list.textContent="تَعَذَّرَ عَرْضُ الْآيَاتِ. أَعِدْ تَحْمِيلَ الصَّفْحَةِ.";
    else list.replaceChildren(...verses.map(verse=>node("span",{},verse.text+" ۝"+arabic(verse.id)+" ")));
  });
  return node("div",{},heading("h3","سُورَةُ النَّحْلِ، الْآيَاتُ ٥–١٤"),player("recitation"),list);
}
function rubricForm(id, onAward) {
  const items = rubric[id];
  const result = node("p",{role:"status"});
  const form = node("form",{class:"card rubric",onsubmit:event => {
    event.preventDefault();
    const data = new FormData(event.target);
    if (!data.has("confirm")) return;
    const sum = items.reduce((total,_,index) => total + Number(data.get("rating-"+index)),0);
    state.assessed[id]=Math.round(sum/(items.length*3)*100);
    save();
    const earned = updateMastery(id);
    result.textContent="تَقْدِيرُ الْمُعَلِّمِ: "+percent(state.assessed[id]);
    if (earned) onAward();
  }},heading("h3","بِطَاقَةُ تَقْوِيمِ الْمُعَلِّمِ"),
  paragraph("يُعَبِّئُ الْمُعَلِّمُ هَذِهِ الْبِطَاقَةَ بَعْدَ مُلَاحَظَةِ الْأَدَاءِ. تُحْفَظُ عَلَى هَذَا الْجِهَازِ."),
  ...items.map((item,index) => node("label",{},item,
    node("select",{name:"rating-"+index,required:""},
      node("option",{value:""},"اخْتَرِ الْمُسْتَوَى"),
      node("option",{value:"3"},"مُتْقِنٌ (٣)"),node("option",{value:"2"},"فِي طَوْرِ الْإِتْقَانِ (٢)"),node("option",{value:"1"},"يَحْتَاجُ إِلَى دَعْمٍ (١)")))),
  node("label",{},node("input",{type:"checkbox",name:"confirm",required:""}),"أُؤَكِّدُ أَنِّي قَوَّمْتُ الْأَدَاءَ بَعْدَ مُلَاحَظَتِهِ."),
  node("button",{class:"button",type:"submit"},"حِفْظُ تَقْوِيمِ الْمُعَلِّمِ"),result);
  return form;
}

function handwritingVerse() {
  const line = node("div",{class:"quran-text"});
  readQuran.then(verses => {
    const verse = verses.find(item => item.id===6);
    if (verse) line.textContent=verse.text;
  });
  return line;
}
function handwriting() {
  const canvas = node("canvas",{width:780,height:310,"aria-label":"مِسَاحَةُ تَتَبُّعِ الْحُرُوفِ"});
  const context = canvas.getContext("2d");
  let letter="ج", active=false;
  function clear() {
    context.clearRect(0,0,canvas.width,canvas.height);
    context.strokeStyle="#bac8a8";
    context.lineWidth=2;
    for (const y of [90,180,265]) {
      context.beginPath();context.moveTo(24,y);context.lineTo(756,y);context.stroke();
    }
    context.font='700 180px "Noto Naskh Arabic", serif';
    context.textAlign="center";context.fillStyle="#c6d2ba";
    context.fillText(letter,390,180);
  }
  const point = event => {
    const bounds = canvas.getBoundingClientRect();
    return [(event.clientX-bounds.left)*canvas.width/bounds.width,(event.clientY-bounds.top)*canvas.height/bounds.height];
  };
  canvas.addEventListener("pointerdown", event => {
    active=true;
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();context.moveTo(...point(event));
    context.lineWidth=6;context.lineCap="round";context.strokeStyle="#245437";
  });
  canvas.addEventListener("pointermove", event => {
    if (!active) return;
    context.lineTo(...point(event));context.stroke();
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(type,()=>{active=false;});
  clear();
  document.fonts.ready.then(clear);
  return node("div",{class:"printing-area"},heading("h3","وَرَقَةُ تَدْرِيبٍ عَلَى الْخَطِّ"),
    paragraph("١. ارْسُمْ رَأْسَ الْحَرْفِ. ٢. أَتْبِعْهُ بِالِانْحِنَاءِ تَحْتَ السَّطْرِ. ٣. ضَعْ نُقْطَةَ الْجِيمِ دَاخِلَ الْجَوْفِ."),
    paragraph("نَحْوَ الْيَسَارِ ← ج، ح. تَدَرَّبْ عَلَى: جَمَالٌ، حِينَ."),handwritingVerse(),
    actions(button("الْجِيمُ",()=>{letter="ج";clear();},true),button("الْحَاءُ",()=>{letter="ح";clear();},true),
      button("مَسْحٌ وَإِعَادَةٌ",clear,true), button("طِبَاعَةُ الْوَرَقَةِ",()=>window.print(),true)),canvas,
    paragraph("يُمْكِنُكَ اسْتِخْدَامُ الْوَرَقَةِ الْمَطْبُوعَةِ. الْمُعَلِّمُ هُوَ مَنْ يُقَوِّمُ جَوْدَةَ الْخَطِّ."),player("handwriting-guidance"),player("handwriting-encourage"));
}
function expression() {
  const input = node("textarea",{rows:"7",maxlength:"2500","aria-label":"فِقْرَتِي",oninput:event=>{state.writing=event.target.value;save();}},state.writing);
  const printed = paragraph(state.writing);
  printed.className="print-only";
  input.addEventListener("input",()=>{printed.textContent=input.value;});
  return node("div",{class:"printing-area"},heading("h3","فِقْرَتِي"),paragraph("تَحَاوَرْ مَعَ زَمِيلٍ عَنِ الرِّفْقِ بِالْحَيَوَانِ. اخْتَرْ عُنْوَانًا، ثُمَّ اكْتُبْ فِقْرَةً قَصِيرَةً."),
    input,printed,node("fieldset",{},heading("legend","أُرَاجِعُ عَمَلِي"),
      ["اخْتَرْتُ عُنْوَانًا مُنَاسِبًا.","رَتَّبْتُ الْأَفْكَارَ.","رَاجَعْتُ التَّرْقِيمَ."].map(t=>node("label",{},node("input",{type:"checkbox"}),t))),
    button("طِبَاعَةُ فِقْرَتِي",()=>window.print(),true),player("expression-guidance"),player("expression-feedback"));
}
function lessonMedia(id, stage) {
  if (id==="listening" && stage===1) return player("listening-story");
  if (["reading","comprehension"].includes(id) && stage===1) return quran();
  if (id==="spelling" && stage===1) return node("div",{},paragraph("الْحُرُوفُ الشَّمْسِيَّةُ: ت، ث، د، ذ، ر، ز، س، ش، ص، ض، ط، ظ، ل، ن."),
    paragraph("الْحُرُوفُ الْقَمَرِيَّةُ: أ، ب، ج، ح، خ، ع، غ، ف، ق، ك، م، هـ، و، ي."),player("dictation-2"),player("dictation-3"));
  if (id==="handwriting" && stage===3) return handwriting();
  if (id==="expression" && stage===3) return expression();
  return null;
}

function award(id, into) {
  if (id === "comprehension") {
    state.activityStars["comprehension-mastery"]=1;
    save();
  }
  const trophy = node("div",{class:"award",role:"status"},fruitArt(id),img("rewards/wicker-basket.webp"),
    id === "comprehension" ? img("rewards/gold-star.jpg","نَجْمَةٌ ذَهَبِيَّةٌ") : null,
    node("p",{},voices[id+"-mastery"] || "أَحْسَنْتَ! حَصَلْتَ عَلَى ثَمَرَةِ الْمَحَطَّةِ."),player(id+"-mastery",{transcript:false}),
    link("إِلَى سَلَّةِ الْإِنْجَازِ",screen("achievements")));
  into.append(trophy);
  if (state.assessment?.total >= threshold && medals() === 7) {
    state.certificate ||= new Date().toISOString();
    save();
  }
}

function station(id) {
  const skill = skills[id];
  const body = scene(skill.title,{voice:id,art:"stations/"+id+"-tree.webp"});
  if (!state.diagnostic) {
    body.append(card(heading("h2",skill.topic),paragraph(skill.goal),
      paragraph("ابْدَأْ بِالتَّقْوِيمِ التَّشْخِيصِيِّ لِنَخْتَارَ تَدْرِيبًا يُنَاسِبُكَ."),
      actions(link("إِلَى التَّقْوِيمِ التَّشْخِيصِيِّ",screen("diagnostic")),back())));
    return;
  }
  let stage = 0;
  const labels = ["التَّمْهِيدُ","الشَّرْحُ وَالْمِثَالُ","تَدْرِيبٌ مُوَجَّهٌ","تَدْرِيبٌ مُسْتَقِلٌّ","التَّقْوِيمُ التَّكْوِينِيُّ"];
  function draw(focus=true) {
    stopAudio();
    const route=state.routes[id] ?? 0;
    const learning = node("div",{class:"lesson-board"});
    const title=node("h2",{tabindex:"-1"},labels[stage]);
    const panel = card(title);
    const bar=node("nav",{class:"steps","aria-label":"خُطُوَاتُ الْمَحَطَّةِ"},labels.map((name,i)=>{
      const step=button(name,()=>{stage=i;draw();},true);
      if (stage===i) step.setAttribute("aria-current","step");
      return step;
    }));
    function exercise(questions, assess=false) {
      return quiz(questions,{formal:assess,feedback:passed=> {
        const key = id+(passed?"-correct":"-retry");
        return voices[key] ? key : null;
      }, support:skill.example,onDone(results,area){
        const value=score(results);
        const guidance = value>=threshold ? "أَحْسَنْتَ، وَاصِلْ تَدَرُّبَكَ." : routes[track(value)].support;
        area.replaceChildren(heading("h3","نَتِيجَةُ النَّشَاطِ: "+percent(value)),paragraph(guidance),
          button("أَعِدِ التَّدْرِيبَ",()=>draw(),true));
        if (!assess) {
          state.activityScores ||= {};
          state.activityScores[id+"-"+stage]=value;
          if (value>=threshold) state.activityStars[id+"-"+stage]=1;
          save();
          return;
        }
        state.practice[id]=Math.max(state.practice[id] ?? 0,value);
        state.routes[id]=track(value);
        save();
        if (updateMastery(id)) award(id,area);
        else if (objective.includes(id) && !state.mastery[id]) area.append(paragraph("تَحْتَاجُ الثَّمَرَةُ إِلَى تَقْوِيمِ الْمُعَلِّمِ فِي هَذِهِ الْمَهَارَةِ."));
      }});
    }
    if (stage===0) panel.append(paragraph(skill.goal),img("scenes/"+skill.scene,"","lesson-art"),paragraph(skill.warmup));
    if (stage===1) {
      const source = textbook[id];
      panel.append(paragraph(skill.lesson),paragraph(skill.example),lessonMedia(id,stage),
        node("details", {class:"source-exercise"}, node("summary",{},source.title+" (ص "+source.page+")"),
          node("ol",{},source.items.map(item=>node("li",{},item)))));
    }
    if (stage===2) {
      if (route===0) panel.append(img("scenes/"+skill.scene,"","lesson-art"),paragraph(skill.example),paragraph("ابْدَأْ بِمِثَالٍ وَاحِدٍ، ثُمَّ جَرِّبِ السُّؤَالَ الثَّانِيَ."));
      const questions = route===0 ? skill.questions.slice(0,2) : route===1 ? skill.questions.slice(1,4) : skill.questions.slice(3,7).filter(q=>!q.audio);
      panel.append(exercise(questions));
    }
    if (stage===3) {
      if (route===2) panel.append(paragraph("تَحَدٍّ: أَنْشِئْ مِثَالًا مِنْ حَيَاتِكَ، ثُمَّ اشْرَحْهُ لِزَمِيلٍ."));
      const media=lessonMedia(id,stage);
      if (media) panel.append(media);
      else panel.append(exercise(skill.questions.slice(route===0?1:2,5).filter(q=>!q.audio||recorded.includes(q.audio))));
    }
    if (stage===4) {
      panel.append(exercise([0,1,2,3,6].map(n=>skill.questions[n]),true));
      if (rubric[id]) panel.append(rubricForm(id,()=>award(id,panel)));
    }
    learning.append(heading("h2",skill.topic),paragraph(routes[route].title+" — "+routes[route].support),
      paragraph("الشَّرْحُ مُسْتَنِدٌ إِلَى الْوَحْدَةِ. أَسْئِلَةُ التَّدْرِيبِ وَالتَّقْوِيمِ أَنْشِطَةٌ رَقْمِيَّةٌ لِلْمَشْرُوعِ."),
      bar,panel,actions(stage>0 ? button("الْخُطْوَةُ السَّابِقَةُ",()=>{stage--;draw();},true) : null,
        stage<4 ? button("الْخُطْوَةُ التَّالِيَةُ",()=>{stage++;draw();}) : null,back()));
    body.replaceChildren(learning);
    if (focus) title.focus();
  }
  draw(false);
}

function gamesPage() {
  const body=scene("وَاحَةُ الْأَلْعَابِ التَّعْلِيمِيَّةِ",{voice:"games",art:"scenes/orchard-puzzles.webp"});
  body.append(node("div",{class:"game-grid"},Object.entries(games).map(([id,game])=>
    card(img("scenes/"+game.art),heading("h2",game.title),link("ادْخُلِ اللُّعْبَةَ",screen("game-"+id))))),back());
}
function gamePage(id) {
  const game=games[id];
  const body=scene(game.title,{voice:id,art:"scenes/"+game.art});
  function launch(level) {
    stopAudio();
    const selected=game.pools[level];
    body.replaceChildren(quiz(selected,{resources: () => id === "detective" ?
      node("details",{},node("summary",{},"الرُّجُوعُ إِلَى النَّصِّ"),level ? quran() : player("listening-story")) : null,
      onDone(results,area){
      const points=results.filter(r=>r.correct).length;
      const earned=points===results.length ? 3 : points>=Math.ceil(results.length/2) ? 2 : points ? 1 : 0;
      const record=id+"-"+level;
      state.games[record]=Math.max(state.games[record]||0,earned);
      save();
      area.replaceChildren(heading("h2","نَتِيجَةُ اللُّعْبَةِ"),paragraph("النِّقَاطُ: "+arabic(points)+" مِنْ "+arabic(results.length)),
        paragraph("النُّجُومُ: "+arabic(earned)),actions(button("أَعِدِ الْمُحَاوَلَةَ",()=>launch(level)),link("الْعَوْدَةُ إِلَى الْوَاحَةِ",screen("games"))));
    }}), link("الْعَوْدَةُ إِلَى الْوَاحَةِ",screen("games")));
  }
  body.append(card(paragraph(voices[id]),actions(button("ابْدَأِ الْمُسْتَوَى الْأَوَّلَ",()=>launch(0)),button("ابْدَأِ الْمُسْتَوَى الثَّانِيَ",()=>launch(1),true))),
    link("الْعَوْدَةُ إِلَى الْوَاحَةِ",screen("games")));
}
function achievement() {
  const body=scene("سَلَّةُ الْإِنْجَازِ",{voice:"achievements",art:"rewards/wicker-basket.webp"});
  const report=node("p",{role:"status"});
  body.append(card(heading("h2",(state.profile?.name ? state.profile.name+" — " : "")+arabic(medals())+" مِنْ ٧ ثِمَارٍ"),
    meter(medals(),7,"الثِّمَارُ الْمُكْتَسَبَةُ"),
    paragraph("التَّقَدُّمُ: "+percent(Math.round(medals()*100/7))+" · النُّجُومُ: "+arabic(stars())),
    stars() ? img("rewards/gold-star.jpg","","reward-icon") : null,
    medals()===7 ? img("rewards/book-tree-medal.jpg","شَارَةُ الْإِتْقَانِ","reward-icon") : null,
    node("ul",{class:"fruit-grid"},keys.map(id=>node("li",{},node("button",{type:"button",class:state.mastery[id]?"fruit-tile":"fruit-tile pending",
      onclick:()=>{report.textContent=skills[id].title+" — "+(state.mastery[id]?"مُكْتَمِلَةٌ":"تَحْتَاجُ إِلَى اسْتِكْمَالٍ");}},fruitArt(id),skills[id].fruit),
    node("a",{href:screen(id)},skills[id].title),paragraph(state.mastery[id]?"مُكْتَمِلَةٌ":"تَحْتَاجُ إِلَى اسْتِكْمَالٍ")))),
    report,actions(back(),link("شَهَادَةُ إِنْجَازِي",screen("certificate")),link("إِلَى لِقَاءٍ جَدِيدٍ",screen("farewell")))));
}
function certificate() {
  const date=state.certificate;
  const body=scene("حَفْلُ تَتْوِيجِ بَطَلِ الضَّادِ",{voice:date?"certificate":null,art:"rewards/book-tree-medal.jpg"});
  if (!date) {
    body.append(card(paragraph("تَتَاحُ الشَّهَادَةُ بَعْدَ جَمْعِ الثِّمَارِ السَّبْعِ وَتَحْقِيقِ ٨٠٪ عَلَى الْأَقَلِّ فِي التَّقْوِيمِ الْخِتَامِيِّ."),
      actions(link("سَلَّةُ الْإِنْجَازِ",screen("achievements")),link("التَّقْوِيمُ الْخِتَامِيُّ",screen("assessment")),back())));
    return;
  }
  body.append(node("article",{class:"certificate printing-area"},heading("h2","شَهَادَةُ إِنْجَازٍ"),
    paragraph("رِحْلَةٌ فِي بُسْتَانِ الضَّادِ"),paragraph("تُقَدَّمُ إِلَى"),heading("h3",state.profile?.name || "بَطَلِ بُسْتَانِ الضَّادِ"),
    paragraph("تَقْدِيرًا لِإِتْمَامِ رِحْلَتِهِ التَّعْلِيمِيَّةِ فِي بُسْتَانِ الضَّادِ، وَإِتْقَانِ مَهَارَاتِ وَحْدَةِ عَظَمَةِ الْخَالِقِ."),
    heading("h3","بَطَلُ بُسْتَانِ الضَّادِ"),
    paragraph(new Intl.DateTimeFormat("ar",{dateStyle:"long",calendar:"gregory"}).format(new Date(date))),
    paragraph("إِعْدَادُ الطَّالِبَةِ فَاطِمَةُ نَعِيمُ قَبْلَانَ — إِشْرَافُ الْأُسْتَاذِ الدُّكْتُورِ مَجْدِي عَقْلٌ.")),
    actions(button("طِبَاعَةُ الشَّهَادَةِ",()=>window.print()),link("إِلَى لِقَاءٍ جَدِيدٍ",screen("farewell"))));
}
function farewell() {
  const body=scene("إِلَى لِقَاءٍ جَدِيدٍ",{voice:"farewell",art:"scenes/fruit-basket-and-trophy.webp"});
  body.append(card(node("div",{class:"farewell-art"},img("identity/book-tree-logo.webp"),img("rewards/wicker-basket.webp"),img("rewards/gold-star.jpg")),
    actions(back(),link("مُرَاجَعَةُ مَهَارَاتِي",screen("achievements")),link("شَهَادَةُ إِنْجَازِي",screen("certificate")),
      button("إِعَادَةُ الرِّحْلَةِ",()=>{
        if (!window.confirm("هَلْ تُرِيدُ حَذْفَ تَقَدُّمِكَ وَإِعَادَةَ الرِّحْلَةِ؟")) return;
        restart();
        location.assign("./");
      },true))));
}

function navigate() {
  stopAudio();
  document.documentElement.toggleAttribute("data-reduced",state.reduced);
  const id=location.hash.slice(1);
  if (Object.hasOwn(skills,id)) station(id);
  else if (id === "profile") profile();
  else if (id === "diagnostic" || id === "assessment") assessment(id==="assessment");
  else if (id === "games") gamesPage();
  else if (id.startsWith("game-") && Object.hasOwn(games,id.slice(5))) gamePage(id.slice(5));
  else if (id === "achievements") achievement();
  else if (id === "certificate") certificate();
  else if (id === "farewell") farewell();
  else if (["teacher","about"].includes(id)) location.replace(id+".html");
  else profile();
}
window.addEventListener("hashchange",navigate);
navigate();
