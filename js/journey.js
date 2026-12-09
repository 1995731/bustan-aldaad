import { skills, games, routes, expressionCloze } from "../content/activities.js";
import { state, save, restart, threshold, track, arabic, medals, stars, updateMastery, routeFrom, updateCertificate, canCertify, isScore, improvement } from "./progress.js";
import { node, link, button, img, paragraph, player, stopAudio, voices, recorded, quiz, hasNewAudio, rafiq } from "./widgets.js";

import { lessonNotes } from "../content/lesson-notes.js";
import { project, trees, pages, rubricRequired } from "../content/project.js";
import { questionsFor, handwritingTasks } from "../content/assessment.js";

const main = document.querySelector("#main");
const home = "./#orchard";
const keys = Object.keys(trees);
const screen = id => "sections.html#" + id;
const fruitArt = id => img("rewards/" + id + ".webp", skills[id].fruit, "fruit");
const back = () => link("الْعَوْدَةُ إِلَى الْبُسْتَانِ", home);
const actions = (...items) => node("div",{class:"actions"},items);
const heading = (tag, text) => node(tag, {}, text);
const card = (...items) => node("section", { class:"card" },items);
const meter = (current,total,label) => node("progress", {value:current,max:total,"aria-label":label});
const percent = n => arabic(n)+"٪";
const objective = rubricRequired;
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
    node("div", {class:"scene-picture"}, art ? img(art) : null, showTeacher ? node("img",{class:"guide-teacher",src:"assets/images/identity/rafiq.svg",alt:"رفيق الضاد"}) : null));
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
    location.assign(canCertify(state) ? screen("certificate") : home);
  }},
  node("label",{for:"learner-name"},"اسْمُكَ الْأَوَّلُ أَوِ اسْمٌ مُسْتَعَارٌ (اخْتِيَارِيٌّ)"),name,choices,
  paragraph("يُحْفَظُ الِاسْمُ وَالتَّقَدُّمُ فِي هَذَا الْمُتَصَفِّحِ فَقَطْ."),
  node("button",{class:"button",type:"submit"},"هَيَّا بِنَا"));
  body.append(form,back());
}

const score = results => results.length ? Math.round(100 * results.filter(x => x.correct).length / results.length) : null;
const mark = value => isScore(value) ? percent(value) : "لم تُقَس بعد";
const nameOf = id => trees[id] + " — " + skills[id].title;

function assessment(final) {
  const id = final ? "assessment" : "diagnostic";
  const body = scene(final ? "التقويم البعدي" : "اكتشف قدراتك",
    {voice:id,art:final ? "sections/assessment-checklist.webp" : "scenes/orchard-growth.webp"});
  const result = state[id] || {skills:{}, attempts:{}, details:{}};
  if (!result.attempts || typeof result.attempts !== "object") result.attempts = {};
  if (!result.details || typeof result.details !== "object") result.details = {};
  const title = final ? "اختر مهارة للتقويم البعدي" : "اختر مهارة لتكتشف نقطة بدايتك";
  function menu() {
    body.replaceChildren(card(heading("h2",title),
      paragraph("يمكنك إكمال كل مهارة في وقت مختلف. تظهر النتيجة بعد التسليم. تُحفظ إجاباتك عند مغادرة الاختبار."),
      node("ul",{class:"assessment-menu"},keys.map(skill => node("li",{},
        heading("h3",nameOf(skill)),paragraph(mark(result.skills[skill])),
        button(state.drafts[id+"-"+skill] ? "تابع المحاولة" : isScore(result.skills[skill]) ? "أعد المحاولة" : "ابدأ",()=>start(skill))))),
      actions(link("تقرير الأداء",screen("results")),back())));
  }
  function finish(skill, value, method, details = []) {
    state[id] = result;
    result.skills[skill] = value;
    result.attempts[skill] = (result.attempts[skill] || 0) + 1;
    result.details[skill] = {method, details};
    delete state.drafts[id+"-"+skill];
    routeFrom(skill,value, final ? "بعدي" : "قبلي");
    updateCertificate();
    save();
    body.replaceChildren(card(heading("h2",nameOf(skill) + "، " + mark(value)),
      paragraph(routes[track(value)].support),
      actions(button("مهارة أخرى",menu),link("تدرّب في المحطة",screen(skill)),link("تقرير الأداء",screen("results")))));
    body.querySelector("h2").setAttribute("tabindex","-1");
    body.querySelector("h2").focus();
  }
  function start(skill) {
    stopAudio();
    if (skill === "handwriting") {
      body.replaceChildren(handwritingAssessment(final,(value,details)=>finish(skill,value,"المعلم",details)),button("رجوع",menu,true));
    } else if (skill === "listening" && !recorded.includes("listening-story")) {
      body.replaceChildren(card(paragraph("تسجيل الاستماع غير متاح. تبقى المهارة بلا نتيجة."),button("اختر مهارة أخرى",menu)));
    } else {
      const draftKey = id+"-"+skill;
      let heard = state.drafts[draftKey]?.heard === true;
      body.replaceChildren(quiz(questionsFor(skill,final),{formal:true,draft:state.drafts[draftKey],
        onDraft:draft => { state.drafts[draftKey]={...draft,heard}; save(); },
        canProceed:()=>skill !== "listening" || heard || "استمع إلى التسجيل كاملًا قبل المتابعة.",
        resources:() => {
          if (skill === "listening") {
            const panel = player("listening-story",{transcript:false});
            panel.querySelector("audio").addEventListener("ended",()=>{
              heard = true;
              (state.drafts[draftKey] ||= {}).heard = true;
              save();
            });
            return panel;
          }
          if (skill === "reading") return node("details",{},node("summary",{},"اقرأ الآيات"),quran(false));
          return null;
        },
        onDone:results => finish(skill,score(results),"آلي",results),
      }),button("احفظ وارجع إلى المهارات",menu,true));
    }
    body.querySelector("h3, h2")?.focus();
  }
  menu();
}

