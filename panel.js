// The strip's Adjust panel: tabs, lists of choices, and the show stepping back to make room so you can watch what each change does.
(function (root) {
  "use strict";

  /** Where the show goes while the panel is open: { x, y, k }, the last its scale. `side`: the panel stands to the right instead of along the bottom. */
  function seat({ w, h }, { side, panel, strip }, gap = 16) {
    const room = { w: side ? w - panel : w, h: h - strip - (side ? 0 : panel) };
    const k = Math.max(0.05, Math.min(1, (room.w - gap * 2) / w, (room.h - gap * 2) / h));
    // An upright picture over a panel leaves half the width free. It keeps left, and what's on goes beside it.
    const beside = !side && w * k < room.w * 0.6;
    return { k, beside, x: beside ? gap : (room.w - w * k) / 2, y: Math.max(gap, (room.h - h * k) / 2) };
  }

  /** A row of choices, one of which holds. Works like a menu: `value`, `onchange`, and `match(text)` to say what the first one, "", comes to. */
  function chooser(box, list) {
    const chips = new Map(), self = { onchange: null, match(text) { chips.get("").label.textContent = text; }, get hidden() { return box.hidden; }, set hidden(v) { box.hidden = v; }, chips };
    for (const { id, name } of [{ id: "", name: "Match" }, ...list]) {
      const chip = document.createElement("label"), input = document.createElement("input"), label = document.createElement("span");
      Object.assign(input, { type: "radio", name: box.id, value: id });
      input.onchange = () => { if (self.onchange) self.onchange(); };
      label.textContent = name;
      chip.append(input, label);
      box.querySelector(".chips").append(chip);
      chips.set(id, { input, label });
    }
    Object.defineProperty(self, "value", {
      get: () => { for (const [id, { input }] of chips) if (input.checked) return id; return ""; },
      set: (id) => { (chips.get(id) || chips.get("")).input.checked = true; },
    });
    self.value = "";
    return self;
  }

  /** `stage` is what steps back; `onmove` runs whenever the panel opens, closes or changes size. */
  function create({ panel, strip, stage, title, toggle, onmove }) {
    const tabs = [...panel.querySelectorAll("[role=tab]")], sheets = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls"))), page = document.documentElement;
    let open = false, at = 0, shelf = { down: 0, side: 0 };

    function pick(i, focus) {
      at = i;
      tabs.forEach((t, j) => { t.setAttribute("aria-selected", j === i); t.tabIndex = j === i ? 0 : -1; sheets[j].hidden = j !== i; });
      if (focus) tabs[i].focus();
    }
    tabs.forEach((t, i) => { t.onclick = () => pick(i); });
    panel.querySelector("[role=tablist]").onkeydown = (e) => {
      const seen = tabs.map((_, i) => i).filter((i) => !tabs[i].hidden), k = seen.indexOf(at);
      const to = { ArrowRight: seen[(k + 1) % seen.length], ArrowLeft: seen[(k - 1 + seen.length) % seen.length], Home: seen[0], End: seen[seen.length - 1] }[e.key];
      if (to !== undefined) { e.preventDefault(); pick(to, true); }
    };

    function place() {
      page.style.setProperty("--strip", `${strip.offsetHeight}px`);
      fitTitle();
      if (shelf.down) { const s = seat({ w: innerWidth, h: innerHeight }, { side: true, panel: shelf.side, strip: shelf.down }); stage.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.k})`; return; }
      if (!open) { stage.style.transform = ""; return; }
      const side = getComputedStyle(panel).getPropertyValue("--side").trim() === "1";
      const s = seat({ w: innerWidth, h: innerHeight }, { side, panel: side ? panel.offsetWidth : panel.offsetHeight, strip: strip.offsetHeight });
      stage.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.k})`;
      document.body.classList.toggle("beside", s.beside);
      page.style.setProperty("--beside", `${s.x + innerWidth * s.k + 16}px`);
      page.style.setProperty("--above", `${innerHeight - strip.offsetHeight - (side ? 0 : panel.offsetHeight)}px`);
    }

    /** The title's letters are as wide as there's room for. */
    function fitTitle() {
      for (const wide of [125, 112, 100, 88, 75, 62, 50]) { title.style.fontStretch = `${wide}%`; if (title.scrollWidth <= title.clientWidth) return; }
    }

    const self = {
      get open() { return open; },
      show(on) {
        if (on === open) return;
        const had = panel.contains(document.activeElement);
        open = on;
        document.body.classList.toggle("adjusting", on);
        panel.inert = !on;
        toggle.setAttribute("aria-expanded", on);
        toggle.textContent = on ? "Done" : "Adjust";
        onmove(); place();
        if (!on && had) toggle.focus();
      },
      /** Which tabs make sense now, by the name of their sheet. */
      offer(names) {
        tabs.forEach((t, i) => { t.hidden = !names.includes(sheets[i].id); });
        tabs[0].parentNode.classList.toggle("lone", names.length < 2);
        if (tabs[at].hidden) pick(tabs.findIndex((t) => !t.hidden));
      },
      /** Something `down` px high stands along the bottom and something `side` px wide on the right, and the show steps back to what's left. 0: they're gone. */
      shelve(to) { if (to.down !== shelf.down || to.side !== shelf.side) { shelf = to; place(); } },
      place, fitTitle,
    };
    panel.inert = true;
    pick(0);
    toggle.onclick = () => self.show(!open);
    stage.addEventListener("click", () => self.show(false));
    const watch = new ResizeObserver(() => { onmove(); place(); });
    watch.observe(strip); watch.observe(panel);
    new ResizeObserver(fitTitle).observe(title.parentNode);
    document.fonts?.ready.then(fitTitle);
    return self;
  }

  const Panel = { seat, chooser, create };
  if (typeof module !== "undefined" && module.exports) module.exports = Panel; else root.Panel = Panel;
})(typeof self !== "undefined" ? self : this);
