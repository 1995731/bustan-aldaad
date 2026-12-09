import { arabic, preferenceDefaults, save, state } from "./progress.js";

const root = document.documentElement;
const muteButton = document.querySelector("#mute");
const triggers = document.querySelectorAll("[data-settings]");
let dialog;

function apply() {
  root.style.setProperty("--font-size", state.fontSize + "%");
  root.dataset.theme = state.theme;
  root.toggleAttribute("data-reduced", state.reduced);
  muteButton?.setAttribute("aria-pressed", String(state.muted));
  for (const audio of document.querySelectorAll("audio")) {
    audio.volume = state.volume;
    audio.muted = state.muted;
  }
  if (!dialog) return;
  dialog.querySelector("#settings-font").value = state.fontSize;
  dialog.querySelector("#settings-font-value").value = arabic(state.fontSize) + "٪";
  dialog.querySelector("#settings-sound").checked = !state.muted;
  dialog.querySelector("#settings-motion").checked = state.reduced;
  dialog.querySelector("input[name=theme][value=" + state.theme + "]").checked = true;
}

function change(values) {
  Object.assign(state, values);
  save();
  apply();
}

if (triggers.length) {
  dialog = document.createElement("dialog");
  dialog.className = "settings-dialog";
  dialog.setAttribute("aria-labelledby","settings-title");
  dialog.innerHTML = `
    <form method="dialog">
      <header class="settings-heading"><h2 id="settings-title">الإعدادات</h2></header>
      <div class="settings-row settings-font">
        <label for="settings-font">حجم الخط</label>
        <input id="settings-font" type="range" min="90" max="130" step="10" value="100">
        <output id="settings-font-value" for="settings-font"></output>
      </div>
      <label class="settings-row">
        <span>تشغيل الصوت <small>التسجيلات الصوتية في الدروس</small></span>
        <input id="settings-sound" type="checkbox" role="switch">
      </label>
      <label class="settings-row">
        <span>تقليل الحركة <small>يخفّف الحركات والانتقالات</small></span>
        <input id="settings-motion" type="checkbox" role="switch">
      </label>
      <fieldset class="settings-theme">
        <legend>مظهر الموقع</legend>
        <label><input name="theme" type="radio" value="light">فاتح</label>
        <label><input name="theme" type="radio" value="dark">داكن</label>
      </fieldset>
      <button type="button" class="button secondary settings-reset">إعادة الإعدادات الافتراضية</button>
      <p class="settings-note">تُحفظ اختياراتك في هذا المتصفح.</p>
      <button class="button settings-done" autofocus>تم</button>
    </form>`;
  document.body.append(dialog);
  for (const trigger of triggers) trigger.addEventListener("click", () => {
    apply();
    dialog.showModal();
  });
  dialog.querySelector("#settings-font").addEventListener("input", event => change({fontSize:Number(event.target.value)}));
  dialog.querySelector("#settings-sound").addEventListener("change", event => change({muted:!event.target.checked}));
  dialog.querySelector("#settings-motion").addEventListener("change", event => change({reduced:event.target.checked}));
  dialog.querySelector(".settings-theme").addEventListener("change", event => change({theme:event.target.value}));
  dialog.querySelector(".settings-reset").addEventListener("click", () => change(preferenceDefaults));
}
muteButton?.addEventListener("click", () => change({muted:!state.muted}));
document.addEventListener("bustan:mutechange", apply);
apply();
