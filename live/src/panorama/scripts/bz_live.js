"use strict";
// BazingaLock Live: a personal handicap. Nothing happens until the local player's K/D (read live from his own
// top-bar portrait) crosses TIERS[0]; past it, bazinga cards start swooping across the screen and every kill
// pops one with the bazinga clip. The further above the line, the more often. Everything moves or fades:
// nothing sits still on the screen. Loaded by our copy of citadel_hud_modifier_message (always loaded; the keyboard overlay mod uses it too).
(function () {
 const TEST = false;   // true: always at max tier, cards every few seconds, K/D readout + errors on screen
 try {
  const TIERS = [1.5, 2.0, 2.5];   // K/D (kills per death) where tiers 1, 2 and 3 start
  const MIN_KILLS = 3;             // ...and only once he has at least this many kills
  const CARDS = ["s2r://panorama/images/bz/card_png.vtex", "s2r://panorama/images/bz/true_png.vtex"];  // bazinga, True...
  const SOUND = "VisualNovel.PlayAs2D";  // an unused test-tone event; its sound file is replaced by bazinga
  // seconds between flybys per tier (random within the range)
  const GAPS = TEST ? { 1: [2, 4], 2: [2, 4], 3: [2, 4] } : { 1: [20, 40], 2: [8, 16], 3: [3, 7] };
  const VOLLEY = { 1: 1, 2: 2, 3: 3 };
  // "level" runs 0..1 as K/D goes from TIERS[0] to LEVEL_FULL, and drives the fading pattern and tunnel vision
  const LEVEL_FULL = 3.5;
  const TILE_MAX = 0.2;       // opacity of each of the two drifting tile layers at full level
  const VIGNETTE_MAX = 0.9;   // darkness of the screen edges at full level   // cards per flyby at each tier, launched a beat apart

  let top = $.GetContextPanel();
  while (top.GetParent()) top = top.GetParent();
  for (const c of top.Children()) if (c && c.IsValid() && String(c.id).startsWith("BzLiveLayer")) c.DeleteAsync(0);
  const layer = $.CreatePanel("Panel", top, "BzLiveLayer" + Date.now(), { hittest: "false" });
  Object.assign(layer.style, { width: "100%", height: "100%", zIndex: "90" });

  // the fading pattern: two tiled layers (bazinga, True) drifting different ways, and a dark vignette
  const tiles = CARDS.map((img, i) => {
   const t = $.CreatePanel("Panel", layer, "", { hittest: "false" });
   Object.assign(t.style, { width: "100%", height: "100%", backgroundImage: `url("${img}")`, backgroundRepeat: "repeat",
    backgroundSize: i ? "220px 220px" : "160px 160px", opacity: "0" });
   return t;
  });
  const vignette = $.CreatePanel("Panel", layer, "", { hittest: "false" });
  Object.assign(vignette.style, { width: "100%", height: "100%", opacity: "0",
   backgroundColor: "gradient( radial, 50% 50%, 0% 0%, 75% 75%, from( #00000000 ), color-stop( 0.55, #00000000 ), to( #000000ff ) )" });
  let level = 0, shown = 0, drift = 0;
  (function animate() {   // ease the shown level toward the real one and drift the tiles, 20 times a second
   if (!layer.IsValid()) return;
   shown += (level - shown) * 0.05; drift += 1;
   tiles[0].style.opacity = String(TILE_MAX * shown);
   tiles[1].style.opacity = String(TILE_MAX * shown);
   tiles[0].style.backgroundPosition = `${drift % 160}px ${(drift * 0.5) % 160}px`;
   tiles[1].style.backgroundPosition = `${-(drift * 0.7) % 220}px ${(drift * 0.9) % 220}px`;
   vignette.style.opacity = String(VIGNETTE_MAX * shown);
   $.Schedule(0.05, animate);
  })();

  let readout = null;
  if (TEST) {
   readout = $.CreatePanel("Label", layer, "", { text: "bazinga live: waiting" });
   Object.assign(readout.style, { color: "#ffd000", fontSize: "20px", margin: "40px 0px 0px 40px", textShadow: "0px 0px 4px 3.0 #000000" });
  }

  const bazinga = () => { try { $.DispatchEvent("PlaySoundEffect", SOUND); } catch (e) {} };

  // his own portrait in the top bar carries the LocalPlayer class and his kills/deaths labels
  let portrait = null;
  function readKD() {
   if (!portrait || !portrait.IsValid()) {
    portrait = null;
    for (const p of top.FindChildrenWithClassTraverse("LocalPlayer")) {
     if (p.FindChildrenWithClassTraverse("kills").length && p.FindChildrenWithClassTraverse("deaths").length) { portrait = p; break; }
    }
    if (!portrait) return null;
   }
   const k = parseInt(portrait.FindChildrenWithClassTraverse("kills")[0].text, 10);
   const d = parseInt(portrait.FindChildrenWithClassTraverse("deaths")[0].text, 10);
   return isNaN(k) || isNaN(d) ? null : { k, d };
  }
  function levelOf(s) {
   if (TEST) return 0.5 + 0.5 * Math.sin(Date.now() / 4000);   // test: sweeps the whole range every ~25 s
   if (!s || s.k < MIN_KILLS) return 0;
   const kd = s.k / Math.max(1, s.d);
   return Math.max(0, Math.min(1, (kd - TIERS[0]) / (LEVEL_FULL - TIERS[0])));
  }
  function tierOf(s) {
   if (TEST) return 3;
   if (!s || s.k < MIN_KILLS) return 0;
   const kd = s.k / Math.max(1, s.d);
   return kd >= TIERS[2] ? 3 : kd >= TIERS[1] ? 2 : kd >= TIERS[0] ? 1 : 0;
  }

  const screen = () => ({ w: layer.actuallayoutwidth / (layer.actualuiscale_x || 1), h: layer.actuallayoutheight / (layer.actualuiscale_y || 1) });
  function card(size, which) {
   const img = CARDS[which ?? Math.floor(Math.random() * CARDS.length)];
   const p = $.CreatePanel("Panel", layer, "", { hittest: "false" });
   Object.assign(p.style, { width: size + "px", height: size + "px", backgroundImage: `url("${img}")`, backgroundSize: "100% 100%" });
   return p;
  }

  // a card tumbling and bobbing across the screen, edge to edge, in 1.2 to 2 seconds
  function flyby() {
   const s = screen(), size = Math.round(s.h * (0.55 + Math.random() * 0.25));
   const p = card(size), ltr = Math.random() < 0.5;
   const y0 = Math.random() * (s.h - size), y1 = Math.random() * (s.h - size);
   const x0 = ltr ? -size : s.w, x1 = ltr ? s.w : -size;
   const dur = 1.2 + Math.random() * 0.8, spin = (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360);
   const bob = s.h * (0.05 + Math.random() * 0.08), bobs = 2 + Math.random() * 3;
   let t = 0;
   const step = () => {
    if (!p.IsValid()) return;
    t += 0.016; const u = Math.min(1, t / dur);
    p.style.position = `${Math.round(x0 + (x1 - x0) * u)}px ${Math.round(y0 + (y1 - y0) * u + bob * Math.sin(u * bobs * 2 * Math.PI))}px 0px`;
    p.style.transform = `rotateZ(${Math.round(spin * u)}deg)`;
    if (u < 1) $.Schedule(0.016, step); else p.DeleteAsync(0);
   };
   step();
  }

  // on a kill: a bazinga card pops up on one side and a True on the other; each grows, spins and fades in about a second
  function pop() {
   bazinga();
   const left = Math.random() < 0.5;
   popOne(0, left); popOne(1, !left);
  }
  function popOne(which, left) {
   const s = screen(), size = Math.round(s.h * 0.55);
   const p = card(size, which);
   const x = (left ? 0.08 + Math.random() * 0.22 : 0.62 + Math.random() * 0.22) * s.w - size / 2;
   const y = (0.05 + Math.random() * 0.35) * s.h;
   p.style.position = `${Math.round(x)}px ${Math.round(y)}px 0px`;
   const dur = 1.1, spin = (Math.random() < 0.5 ? -1 : 1) * 30;
   let t = 0;
   const step = () => {
    if (!p.IsValid()) return;
    t += 0.016; const u = Math.min(1, t / dur);
    p.style.transform = `scale3d(${0.4 + u},${0.4 + u},1) rotateZ(${Math.round(spin * u)}deg)`;
    p.style.opacity = String(u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4);
    if (u < 1) $.Schedule(0.016, step); else p.DeleteAsync(0);
   };
   step();
  }

  // a small spinning card right over the crosshair for about half a second
  function sticker() {
   const s = screen(), size = Math.round(s.h * 0.12);
   const p = card(size);
   p.style.position = `${Math.round(s.w / 2 - size / 2)}px ${Math.round(s.h / 2 - size / 2)}px 0px`;
   let t = 0;
   const step = () => {
    if (!p.IsValid()) return;
    t += 0.016; const u = Math.min(1, t / 0.55);
    p.style.transform = `rotateZ(${Math.round(720 * u)}deg)`;
    p.style.opacity = String(u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3);
    if (u < 1) $.Schedule(0.016, step); else p.DeleteAsync(0);
   };
   step();
  }

  // jolt the whole HUD (health, ammo, minimap) for half a second; our own layer holds still
  function shake() {
   const hud = top.Children().filter((c) => c && c.IsValid() && c !== layer && !String(c.id).startsWith("Bz"));
   let n = 0;
   const step = () => {
    n++;
    const done = n > 15;
    for (const c of hud) if (c.IsValid()) c.style.transform = done ? "none" : `translate3d(${Math.round((Math.random() - 0.5) * 24)}px, ${Math.round((Math.random() - 0.5) * 24)}px, 0px)`;
    if (!done) $.Schedule(0.033, step);
   };
   step();
  }

  function volley(n) { for (let i = 0; i < n; i++) $.Schedule(i * 0.25, () => { if (layer.IsValid()) flyby(); }); }

  // poll his stats; pop on each new kill while above the line; flybys on their own random clock
  let lastK = -1, tier = 0, nextFly = 0, clock = 0;
  (function watch() {
   if (!layer.IsValid()) return;
   clock += 0.5;
   let s = null;
   try { s = readKD(); } catch (e) {}
   tier = tierOf(s);
   level = levelOf(s);
   if (s) {
    if (lastK >= 0 && s.k > lastK && tier > 0) {
     pop(); try { shake(); } catch (e) {}
     if (tier >= 2) sticker();
     if (tier === 3) volley(2);
    }
    lastK = s.k;
   }
   if (tier === 3 && Math.random() < 0.5 / 15) sticker();   // tier 3: a crosshair sticker every ~15 s too
   if (TEST && clock % 10 === 0) { pop(); try { shake(); } catch (e) {} sticker(); }   // test: a fake kill every 10 s
   if (readout) readout.text = `bazinga live: ${s ? s.k + "/" + s.d : "no stats found"}  tier ${tier}  level ${level.toFixed(2)}`;
   if (tier > 0) {
    if (!nextFly) nextFly = clock + GAPS[tier][0] + Math.random() * (GAPS[tier][1] - GAPS[tier][0]);
    if (clock >= nextFly) { volley(VOLLEY[tier]); if (tier >= 2) bazinga(); nextFly = 0; }
   } else nextFly = 0;
   $.Schedule(0.5, watch);
  })();
 } catch (err) {
  $.Msg("bz_live: " + err);
  if (TEST) {
   let t = $.GetContextPanel(); while (t.GetParent()) t = t.GetParent();
   const l = $.CreatePanel("Label", t, "BzLiveError" + Date.now(), { text: "bazinga live error: " + err + " " + (err && err.stack || "") });
   Object.assign(l.style, { color: "#ff3030", fontSize: "20px", margin: "70px 40px", zIndex: "200" });
  }
 }
})();