function handwritingAssessment(final, finish) {
  const draftKey = final ? "assessment-handwriting" : "diagnostic-handwriting";
  const tasks = handwritingTasks[Number(final)];
  const descriptors = ["لم يظهر المعيار","ظهر جزئيًا","تحقق المعيار"];
  const fields = (task,index) => node("fieldset",{},node("legend",{},task),
    paragraph("المعياران: شكل الحرف والنقطة أو غيابها، والالتزام بالسطر والاتصال بحسب المهمة."),
    ["شكل الحرف","السطر والاتصال"].map((label,criterion) => {
      const name = index+"-"+criterion;
      const select = node("select",{name,required:""},
        node("option",{value:""},"اختر تقديرًا"),
        descriptors.map((value,n)=>node("option",{value:n},value)));
      select.value = state.drafts[draftKey]?.ratings?.[name] ?? "";
      select.addEventListener("change",()=> {
        const draft = state.drafts[draftKey] ||= {ratings:{}};
        draft.ratings ||= {};
        draft.ratings[name] = select.value;
        save();
      });
      return node("label",{},label,select);
    }));
  return node("form",{class:"card rubric",onsubmit:event=>{
    event.preventDefault();
    const entries = new FormData(event.target);
    const points = tasks.map((_,index)=>Number(entries.get(index+"-0"))+Number(entries.get(index+"-1")));
    finish(5*points.reduce((a,b)=>a+b,0),points.map((value,i)=>({subskill:tasks[i],value,max:4})));
  }},node("h2",{tabindex:"-1"},"مهمة الخط للطالب والمعلم"),
    hasNewAudio("assessment-handwriting") ? player("assessment-handwriting") : null,
    paragraph("اكتب المهام الخمس في دفترك. يراجع المعلم عيّنة الكتابة ويقدّر كل معيار من صفر إلى نقطتين."),
    tasks.map(fields),button("اطبع مهام الخط",()=>window.print(),true),
    node("label",{},node("input",{type:"checkbox",required:""}),"أؤكّد أنني المعلم وراجعت الكتابة."),
    node("button",{class:"button",type:"submit"},"احفظ تقدير المعلم"));
}

