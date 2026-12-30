// The behaviour of ink on ordinary songs. No frame history: a seek, a replay and
// an exported clip use the same poses. Time is relative to each word's onset.
(function (root) {
  "use strict";
  const { cos, sin, exp, PI } = Math;
  const unit = u => Math.max(0, Math.min(1, u));
  const smooth = u => u * u * (3 - 2 * u);

  // The original fifteen entrance names remain the director's vocabulary.
  // Local movement is measured in ems. Long flights are foreshortened as the
  // gaps close up. At 0 the type has already reached its reading position.
  function pose(name, u, flight, hand = 1, force = 1) {
    const far = unit(-u / flight), x = far * (2 - far);
    let dx = 0, dy = 0, turn = 0, sx = 1, sy = 1, hop = 0, tip = 0, give = 0, opacity = 1;
    if (u < 0) {
      // An approaching word is just the underprint until it makes contact.
      const f = far * far, drop = far * (1.7 - 0.7 * far);
      opacity = 1 - smooth(far);
      switch (name) {
        case "stamp": dy = -drop * .82; sy += .17 * x; turn = -.035 * f; break;
        case "whip": dx = 1.65 * drop; sx += .65 * x; sy -= .18 * x; break;
        case "hurl": dx = -.9 * drop; dy = -.38 * sin(PI * far); turn = -.67 * x; break;
        case "punch": sx = sy = 1 - .82 * x; break;
        case "drift": dy = .24 * f; dx = -.075 * f; turn = hand * .055 * f; break;
        case "flip": sy = Math.max(.07, cos(PI * far / 2)); dy = -.32 * x; break;
        case "rise": dy = .64 * x; sx -= .21 * x; sy += .26 * x; break;
        case "swing": dx = -.85 * sin(far); dy = -.85 * (1 - cos(far)); turn = .68 * far; break;
        case "skid": dx = -1.6 * x; dy = -.07 * f; turn = .086 * far; break;
        case "plunge": dy = -1.55 * drop; sx -= .15 * x; sy += .41 * x; break;
        case "launch": dy = 1.55 * drop; sx -= .18 * x; sy += .39 * x; break;
        case "tumble": dx = -.6 * drop; dy = -.7 * x; turn = -1.6 * x; break;
        case "squash": sx += .4 * x; sy -= .87 * x; break;
        case "unfold": sx = Math.max(.08, cos(PI * far / 2)); sy += .12 * f; break;
        default: sx = sy = 1 + .83 * drop;
      }
    } else if (u < .82) {
      // Separate the rigid mass (dx, dy, turn, scale) from a letter's
      // movement relative to its baseline (hop, tip and compression).
      const ring = (hz, decay) => sin(hz * u) * exp(-decay * u);
      const pulse = d => (u / d) * exp(1 - u / d);
      switch (name) {
        case "stamp": give = .095 * pulse(.021); break; // ink meets paper, stays there
        case "whip": dx = -.075 * ring(24, 13); sx += .065 * ring(26, 13); break;
        case "hurl": turn = .064 * ring(21, 9); hop = -.048 * pulse(.064); break;
        case "punch": sx = sy = 1 + .084 * ring(31, 11); break;
        case "drift": hop = -.03 * pulse(.19); tip = .014 * hand * ring(7, 4); break;
        case "flip": sy = 1 + .105 * ring(26, 10); break;
        case "rise": hop = -.065 * ring(14, 6); give = -.057 * ring(19, 7); break;
        case "swing": turn = -.084 * ring(13, 5); dx = .056 * ring(13, 5); break;
        case "skid": dx = .076 * pulse(.048); turn = -.026 * pulse(.052); break;
        case "plunge": give = .145 * pulse(.028); hop = -.032 * ring(28, 12); break;
        case "launch": dy = -.078 * ring(18, 8); sy = 1 + .064 * pulse(.063); break;
        case "tumble": tip = .12 * hand * ring(22, 8); hop = -.074 * Math.abs(ring(19, 8)); break;
        case "squash": give = -.185 * ring(20, 7); hop = -.059 * ring(20, 7); break;
        case "unfold": sx = 1 + .114 * ring(20, 9); tip = hand * .032 * ring(24, 7); break;
        default: sx = sy = 1 - .061 * ring(30, 14); give = .07 * pulse(.035);
      }
      force *= 1 - smooth(unit((u - .55) / .27));
    }
    return [dx * force, dy * force, turn * force, 1 + (sx - 1) * force, 1 + (sy - 1) * force,
      hop * force, tip * force, give * force, opacity];
  }

  // A complete look owns the finish. Otherwise follow the genre the user
  // picked. Vibes and cover colours stay with the existing palette engine.
  const surfaces = {
    pop: "screenprint", haze: "glass", heavy: "steel", neon: "phosphor",
    street: "press", groove: "enamel", hush: "book", indie: "screenprint",
    punk: "press", silk: "glass", jazz: "book", country: "press",
    retro: "enamel", hyper: "steel",
  };
  const finishes = {
    riso: "screenprint", swiss: "book", super: "enamel", scissors: "press",
    phosphor: "phosphor", flyer: "steel", bill: "press", wide: "glass",
    cyan: "screenprint", nocturne: "book",
  };
  const face = (genre, look) => finishes[look] || surfaces[genre] || "screenprint";
  const hex = c => typeof c === "string" && /^#[\da-f]{6}$/i.test(c);

  // One palette per shot. All the mixes stay on the ink side of the
  // background and inherit its hue, including black-and-white releases.
  function stock(kind, way, blend) {
    const hero = way.hero;
    if (![hero, way.a, way.b, way.ground].every(hex)) return null;
    const edge = (c, a) => blend(hero, c, a);
    return { kind, hero, lip: edge(way.ground, .125), shade: edge(way.ground, .23),
      warm: edge(way.a, .24), cool: edge(way.b, .205), faint: edge(way.b, .09) };
  }

  // Applied only to live, solid principal type, never to a mask, stroke,
  // shadow, custom colour or artwork. The baseline of the live glyph is y=0.
  function coat(g, ink, asc, t) {
    if (!ink || ink.kind === "book" || g.fillStyle !== ink.hero || asc < 15) return;
    const { hero, lip, shade, warm, cool, faint } = ink;
    const s = g.createLinearGradient(0, -asc, 0, asc * .12);
    const stop = (p, c) => s.addColorStop(p, c);
    const band = .42 + .09 * sin(t * 1.8);
    switch (ink.kind) {
      case "steel":
        stop(0, cool); stop(.05, hero); stop(band - .04, lip); stop(band, hero);
        stop(band + .008, shade); stop(band + .038, cool); stop(.74, hero); stop(.9, warm); stop(1, hero);
        break;
      case "glass":
        stop(0, hero); stop(.04, cool); stop(band, faint); stop(band + .017, hero);
        stop(band + .066, warm); stop(.87, hero); stop(1, faint);
        break;
      case "phosphor":
        for (let i = 0; i < 13; i++) {
          stop(i / 13, cool); stop((i + .23) / 13, hero); stop((i + .87) / 13, hero);
        }
        stop(1, cool); break;
      case "enamel":
        stop(0, warm); stop(.085, hero); stop(.38, hero); stop(.41, faint);
        stop(.84, warm); stop(.87, lip); stop(.91, hero); stop(1, cool);
        break;
      case "press":
        stop(0, shade); stop(.035, hero); stop(.83, hero); stop(.89, lip); stop(.91, cool); stop(1, hero);
        break;
      default:
        stop(0, warm); stop(.21, hero); stop(.68, hero); stop(.685, faint); stop(1, cool);
    }
    g.fillStyle = s;
  }

  // How far the second ink sits from the face. The size of an accent is
  // tied to the shorter edge of the type, never to the size of the viewport.
  function register(kind, enter, jolt, scale) {
    const k = Math.min(1, Math.max(0, jolt));
    const d = scale * (.024 + k * .047);
    switch (kind) {
      case "book": return [d * .2, d * .26];
      case "steel": return [d * .47, d * 1.14];
      case "phosphor": return [d * 1.35, 0];
      case "glass": return [-d * .48, d * .52];
      case "press": return [enter === "skid" ? -d : d * .12, d * .88];
      case "enamel": return [d * .8, d];
      default: return [d, -d * .52];
    }
  }

  const api = { pose, face, stock, coat, register };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Effects = api;
})(typeof window !== "undefined" ? window : globalThis);
