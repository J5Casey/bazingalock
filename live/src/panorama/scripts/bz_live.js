"use strict";
// BazingaLock Live: a personal handicap. Nothing happens until the local player's K/D (read live from his own
// top-bar portrait) crosses TIERS[0]; past it, bazinga cards start swooping across the screen and every kill
// pops one with the bazinga clip. The further above the line, the more often. Everything moves or fades:
// nothing sits still on the screen. Loaded by our copy of citadel_hud_modifier_message (always loaded; the keyboard overlay mod uses it too).
(function () {
 const TEST = true;   // true: always at max tier, cards every few seconds, K/D readout + errors on screen
 try {
  const TIERS = [1.5, 2.0, 2.5];   // K/D (kills per death) where tiers 1, 2 and 3 start
  const MIN_KILLS = 3;             // ...and only once he has at least this many kills
  const CARDS = ["s2r://panorama/images/bz/card_png.vtex", "s2r://panorama/images/bz/true_png.vtex"];  // bazinga, True...
  const SOUND = "VisualNovel.PlayAs2D";  // an unused test-tone event; its sound file is replaced by bazinga
  // seconds between flybys per tier (random within the range)
  const GAPS = TEST ? { 1: [2, 4], 2: [2, 4], 3: [2, 4] } : { 1: [20, 40], 2: [8, 16], 3: [3, 7] };
  const VOLLEY = { 1: 1, 2: 2, 3: 3 };   // cards per flyby at each tier, launched a beat apart

  let top = $.GetContextPanel();
  while (top.GetParent()) top = top.GetParent();
  for (const c of top.Children()) if (c && c.IsValid() && String(c.id).startsWith("BzLiveLayer")) c.DeleteAsync(0);
  const layer = $.CreatePanel("Panel", top, "BzLiveLayer" + Date.now(), { hittest: "false" });
  Object.assign(layer.style, { width: "100%", height: "100%", zIndex: "90" });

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

  function volley(n) { for (let i = 0; i < n; i++) $.Schedule(i * 0.25, () => { if (layer.IsValid()) flyby(); }); }

  // poll his stats; pop on each new kill while above the line; flybys on their own random clock
  let lastK = -1, tier = 0, nextFly = 0, clock = 0;
  (function watch() {
   if (!layer.IsValid()) return;
   clock += 0.5;
   let s = null;
   try { s = readKD(); } catch (e) {}
   tier = tierOf(s);
   if (s) { if (lastK >= 0 && s.k > lastK && tier > 0) { pop(); if (tier === 3) volley(2); } lastK = s.k; }
   if (readout) readout.text = `bazinga live: ${s ? s.k + "/" + s.d : "no stats found"}  tier ${tier}`;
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