function quran(withAudio = true) {
  const list = node("div",{class:"quran-text","aria-label":"سُورَةُ النَّحْلِ، الْآيَاتُ ٥–١٤"});
  readQuran.then(verses => {
    if (!verses.length) list.textContent="تَعَذَّرَ عَرْضُ الْآيَاتِ. أَعِدْ تَحْمِيلَ الصَّفْحَةِ.";
    else list.replaceChildren(...verses.map(verse=>node("span",{},verse.text+" ",node("b",{class:"verse-number"},arabic(verse.id))," ")));
  });
  return node("div",{},heading("h3","سُورَةُ النَّحْلِ، الْآيَاتُ ٥–١٤"),list,withAudio ? player("recitation") : null);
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
    if (id === "handwriting") {
      state.practice[id] = state.assessed[id];
      (state.formative[id] ||= []).push({score:state.assessed[id],date:new Date().toISOString(),method:"المعلم"});
      routeFrom(id,state.assessed[id],"تكويني");
    }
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
  return node("div",{class:"printing-area"},heading("h3","لوحة الخط"),
    paragraph("١. ارْسُمْ رَأْسَ الْحَرْفِ. ٢. أَتْبِعْهُ بِالِانْحِنَاءِ تَحْتَ السَّطْرِ. ٣. ضَعْ نُقْطَةَ الْجِيمِ دَاخِلَ الْجَوْفِ."),
    paragraph("نَحْوَ الْيَسَارِ ← ج، ح. تَدَرَّبْ عَلَى: جَمَالٌ، حِينَ."),handwritingVerse(),
    node("div",{class:"handwriting-forms",role:"group","aria-label":"اختر نموذج النسخ"},
      ["ج","جـ","ـجـ","ـج","ح","حـ","ـحـ","ـح"].map(form=>{
        const control = button(form,()=>{
          letter = form;
          canvas.setAttribute("aria-label","تتبّع النموذج "+form);
          control.parentElement.querySelectorAll("button").forEach(option=>option.setAttribute("aria-pressed",String(option===control)));
          clear();
        },true);
        control.setAttribute("aria-pressed",String(form===letter));
        return control;
      })),canvas,actions(button("امسح وأعد المحاولة",clear,true),button("اطبع ورقة الخط",()=>window.print(),true)),
    paragraph("يُمْكِنُكَ اسْتِخْدَامُ الْوَرَقَةِ الْمَطْبُوعَةِ. الْمُعَلِّمُ هُوَ مَنْ يُقَوِّمُ جَوْدَةَ الْخَطِّ."),player("handwriting-guidance"),player("handwriting-encourage"));
}
function expression() {
  const reminders = ["اخترتُ عنوانًا مناسبًا.","رتبتُ الأفكار.","راجعتُ الترقيم."];
  const input = node("textarea",{id:"writing-draft",rows:"7",maxlength:"2500",placeholder:"اكتب أفكارك هنا",oninput:event=>{state.writing=event.target.value;save();}},state.writing);
  const printed = paragraph(state.writing);
  printed.className="print-only";
  input.addEventListener("input",()=>{printed.textContent=input.value;});
  return node("div",{class:"printing-area"},heading("h3","اكتب جملتين وعنوانًا"),paragraph("اكتب جملتين عن موقف ترحم فيه حيوانًا، ثم ضع عنوانًا قصيرًا يعبّر عن الفكرة."),
    node("label",{for:"writing-draft"},"مسودتي"),input,printed,node("fieldset",{},heading("legend","أُرَاجِعُ عَمَلِي"),
      reminders.map((text,index)=>{
        const check = node("input",{type:"checkbox",onchange:()=>{
          if (!Array.isArray(state.selfChecks.expression)) state.selfChecks.expression = [];
          state.selfChecks.expression[index] = check.checked;
          save();
        }});
        check.checked = state.selfChecks.expression?.[index] === true;
        return node("label",{},check,text);
      })),

    button("طِبَاعَةُ فِقْرَتِي",()=>window.print(),true),player("expression-guidance"),player("expression-feedback"));
}
function lessonMedia(id, stage) {
  if (id==="listening" && stage===1) return player("listening-story");
  if (["reading","comprehension"].includes(id) && stage===1) return quran();
  if (id==="spelling" && stage===1) return node("div",{},paragraph("الْحُرُوفُ الشَّمْسِيَّةُ: ت، ث، د، ذ، ر، ز، س، ش، ص، ض، ط، ظ، ل، ن."),
    paragraph("الْحُرُوفُ الْقَمَرِيَّةُ: أ، ب، ج، ح، خ، ع، غ، ف، ق، ك، م، هـ، و، ي."),player("dictation-2"),player("dictation-3"));
  if (id==="handwriting" && stage===3) return handwriting();
  if (id==="expression" && stage===3) return node("div",{},
    heading("h3","أكمل الفقرة"),paragraph(expressionCloze.passage),
    quiz(expressionCloze.questions,{onDone:(results,area)=>{
      area.replaceChildren(paragraph("الكلمات المناسبة: "+mark(score(results))));
    }}),expression());
  return null;
}

