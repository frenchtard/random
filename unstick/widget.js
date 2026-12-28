const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const P = (light, dark) => ({ light, dark }), MIN = 60000, HOUR = 3600000;
// Each press moves on to the next world. disc: the button, side: its edge, on: the word on it
const WORLDS = [
  { ground: P("#99EBAA", "#042F12"), ink: P("#04270F", "#E7F7E9"), disc: "#FF6A4D", side: "#B52F17", on: "#2A0700" },
  { ground: P("#FFCCDB", "#460E25"), ink: P("#470A21", "#FFEAF0"), disc: "#2F5BFF", side: "#1733A0", on: "#FFFFFF" },
  { ground: P("#A9DCFF", "#06283F"), ink: P("#052438", "#E6F4FF"), disc: "#FF6BA8", side: "#B8286A", on: "#3A0520" },
  { ground: P("#FFE066", "#3A2C00"), ink: P("#2B2000", "#FFF5D0"), disc: "#7A3CF0", side: "#4A1BA3", on: "#FFFFFF" },
  { ground: P("#DCCBFF", "#25104A"), ink: P("#1F0B42", "#F1EAFF"), disc: "#FF8A1F", side: "#B35300", on: "#2B1200" },
];
const STEPS = {
  body: ["Drink some water", "Stand up and stretch", "Wash your face", "Open a window", "Step outside briefly", "Have a small snack", "Put on one song", "Walk to the door", "Roll your shoulders", "Change your socks"],
  tidy: ["Put 5 things away", "Rescue one mug", "Bin 3 things", "Clear one corner", "Half make the bed", "Wipe one surface", "Pile up the laundry", "Wash 3 dishes", "Empty one bag", "Take out the trash"],
  head: ["Write what bugs you", "Open the scary thing", "Reply to one text", "Do one bit badly", "Name the next bit", "Get your stuff out", "Write one bad line", "Close 5 tabs", "Pick the tiniest job", "Find that one file"],
  night: ["Plug in your phone", "Brush your teeth", "Dim the lights", "Lay out clothes", "Get into bed", "Set one alarm"],
};
const hourOf = ctx => Number(new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
// Old steps fade away by themselves: nothing waits, nothing is late.
const phaseOf = ({ state: s, now }) => {
  if (s.phase === "pick") return now - s.at < 3 * HOUR ? "pick" : "idle";
  if (s.phase === "run") return now < s.end ? "run" : now - s.end < 3 * HOUR ? "over" : "idle";
  if (s.phase === "done") return now - s.at < HOUR / 2 ? "done" : "idle";
  return "idle";
};
const show = (ctx, step) => {
  const s = ctx.state, all = [...STEPS.body, ...STEPS.tidy, ...STEPS.head].filter(x => x !== step && !s.recent.includes(x));
  s.recent = [step, ...s.recent].slice(0, 8); s.step = step; s.phase = "pick"; s.at = ctx.now; s.world = (s.world + 1) % WORLDS.length;
  s.others = [0, 1, 2].map(() => all.splice(Math.floor(Math.random() * all.length), 1)[0]);
};
const draw = (ctx, kind) => {
  const h = hourOf(ctx), pool = STEPS[kind] ?? (h >= 22 || h < 5 ? STEPS.night : [...STEPS.body, ...STEPS.tidy, ...STEPS.head]);
  const left = pool.filter(x => !ctx.state.recent.includes(x)), from = left.length ? left : pool.filter(x => x !== ctx.state.step);
  show(ctx, from[Math.floor(Math.random() * from.length)]);
};
const start = ctx => Object.assign(ctx.state, { phase: "run", at: ctx.now, end: ctx.now + settingsOf(ctx).focusLength * MIN });

widget = {
  layout: 2,
  settings: { focusLength: { title: "Focus (minutes)", type: "number", min: 2, max: 15, step: 1, default: 5 } },
  initialState: { phase: "idle", step: "", at: 0, end: 0, world: 0, recent: [], others: ["Drink some water", "Put 5 things away", "Reply to one text"] },
  refreshMinutes: 360,
  leftOut: { small: ["kind", "take"], medium: ["kind", "take"], large: ["take", "swap"], extraLarge: ["swap"] },
  timeline(ctx) {
    const s = ctx.state, p = phaseOf(ctx), at = [];
    if (p === "pick") at.push(s.at + 3 * HOUR);
    if (p === "done") at.push(s.at + HOUR / 2);
    if (p === "run") for (let t = s.end; t > ctx.now; t -= MIN) at.push(t);
    if (p === "run" || p === "over") at.push(s.end + 3 * HOUR);
    return at.sort((a, b) => a - b).map(t => ({ at: t + 500, state: {} }));
  },
  relevantNow: ctx => ["run", "over"].includes(phaseOf(ctx)),
  actions: {
    press(ctx) {   // the one big button: a step, start, done, and round again
      const p = phaseOf(ctx);
      if (p === "pick") start(ctx);
      else if (p === "run" || p === "over") Object.assign(ctx.state, { phase: "done", at: ctx.now });
      else draw(ctx);
    },
    swap(ctx) { draw(ctx); },
    kind(ctx, { kind }) { draw(ctx, kind); },
    take(ctx, { step }) { show(ctx, step); },
    more(ctx) { start(ctx); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const s = ctx.state, f = ctx.family, p = phaseOf(ctx), w = WORLDS[s.world], mins = settingsOf(ctx).focusLength;
    const gray = { light: w.ink.light + "BF", dark: w.ink.dark + "BF" };
    const t = (x, font, weight, o = {}) => Text(x, { font, weight, color: w.ink, lineLimit: 1, ...o });
    const root = { containerBackground: { linear: [w.ground, w.ground] }, tint: w.ink, color: w.ink, design: "rounded", lineGap: 2, padding: 4, ...FULL };
    const total = Math.max(1, Math.round((s.end - s.at) / MIN)), n = p === "run" || p === "over" ? total : mins;
    const left = p === "run" ? Math.ceil((s.end - ctx.now) / MIN) : p === "over" ? 0 : n;
    const word = { idle: "Unstick me", pick: "Start", over: "Done", done: "Next" }[p];
    const clock = font => Text({ timerInterval: [s.at, s.end], countsDown: true, font, weight: "bold", color: w.on, monospacedDigit: true, textAlign: "center", fixedSize: true, lineLimit: 1 });

    // The button: a ring with 1 piece for each minute, and a disc that stands up until the time runs
    const button = d => {
      const tiny = d < 100, line = d > 150 ? 8 : tiny ? 4 : 6, inner = d - line * 2 - (tiny ? 10 : 20), up = p === "run" ? 0 : d > 150 ? 6 : tiny ? 2 : 4, big = d > 150 ? 28 : tiny ? 15 : 20;
      const rays = Array.from({ length: 16 }, (_, i) => { const a = i / 8 * Math.PI, r = i % 2 ? 0.46 : 0.49, x = Math.cos(a), y = Math.sin(a); return [["M", 0.5 + x * 0.425, 0.5 + y * 0.425], ["L", 0.5 + x * r, 0.5 + y * r]]; }).flat();
      const ring = p === "done" ? Path({ d: rays, stroke: w.ink, lineWidth: line, lineCap: "round", width: d, height: d })
        : ZStack({ width: d, height: d }, Array.from({ length: n }, (_, i) => Circle({ trim: [(i + 0.12) / n, (i + 0.88) / n], rotation: -90, stroke: i < left ? w.ink : { color: w.ink, opacity: 0.2 }, lineWidth: line, lineCap: "round", width: d - line, height: d - line })));
      return Button({ action: "press", style: "plain", width: d, height: d },
        ZStack({ width: d, height: d }, ring,
          Circle({ fill: w.side, width: inner, height: inner, offset: { x: 0, y: up } }),
          ZStack({ width: inner, height: inner, background: w.disc, clip: "circle", offset: { x: 0, y: -up }, accentable: true },
            p === "run" ? VStack({ spacing: 2 }, clock(big), tiny ? null : Text("Done", { font: 15, weight: "semibold", color: w.on }))
              : p === "done" ? Icon("check", { font: big + 20, style: "bold", color: w.on, label: "Done. Next step", effect: { value: s.at } })
              : p === "idle" && tiny ? Text("Go", { font: 20, weight: "bold", color: w.on })
              : p === "idle" ? VStack({ spacing: 0 }, Text("Unstick", { font: big, weight: "bold", color: w.on }), Text("me", { font: big, weight: "bold", color: w.on }))
              : Text(word, { font: big, weight: "bold", color: w.on }))));
    };
    const quiet = (label, action, args, o = {}) => Button({ action, args, style: "plain" }, HStack({ spacing: 6, height: 32, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: w.ink, opacity: 0.3 }, width: 1 }, ...o }, t(label, 15, "semibold")));
    const again = p === "over" ? quiet(mins + " more min", "more") : quiet("Something else", "swap");
    const title = p === "idle" ? "Stuck?" : p === "done" ? "Unstuck" : s.step;
    const under = { idle: "One tiny step, " + mins + " minutes", pick: "Just " + mins + " minutes", run: "Stop when it ends", over: "Time's up", done: s.step }[p];

    if (f === "small") {
      const side = p === "over" ? ["plus", "more", "More minutes"] : ["shuffle", "swap", "Something else"];
      return VStack({ ...root, spacing: 4 },
        VStack({ height: 42, ...LEFT, frameAlign: "topLeading" }, t(title, p === "idle" || p === "done" ? 28 : 15, "bold", { lineLimit: p === "idle" || p === "done" ? 1 : 2 })),
        HStack({ align: "bottom", spacing: 0, height: 80, margin: { horizontal: -4, bottom: -4 } },
          p === "idle" || p === "done" ? null : Button({ action: side[1], style: "plain" }, Icon(side[0], { label: side[2], font: 17, weight: "bold", color: w.ink, width: 36, height: 36, clip: "circle", border: { color: { color: w.ink, opacity: 0.3 }, width: 1 } })),
          Spacer({ minLength: 0 }), button(80)));
    }
    if (f === "medium") {
      const open = p === "pick" || p === "run" || p === "over";
      return HStack({ ...root, spacing: 16 },
        VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "topLeading" },
          t(title, open ? 20 : 28, "bold", { lineLimit: 2 }), t(under, 15, "regular", { color: gray, lineLimit: open ? 1 : 2 }),
          Spacer({ minLength: 0 }), open ? VStack({ margin: { leading: -4, bottom: -4 } }, again) : null),
        VStack({ margin: { vertical: -4, trailing: -4 } }, button(130)));
    }
    const words = VStack({ align: "leading", spacing: 6, height: 92, ...LEFT, frameAlign: "topLeading" }, t(title, 28, "bold", { lineLimit: 2 }), t(under, 15, "regular", { color: gray }));
    const wide = { maxWidth: "infinity", padding: 0 };
    const kinds = p === "over" ? HStack({ height: 32, margin: { horizontal: -4 } }, quiet(mins + " more min", "more", undefined, wide))
      : HStack({ spacing: 8, height: 32, margin: { horizontal: -4 } }, [["Body", "body"], ["Tidy", "tidy"], ["Head", "head"]].map(([label, kind]) => quiet(label, "kind", { kind }, wide)));
    const others = VStack({ align: "leading", spacing: 10, ...LEFT }, t("Or one of these", 17, "semibold"),
      s.others.map(step => Button({ action: "take", args: { step }, style: "plain" }, HStack({ spacing: 8, height: 34, maxWidth: "infinity" }, t(step, 15, "semibold", LEFT), Icon("arrow-right", { font: 17, color: gray })))));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ ...FULL }, button(290)), VStack({ align: "leading", spacing: 16, ...FULL }, words, others, kinds));
    const xl = f === "extraLarge";
    return VStack({ ...root, spacing: 16 }, words, button(xl ? 184 : 162), kinds, xl ? others : null);
  },
};
