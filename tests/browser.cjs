const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.BUSTAN_TEST_URL || "http://127.0.0.1:3000/";
const skills = ["listening","reading","grammar","spelling","handwriting","expression"];
const key = "bustan-progress-v1";

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || "/usr/bin/chromium",args:["--no-sandbox"]});
  try {
    const context = await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:900},reducedMotion:"reduce"});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    const open = path => page.goto(base+path);
    const evaluateModel = () => page.evaluate(async()=>{
      const model = await import("./js/progress.js");
      return [59,60,79,80,undefined,NaN].map(model.track);
    });
    await open("index.html");
    await page.locator(".trail a[data-growth]").first().waitFor({state:"attached"});
    assert.equal(await page.locator(".trail a").count(),6);
    assert.equal(await page.locator(".station-card .station-link").count(),6);
    assert.deepEqual(await evaluateModel(),[0,1,1,2,null,null]);
    await page.locator("#mute").click();
    assert.equal(await page.locator("#mute").getAttribute("aria-pressed"),"true");
    await page.locator("#mute").click();
    await page.locator("#start-story").click();
    await page.getByRole("button",{name:"تابع الحكاية"}).click();
    assert.match(await page.locator(".card").innerText(),/حطّ رفيق/);
    await page.getByRole("link",{name:"تخطّ الحكاية"}).click();

    const cardFor = title => page.locator(".assessment-menu li").filter({hasText:title});
    await cardFor("شجرة العطاء").getByRole("button").click();
    assert.equal(await page.locator(".quiz details").count(),0);
    const audio = page.locator(".quiz audio");
    await audio.evaluate(element=>element.play());
    await audio.evaluate(element=>new Promise((resolve,reject)=>{
      if (element.readyState >= 2) resolve();
      else { element.addEventListener("loadeddata",resolve,{once:true}); element.addEventListener("error",reject,{once:true}); }
    }));
    assert.equal(await audio.evaluate(element=>element.duration > 100),true);
    await page.locator(".quiz input[type=radio]").first().check();
    await page.locator(".quiz .actions button").last().click();
    assert.match(await page.locator(".quiz .feedback").innerText(),/استمع إلى التسجيل/);
    await page.getByRole("button",{name:"احفظ وارجع إلى المهارات"}).click();
    await cardFor("شجرة الكلمات").getByRole("button").click();
    await page.locator(".quiz .target").nth(0).click();
    await page.locator(".quiz .actions button").last().click();
    await page.reload();
    await cardFor("شجرة الكلمات").getByRole("button",{name:"تابع المحاولة"}).click();
    await page.locator(".quiz .target").nth(1).click();
    await page.locator(".quiz .actions button").last().click();
    const selects = page.locator(".quiz select");
    await selects.nth(0).selectOption({label:"اسْمٌ"});
    await selects.nth(1).selectOption({label:"فِعْلٌ"});
    await selects.nth(2).selectOption({label:"حَرْفٌ"});
    await page.locator(".quiz .actions button").last().click();
    await page.locator(".quiz input[type=radio]").nth(2).check();
    await page.locator(".quiz .actions button").last().click();
    await page.locator(".quiz .target").nth(0).click();
    await page.locator(".quiz .actions button").last().click();
    await page.getByRole("button",{name:"تَسْلِيمُ الْإِجَابَاتِ"}).click();
    let saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    assert.equal(saved.diagnostic.skills.grammar,100);
    assert.equal(saved.routes.grammar,2);
    assert.equal(saved.diagnostic.skills.listening,undefined);
    await page.getByRole("button",{name:"مهارة أخرى"}).click();
    await cardFor("شجرة الحروف").getByRole("button").click();
    assert.equal(await page.locator(".rubric fieldset").count(),5);
    for (const control of await page.locator(".rubric select").all()) await control.selectOption("1");
    await page.locator(".rubric input[type=checkbox]").check();
    await page.getByRole("button",{name:"احفظ تقدير المعلم"}).click();
    saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    assert.equal(saved.diagnostic.skills.handwriting,50);
    assert.equal(saved.routes.handwriting,0);
    await open("sections.html#handwriting");
    await page.locator(".lesson-steps").evaluate(el=>{el.open=true;});
    await page.locator(".steps button").nth(3).click();
    assert.equal(await page.locator("canvas").count(),1);
    await open("index.html");
    assert.equal(await page.locator("#continue").getAttribute("href"),"sections.html#handwriting");
    await page.locator("#continue").click();
    await page.locator("canvas").waitFor();

    async function clickGameAnswers(indexes) {
      for (const i of indexes) {
        const target = page.locator(".quiz .target");
        if (await target.count()) await target.nth(i).click();
        else await page.locator(".quiz input[type=radio]").nth(i).check();
        await page.locator(".quiz .actions button").last().click();
        await page.locator(".quiz .actions button").last().click();
      }
    }
    await open("sections.html#game-word-baskets");
    await page.getByRole("button",{name:"ابْدَأِ الْمُسْتَوَى الْأَوَّلَ"}).click();
    await clickGameAnswers([0,1,2,0,1]);
    await page.getByRole("button",{name:"أَعِدِ الْمُحَاوَلَةَ"}).click();
    await clickGameAnswers([0,1,2,0,1]);
    saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    assert.deepEqual(saved.games,{"word-baskets-0":3});

    const gameData = await page.evaluate(async()=>{
      const {games} = await import("./content/activities.js");
      return games;
    });
    for (const [game, gameInfo] of Object.entries(gameData)) {
      for (const [level, pool] of gameInfo.pools.entries()) {
        await open("sections.html#game-"+game);
        await page.reload();
        await page.getByRole("button",{name:level === 0 ? "ابْدَأِ الْمُسْتَوَى الْأَوَّلَ" : "ابْدَأِ الْمُسْتَوَى الثَّانِيَ"}).click();
        for (const item of pool) {
          if (item.type === "choice") {
            const targets = page.locator(".quiz .target");
            if (await targets.count()) await targets.nth(item.correct).click();
            else await page.locator(".quiz input[type=radio]").nth(item.correct).check();
          }
          if (item.type === "fill") await page.locator(".quiz input[type=text]").fill(item.correct[0]);
          if (item.type === "match") {
            for (const [i, pair] of item.pairs.entries()) {
              await page.locator(".quiz select").nth(i).selectOption(pair[1]);
            }
          }
          if (item.type === "order") {
            for (const i of item.correct) await page.locator(".quiz .choices button").nth(i).click();
          }
          await page.locator(".quiz .actions button").last().click();
          await page.locator(".quiz .actions button").last().click();
        }
        const value = await page.evaluate(({key,game,level})=>JSON.parse(localStorage.getItem(key)).games[game+"-"+level],{key,game,level});
        assert.equal(value,3,game+" level "+level);
      }
    }
    for (const route of [0,1,2]) {
      await page.evaluate(({key,skills,route})=>{
        const scores = Object.fromEntries(skills.map(id=>[id,[20,60,100][route]]));
        localStorage.setItem(key,JSON.stringify({version:2,diagnostic:{skills:scores},routes:Object.fromEntries(skills.map(id=>[id,route]))}));
      },{key,skills,route});
      await page.reload();
      for (const id of skills) {
        await open("sections.html#"+id);
        await page.locator(".lesson-steps").evaluate(el=>{el.open=true;});
        await page.locator(".steps button").nth(2).click();
        await page.locator(".quiz > h3").waitFor();
        assert.ok((await page.locator(".quiz progress").getAttribute("max")) >= 2);
      }
    }

    await open("sections.html#reading");
    await page.locator(".lesson-steps").evaluate(el=>{el.open=true;});
    await page.locator(".steps button").nth(1).click();
    await page.locator(".quran-text span").last().waitFor();
    assert.equal(await page.locator(".quran-text span").count(),10);
    const recitation = page.getByLabel("تلاوة سورة النحل — إسلام صبحي");
    await recitation.evaluate(async audio => {
      await audio.play();
      audio.pause();
    });
    assert.ok(await recitation.evaluate(audio => audio.duration > 0));
    await open("sections.html#certificate");
    await page.getByText("بعد إتقان المهارات الست",{exact:false}).waitFor();
    await page.evaluate(({key,skills})=>{
      const four = Object.fromEntries(skills.map(id=>[id,80]));
      const mastery = Object.fromEntries(skills.map(id=>[id,new Date(2026,0,1).toISOString()]));
      localStorage.setItem(key,JSON.stringify({version:2,profile:{name:"قارئ الضاد"},diagnostic:{skills:{grammar:60}},assessment:{skills:four},mastery,certificate:new Date(2026,0,1).toISOString()}));
    },{key,skills});
    await page.reload();
    assert.match(await page.locator(".certificate").innerText(),/قارئ الضاد/);
    const pdf = await page.pdf({format:"A4"});
    assert.equal(pdf.subarray(0,4).toString(),"%PDF");
    const model = await page.evaluate(async()=>{
      const {canCertify,improvement,restore,state} = await import("./js/progress.js");
      const test = structuredClone(state);
      test.assessment.skills.listening = 79;
      return {passed:canCertify(state),failed:canCertify(test),delta:improvement(60,80),unknown:improvement(null,80),noCorrupt:null === restore("bad").diagnostic};
    });
    assert.deepEqual(model,{passed:true,failed:false,delta:20,unknown:null,noCorrupt:true});
    await open("sections.html#results");
    assert.match(await page.locator(".report").innerText(),/\+٢٠ نقطة مئوية/);
    const download = page.waitForEvent("download");
    await page.getByRole("button",{name:"تصدير النتائج"}).click();
    assert.equal((await download).suggestedFilename(),"bustan-progress.json");
    if (process.env.BUSTAN_CAPTURE) {
      fs.mkdirSync("docs/screenshots",{recursive:true});
      await page.screenshot({path:"docs/screenshots/results.png"});
    }
    await page.route("**/assets/audio/wiam/listening-story.mp3",route=>route.abort());
    await open("sections.html#diagnostic");
    await cardFor("شجرة العطاء").getByRole("button").click();
    await page.locator(".quiz audio").evaluate(element=>element.play().catch(()=>{}));
    await page.getByText("تعذّر تشغيل التسجيل",{exact:false}).waitFor();
    await page.locator(".quiz input[type=radio]").first().check();
    await page.locator(".quiz .actions button").last().click();
    assert.match(await page.locator(".quiz .feedback").innerText(),/استمع إلى التسجيل/);
    await page.unroute("**/assets/audio/wiam/listening-story.mp3");
    await context.setOffline(true);
    await assert.rejects(open("references.html"),/ERR_INTERNET_DISCONNECTED/);
    await context.setOffline(false);
    await open("index.html");
    await page.evaluate(key=>localStorage.setItem(key,'{"version":2,"routes":[],"practice":null,"diagnostic":{"skills":[]}}'),key);
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:880});
      for (const path of ["index.html","sections.html#diagnostic","sections.html#results","teacher-guide.html","about.html","references.html","voice-review.html"]) {
        assert.equal((await open(path))?.status() ?? 200,200);
        assert.equal(await page.locator("html").getAttribute("dir"),"rtl");
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false,path+" overflows at "+width);
      }
    }
    if (process.env.BUSTAN_CAPTURE) {
      await open("index.html");
      await page.screenshot({path:"docs/screenshots/home.png"});
      await page.locator(".garden-map").evaluate(el=>{el.open=true;});
      await page.locator(".trail").screenshot({path:"docs/screenshots/map.png"});
    }
    assert.deepEqual(errors,[]);
    console.log("Browser checks passed: 6 stations × 3 routes, resume, audio playback and gate, assessment and rubric, all quiz game levels, report export, certificate/PDF, 4 RTL widths.");
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