function award(id, into) {
  const trophy = node("div",{class:"award",role:"status"},fruitArt(id),img("rewards/wicker-basket.webp"),
    id === "comprehension" ? img("rewards/gold-star.jpg","نَجْمَةٌ ذَهَبِيَّةٌ") : null,
    node("p",{},voices[id+"-mastery"] || "أَحْسَنْتَ! حَصَلْتَ عَلَى ثَمَرَةِ الْمَحَطَّةِ."),player(id+"-mastery",{transcript:false}),
    link("إِلَى سَلَّةِ الْإِنْجَازِ",screen("achievements")));
  into.append(trophy);

}

function station(id) {
  const skill = skills[id];
  const notes = lessonNotes[id] || {};
  const body = scene(skill.topic,{art:"stations/"+id+"-tree.webp",showTeacher:false});
  const hero = main.querySelector(".scene-hero");
  hero.classList.add("lesson-hero");
  hero.dataset.lesson = id;
  hero.querySelector("h1").before(node("p",{class:"lesson-kicker"},trees[id]+" · "+skill.title));
  const diagnosed = isScore(state.diagnostic?.skills[id]);
  state.current = id;
  state.visits[id] = true;
  let stage = diagnosed ? Math.min(4,state.stages[id] || 0) : 0;
  save();
  function jump(target) {
    if (target >= 2 && !diagnosed) {
      location.hash = "diagnostic";
      return;
    }
    stage = target;
    draw();
  }
  hero.querySelector(".scene-copy").append(paragraph(skill.goal),
    actions(button("ابدأ التدريب",()=>jump(2)),button("التقويم القصير",()=>jump(4),true)));
  const labels = ["التَّمْهِيدُ","الشَّرْحُ وَالْمِثَالُ","تَدْرِيبٌ مُوَجَّهٌ","تَدْرِيبٌ مُسْتَقِلٌّ","التَّقْوِيمُ التَّكْوِينِيُّ"];
  function draw(focus=true) {
    stopAudio();
    state.stages[id] = stage;
    save();
    const route=state.routes[id] ?? 0;
    const learning = node("div",{class:"lesson-board"});
    const title=node("h2",{tabindex:"-1"},labels[stage]);
    const panel = card(title);
    const bar=node("nav",{class:"steps","aria-label":"خُطُوَاتُ الْمَحَطَّةِ"},labels.map((name,i)=>{
      const step=button(name,()=>jump(i),true);
      if (stage===i) step.setAttribute("aria-current","step");
      return step;
    }));
    function exercise(questions, assess=false) {
      return quiz(questions,{formal:assess,resources:()=>id === "listening" ? player("listening-story",{transcript:!assess}) : id === "reading" ? node("details",{},node("summary",{},"اقرأ الآيات"),quran(false)) : null,feedback:passed=> {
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
        state.practice[id]=value;
        (state.formative[id] ||= []).push({score:value,date:new Date().toISOString()});
        routeFrom(id,value,"تكويني");
        save();
        if (updateMastery(id)) award(id,area);
        else if (objective.includes(id) && !state.mastery[id]) area.append(paragraph("تَحْتَاجُ الثَّمَرَةُ إِلَى تَقْوِيمِ الْمُعَلِّمِ فِي هَذِهِ الْمَهَارَةِ."));
      }});
    }
    if (stage===0) {
      title.textContent = "فكّر أولًا";
      panel.append(paragraph(notes.reflection || skill.warmup),heading("h3","ماذا ستتعلم؟"),paragraph(skill.goal));
    }
    if (stage<=1) {
      const lesson = card(heading("h2","نتعلّم معًا"),
        paragraph(notes.detail || skill.lesson),
        node("details",{class:"lesson-explanation"},node("summary",{},"استمع إلى الشرح"),player(id)),
        node("div",{class:"lesson-example"},heading("h3","مثال تطبيقي"),paragraph(notes.example || skill.example)),
        lessonMedia(id,1));
      if (notes.terms) lesson.append(heading("h3",id === "reading" ? "بطاقات المفردات" : "أمثلة للمراجعة"),
        node("div",{class:"lesson-terms"},notes.terms.map(([word,meaning]) =>
          node("details",{},node("summary",{},word),paragraph(meaning)))));
      if (id === "reading") lesson.append(actions(
        link("طابق الكلمات بمعانيها",screen("game-vocabulary")),
        link("صنّف الأسماء من الآيات",screen("game-verse-nouns"))));
      if (notes.game) lesson.append(link(notes.gameName,screen("game-"+notes.game)));
      if (notes.situation) lesson.append(node("div",{class:"lesson-example expression-situation"},heading("h3","موقف التعبير"),
        paragraph(notes.situation),button("أكمل أحداث القصة",()=>jump(3),true)));
      if (stage===0) learning.append(panel);
      if (stage===1) panel.replaceChildren(title,lesson);
      else learning.append(lesson);
      if (id === "handwriting" && stage===0) learning.append(card(handwriting()));
      if (id === "expression" && stage===0) learning.append(card(expression()));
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
      if (id === "listening" && !recorded.includes("listening-story")) panel.append(paragraph("تسجيل الاستماع غير متاح. لم يُحتسب تقويم."));
      else {
        const pool = id === "reading"
          ? [skill.questions[2],skill.questions[4],skills.comprehension.questions[4],skills.comprehension.questions[5],skills.comprehension.questions[6]]
          : [0,1,2,3,6].map(n=>skill.questions[n]);
        if (id !== "handwriting") panel.append(exercise(pool,true));
        else panel.append(paragraph("اكتب على الورق: ج، ح، جَمَالٌ، حِينَ. ضع نقطة الجيم داخل جوفها وراعِ السطر والاتصال. ثم اطلب إلى المعلم مراجعة العينة."));
      }
      if (rubric[id]) panel.append(rubricForm(id,()=>award(id,panel)));
    }
    const help = rafiq(
      paragraph(stage < 4 ? routes[route].support : "خذ وقتك. بعد التسليم سأرشدك إلى الخطوة التالية."),
      stage < 4 && hasNewAudio(["path-seeds","path-growth","path-fruit"][route]) ? player(["path-seeds","path-growth","path-fruit"][route],{transcript:false}) : null,
      stage < 4 && route === 0 ? paragraph(skill.example) : null,
      stage === 4 && route === 0 ? button("أعد الشرح",()=>jump(1),true) : null);
    const scoreValue = state.practice[id] ?? state.diagnostic?.skills[id];
    const sidebar = node("aside",{class:"lesson-sidebar","aria-label":"المسار والمرجع"},
      card(heading("h2",diagnosed ? routes[route].title : "المسار الموجّه"),
        paragraph(diagnosed ? routes[route].support : "اقرأ الشرح وجرب الأمثلة، ثم أكمل التقويم التشخيصي لاختيار التدريب الذي يناسبك."),
        isScore(scoreValue) ? meter(scoreValue,100,"مستواك في المحطة") : null),
      card(heading("h2","المرجع المدرسي"),paragraph("اللغة العربية، الصف الخامس الأساسي، الجزء الأول، الوحدة الأولى، ص "+pages[id]+".")));
    const steps = node("details",{class:"lesson-steps",open:stage>1 ? "" : null},
      node("summary",{},"خطوات المحطة"),bar);
    if (stage>1) learning.prepend(steps);
    if (stage!==0) learning.append(panel);
    if (stage<=1) learning.append(card(heading("h2","خلاصة المحطة"),paragraph(notes.summary || skill.goal),
      actions(button("تدريب يناسب مستواي",()=>jump(2)),button("اختبر مهارتي",()=>jump(4),true))));
    else learning.append(actions(button("الخطوة السابقة",()=>jump(stage-1),true),
      stage<4 ? button("الخطوة التالية",()=>jump(stage+1)) : null,back()));
    if (stage<=1) learning.append(steps);
    body.replaceChildren(node("div",{class:"lesson-layout"},learning,sidebar),help);
    if (focus) title.focus();
  }
  draw(false);
}

