for (const control of document.querySelectorAll("[data-print]")) {
  control.addEventListener("click", () => {
    const section = document.getElementById(control.dataset.print);
    if (!section) {
      window.print();
      return;
    }
    section.classList.add("print-selected");
    try { window.print(); }
    finally { section.classList.remove("print-selected"); }
  });
}

let closedDetails = [];
window.addEventListener("beforeprint", () => {
  closedDetails = Array.from(document.querySelectorAll(".academic details:not([open])"));
  for (const detail of closedDetails) detail.open = true;
});
window.addEventListener("afterprint", () => {
  for (const detail of closedDetails) detail.open = false;
  closedDetails = [];
});