function gamesPage() {
  const body=scene("ساحة الألعاب اللغوية",{voice:"games",showTeacher:false});
  main.querySelector(".scene-hero").classList.add("dashboard-page-title");
  const drawing = {title:"ارسم حرفك", description:"تتبّع الجيم والحاء وقارن رسمك بالنموذج."};
  const order = ["harvest","word-baskets","sun-moon","vocabulary","quill","detective","missing-word","draw","verse-nouns"];
  body.append(paragraph("العب لتتمرّن على مهارات الوحدة، وتابع نجومك في لوحة الإنجاز."),
    node("div",{class:"language-games"},order.map(id=>{
      const game = id === "draw" ? drawing : games[id];
      return node("article",{class:"card"},heading("h2",game.title),paragraph(game.description),
        link("العب الآن",screen("game-"+id)));
    })),back());
}
function drawingGame() {
  const body=scene("ارسم حرفك",{showTeacher:false});
  body.append(card(handwriting()),link("العودة إلى ساحة الألعاب",screen("games")));
}
function gamePage(id) {
  const game=games[id];
  const body=scene(game.title,{voice:id,art:"scenes/"+game.art});
  function launch(level) {
    stopAudio();
    const selected=game.pools[level];
    body.replaceChildren(quiz(selected,{
      resources: () => id === "missing-word" && level === 0 ? paragraph(expressionCloze.passage) : null,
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
  body.append(card(paragraph(voices[id] || game.description),actions(button("ابْدَأِ الْمُسْتَوَى الْأَوَّلَ",()=>launch(0)),button("ابْدَأِ الْمُسْتَوَى الثَّانِيَ",()=>launch(1),true))),
    link("الْعَوْدَةُ إِلَى الْوَاحَةِ",screen("games")));
}
function achievement() {
  const body=scene("لوحة إنجازي",{voice:hasNewAudio("achievements") ? "achievements" : null,showTeacher:false});
  main.querySelector(".scene-hero").classList.add("dashboard-page-title");
  const visited = keys.filter(id=>state.visits[id]).length;
  function assessmentResult(label, assessment) {
    const scores = keys.map(id=>assessment?.skills[id]).filter(isScore);
    return node("p",{},node("strong",{},label+" · "),scores.length
      ? percent(Math.round(scores.reduce((sum,n)=>sum+n,0)/scores.length))+" — متوسط "+arabic(scores.length)+" من ٦ مهارات"
      : "لم يُسلّم");
  }
  body.append(node("div",{class:"dashboard-stats achievement-stats"},
    [[percent(Math.round(medals()*100/keys.length)),"إتقان الوحدة"],[arabic(stars()),"النجوم"],
      [arabic(visited),"المحطات التي زرتها"],[arabic(medals()),"الثمار"]].map(([value,label])=>
      node("div",{},node("strong",{},value),node("span",{},label)))),
    card(heading("h2","تطوّري في الاختبارين"),assessmentResult("القبلي",state.diagnostic),
      assessmentResult("البعدي",state.assessment),actions(link("ابدأ القبلي",screen("diagnostic")),
        link("ابدأ البعدي",screen("assessment")),link("تفاصيل الأداء",screen("results")))));
  const report=node("p",{role:"status"});
  body.append(card(heading("h2","مستواي في كل مهارة"),heading("h3",(state.profile?.name ? state.profile.name+" — " : "")+arabic(medals())+" مِنْ ٦ ثِمَارٍ"),
    meter(medals(),6,"الثِّمَارُ الْمُكْتَسَبَةُ"),
    paragraph("التَّقَدُّمُ: "+percent(Math.round(medals()*100/6))+" · النُّجُومُ: "+arabic(stars())),
    stars() ? img("rewards/gold-star.jpg","","reward-icon") : null,
    medals()===6 ? img("rewards/book-tree-medal.jpg","شَارَةُ الْإِتْقَانِ","reward-icon") : null,
    node("ul",{class:"fruit-grid"},keys.map(id=>node("li",{},node("button",{type:"button",class:state.mastery[id]?"fruit-tile":"fruit-tile pending",
      onclick:()=>{report.textContent=skills[id].title+" — "+(state.mastery[id]?"مُكْتَمِلَةٌ":"تَحْتَاجُ إِلَى اسْتِكْمَالٍ");}},fruitArt(id),skills[id].fruit),
    node("a",{href:screen(id)},skills[id].title),paragraph(state.mastery[id]?"مُكْتَمِلَةٌ":"تَحْتَاجُ إِلَى اسْتِكْمَالٍ")))),
    report,actions(back(),link("شَهَادَةُ إِنْجَازِي",screen("certificate")),link("إِلَى لِقَاءٍ جَدِيدٍ",screen("farewell")))),
    card(heading("h2","ماذا أفعل الآن؟"),
      paragraph(state.diagnostic ? "تابع المحطات التي تحتاج إلى تدريب، ثم راجع نتيجتك في التقويم البعدي." : "ابدأ التقويم القبلي حتى تحصل على توصيات تناسب مهاراتك."),
      link(state.diagnostic ? "خريطة البستان" : "ابدأ التقويم القبلي",state.diagnostic ? home : screen("diagnostic"))));

}
function certificate() {
  const date = canCertify(state) ? state.certificate : null;
  const body=scene("حارس بستان الضاد",{voice:date && hasNewAudio("certificate") ? "certificate" : null,art:date ? "scenes/orchard-growth.webp" : "rewards/book-tree-medal.jpg"});
  if (!date) {
    body.append(card(paragraph("تَتَاحُ الشَّهَادَةُ بعد إتقان المهارات الست وتحقيق ٨٠٪ على الأقل في كل مهارة في التقويم البعدي."),
      actions(link("سَلَّةُ الْإِنْجَازِ",screen("achievements")),link("التَّقْوِيمُ الْخِتَامِيُّ",screen("assessment")),back())));
    return;
  }
  body.append(node("article",{class:"certificate printing-area"},heading("h2","شَهَادَةُ إِنْجَازٍ"),
    paragraph("رِحْلَةٌ فِي بُسْتَانِ الضَّادِ"),paragraph("تُقَدَّمُ إِلَى"),heading("h3",state.profile?.name || "حارس بستان الضاد"),
    link("أضف اسمك أو عدّله",screen("profile")),
    paragraph("تَقْدِيرًا لِإِتْمَامِ رِحْلَتِهِ التَّعْلِيمِيَّةِ فِي بُسْتَانِ الضَّادِ، وَإِتْقَانِ مَهَارَاتِ وَحْدَةِ عَظَمَةِ الْخَالِقِ."),
    heading("h3","حارس بستان الضاد"),node("img",{class:"rafiq-mini",src:"assets/images/identity/rafiq.svg",alt:"رفيق الضاد"}),paragraph(project.motto),
    node("ul",{},keys.map(id=>node("li",{},nameOf(id)))),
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
  if (Object.hasOwn(trees,id)) station(id);
  else if (id === "comprehension") location.replace(screen("reading"));
  else if (id === "results") report();
  else if (id === "story") story();
  else if (id === "profile") profile();
  else if (id === "diagnostic" || id === "assessment") assessment(id==="assessment");
  else if (id === "games") gamesPage();
  else if (id === "game-draw") drawingGame();
  else if (id.startsWith("game-") && Object.hasOwn(games,id.slice(5))) gamePage(id.slice(5));
  else if (id === "achievements") achievement();
  else if (id === "certificate") certificate();
  else if (id === "farewell") farewell();
  else if (["teacher","about"].includes(id)) location.replace(id+".html");
  else profile();
}
window.addEventListener("hashchange",navigate);
navigate();

function story() {
  const body = scene("حين احتاج البستان إليك", {art:"scenes/orchard-growth.webp",showTeacher:false});
  const chapters = [
    "في صباح هادئ، فقدت أشجار البستان نضارتها. لم يعرف أهل البستان كيف يعيدون إليها ثمارها.",
    "حطّ رفيق الضاد على غصن قريب. قال لك: لكل شجرة مهارة، وكل خطوة تتعلمها تساعد شجرة على النمو.",
    "أنت حارس البستان في هذه الرحلة. اكتشف أولًا ما تعرفه، ثم اختر شجرة وابدأ العناية بها.",
  ];
  let step = 0;
  function draw() {
    const text = node("p",{tabindex:"-1"},chapters[step]);
    body.replaceChildren(card(node("img",{class:"rafiq-mini",src:"assets/images/identity/rafiq.svg",alt:"رفيق الضاد"}),
      text,hasNewAudio("story-"+(step+1)) ? player("story-"+(step+1),{transcript:false}) : step === 0 ? player("welcome") : null,
      actions(step ? button("السابق",()=>{step--;draw();},true) : null,
        step < chapters.length-1 ? button("تابع الحكاية",()=>{step++;stopAudio();draw();}) : link("اكتشف قدراتك",screen("diagnostic")),
        link("تخطّ الحكاية",screen("diagnostic")))));
    text.focus();
  }
  draw();
}

function report() {
  const body = scene("تقرير الأداء",{art:"sections/assessment-checklist.webp",showTeacher:false});
  function bar(label, value) {
    return node("div",{class:"score-line"},node("span",{},label),
      isScore(value) ? meter(value,100,label) : null,node("strong",{},mark(value)));
  }
  const cards = keys.map(id=>{
    const before = state.diagnostic?.skills[id];
    const after = state.assessment?.skills[id];
    const delta = improvement(before,after);
    const method = id === "handwriting" ? "تقييم المعلم" : "تقييم آلي";
    const route = state.routes[id];
    const history = state.history[id] || [];
    const checks = state.selfChecks[id] || [];
    return card(heading("h3",nameOf(id)),bar("قبلي",before),bar("بعدي",after),
      paragraph(method+" · التحسن "+(delta === null ? "بانتظار درجتين قابلتين للمقارنة" : (delta > 0 ? "+" : "") + arabic(delta) + " نقطة مئوية")),
      paragraph("المحاولات: قبلي "+arabic(state.diagnostic?.attempts?.[id] || 0)+"، تكويني "+arabic(state.formative[id]?.length || 0)+"، بعدي "+arabic(state.assessment?.attempts?.[id] || 0)),
      paragraph("آخر تقويم تكويني: "+mark(state.practice[id])+" · تقويم المعلم في المحطة: "+mark(state.assessed[id])),
      id === "expression" ? paragraph("التقييم الذاتي: "+arabic(Array.isArray(checks) ? checks.filter(Boolean).length : 0)+" من ٣ بنود مراجعة") : null,
      paragraph("المسار الحالي: "+(routes[route]?.title || "بانتظار التقويم القبلي")),
      history.length ? node("details",{open:""},node("summary",{},"تغير المسار"),node("ol",{},history.map(entry=>
        node("li",{},entry.source+" — "+routes[track(entry.score)].title+" · "+percent(entry.score))))) : null,
      paragraph(state.mastery[id] ? "ثمرة الإتقان: "+skills[id].fruit : (routes[route]?.support || "ابدأ بالتقويم القبلي لهذه المهارة.")),
      link(isScore(before) ? "افتح المحطة" : "اكتشف قدراتك",screen(isScore(before) ? id : "diagnostic")));
  });
  function exportReport() {
    const {drafts,writing,...data} = state;
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const download = node("a",{href:url,download:"bustan-progress.json"});
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  body.append(node("article",{class:"printing-area report"},heading("h2","تقرير رحلة في بستان الضاد"),
    paragraph(state.profile?.name ? "اسم الطالب: "+state.profile.name : "رحلتي التعليمية"),
    bar("التقدم",Math.round(100*medals()/keys.length)),
    paragraph("الثمار "+arabic(medals())+" من ٦ · النجوم "+arabic(stars())+" · "+(medals()===6 ? "شارة إتقان المحطات" : "شارة إتقان المحطات قيد الإنجاز")),
    node("div",{class:"report-grid"},cards),
    actions(button("طباعة أو حفظ PDF",()=>window.print()),button("تصدير النتائج",exportReport,true),
      link("شهادة الإنجاز",screen("certificate")),back())));
}
