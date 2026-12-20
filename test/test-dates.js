const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

// Mock MagicMirror globals for testing the module code
let registeredModule = null;
global.Module = {
  register: function (name, definition) {
    registeredModule = definition;
  }
};
global.Log = {
  info: function () {},
  error: function () {},
  warn: function () {}
};

// Load the module script
const modulePath = path.join(__dirname, "../MMM-OverlayEffects.js");
const moduleCode = fs.readFileSync(modulePath, "utf8");
eval(moduleCode);

console.log("Testing MMM-OverlayEffects...\n");

assert(registeredModule, "Module must be registered via Module.register");

// Mirrors MagicMirror: a shallow merge of user config over defaults, followed
// by the module's own deep merge in start()
function createInstance(configOverrides = {}) {
  const instance = Object.create(registeredModule);
  instance.name = "MMM-OverlayEffects";
  instance.config = Object.assign({}, registeredModule.defaults, configOverrides);
  instance.applyConfigDefaults();
  return instance;
}

// 1. Test Thanksgiving calculations
console.log("1. Testing Thanksgiving Calculations");
const testInstance = createInstance();
assert.strictEqual(testInstance.getUSThanksgiving(2024), 28, "2024 Thanksgiving is Nov 28");
assert.strictEqual(testInstance.getUSThanksgiving(2025), 27, "2025 Thanksgiving is Nov 27");
assert.strictEqual(testInstance.getUSThanksgiving(2026), 26, "2026 Thanksgiving is Nov 26");
assert.strictEqual(testInstance.getUSThanksgiving(2027), 25, "2027 Thanksgiving is Nov 25");
assert.strictEqual(testInstance.getCanadianThanksgiving(2024), 14, "2024 Canadian Thanksgiving is Oct 14");
assert.strictEqual(testInstance.getCanadianThanksgiving(2025), 13, "2025 Canadian Thanksgiving is Oct 13");
assert.strictEqual(testInstance.getCanadianThanksgiving(2026), 12, "2026 Canadian Thanksgiving is Oct 12");
console.log("  ✓ US & Canadian Thanksgiving date formulas verified\n");

// 2. Test All Required Holiday Dates
console.log("2. Testing Holiday Date Detection Rules");
const testCases = [
  // October = spider webs
  { date: "2026-10-01", expected: "spiderwebs", desc: "Oct 1 (Spider webs start)" },
  { date: "2026-10-15", expected: "spiderwebs", desc: "Oct 15 (Mid October)" },
  { date: "2026-10-31", expected: "spiderwebs", desc: "Oct 31 (Halloween)" },

  // December = snow (normal days)
  { date: "2026-12-01", expected: "snow", desc: "Dec 1 (Snow starts)" },
  { date: "2026-12-15", expected: "snow", desc: "Dec 15 (December snow)" },
  { date: "2026-12-23", expected: "snow", desc: "Dec 23 (Before Christmas Eve)" },

  // Christmas Eve / Day = falling Santas
  { date: "2026-12-24", expected: "santas", desc: "Dec 24 (Christmas Eve Santas)" },
  { date: "2026-12-25", expected: "santas", desc: "Dec 25 (Christmas Day Santas)" },

  // December 26-30 = snow resumes
  { date: "2026-12-26", expected: "snow", desc: "Dec 26 (Boxing Day snow)" },
  { date: "2026-12-30", expected: "snow", desc: "Dec 30 (December snow)" },

  // New Year's Eve / Day = confetti
  { date: "2026-12-31", expected: "confetti", desc: "Dec 31 (New Year's Eve Confetti)" },
  { date: "2026-01-01", expected: "confetti", desc: "Jan 1 (New Year's Day Confetti)" },

  // Non-holiday day in January
  { date: "2026-01-02", expected: null, desc: "Jan 2 (No holiday)" },

  // Feb 14 = hearts, heart eyes emojis
  { date: "2026-02-13", expected: null, desc: "Feb 13 (Day before Valentine's)" },
  { date: "2026-02-14", expected: "hearts", desc: "Feb 14 (Valentine's Day Hearts)" },
  { date: "2026-02-15", expected: null, desc: "Feb 15 (Day after Valentine's)" },

  // St. Patrick's Day = Falling 3- and 4-leaf green clovers emojis
  { date: "2026-03-16", expected: null, desc: "March 16 (Day before St. Patrick's)" },
  { date: "2026-03-17", expected: "clovers", desc: "March 17 (St. Patrick's Day Clovers)" },
  { date: "2026-03-18", expected: null, desc: "March 18 (Day after St. Patrick's)" },

  // April Fools' Day = mirrored screen
  { date: "2026-03-31", expected: null, desc: "March 31 (Day before April Fools')" },
  { date: "2026-04-01", expected: "mirrored", desc: "April 1 (April Fools' Mirrored Screen)" },
  { date: "2026-04-02", expected: null, desc: "April 2 (Day after April Fools')" },

  // July 1-4 = fireworks
  { date: "2026-06-30", expected: null, desc: "June 30 (Day before Fireworks)" },
  { date: "2026-07-01", expected: "fireworks", desc: "July 1 (Fireworks Day 1)" },
  { date: "2026-07-02", expected: "fireworks", desc: "July 2 (Fireworks Day 2)" },
  { date: "2026-07-03", expected: "fireworks", desc: "July 3 (Fireworks Day 3)" },
  { date: "2026-07-04", expected: "fireworks", desc: "July 4 (Fireworks Day 4, Independence Day)" },
  { date: "2026-07-05", expected: null, desc: "July 5 (Day after Fireworks)" },

  // Thanksgiving = falling turkey emojis (Nov 26 in 2026)
  { date: "2026-11-25", expected: null, desc: "Nov 25 (Day before Thanksgiving)" },
  { date: "2026-11-26", expected: "turkeys", desc: "Nov 26 (Thanksgiving Day Turkeys)" },
  { date: "2026-11-27", expected: null, desc: "Nov 27 (Day after Thanksgiving)" }
];

for (const tc of testCases) {
  const inst = createInstance({ testDate: tc.date });
  const actual = inst.determineActiveEffect();
  assert.strictEqual(actual, tc.expected, `Failed for ${tc.desc}: expected ${tc.expected}, got ${actual}`);
  console.log(`  ✓ ${tc.desc}: got ${actual}`);
}
console.log();

// 3. Test Canadian Thanksgiving
console.log("3. Testing Canadian Thanksgiving Config");
const canInst = createInstance({
  testDate: "2026-10-12",
  turkeys: { thanksgivingType: "canadian" }
});
assert.strictEqual(canInst.determineActiveEffect(), "turkeys", "Canadian Thanksgiving on 2nd Monday Oct triggers turkeys");
console.log("  ✓ Canadian Thanksgiving correctly triggers turkeys on 2nd Monday of October\n");

// 4. Test Force Effect
console.log("4. Testing Force Effect Override");
const forceInst = createInstance({
  testDate: "2026-05-15", // normally no holiday
  forceEffect: "fireworks"
});
assert.strictEqual(forceInst.determineActiveEffect(), "fireworks", "forceEffect overrides date");
console.log("  ✓ forceEffect correctly overrides date\n");

// 5. Test Enabled / Disabled Toggles
console.log("5. Testing Enabled Effects Toggles");
const disabledInst = createInstance({
  testDate: "2026-12-15", // normally snow
  enabledEffects: {
    snow: false
  }
});
assert.strictEqual(disabledInst.determineActiveEffect(), null, "Disabled effect returns null");
const otherEnabledInst = createInstance({ testDate: "2026-02-14", enabledEffects: { snow: false } });
assert.strictEqual(otherEnabledInst.determineActiveEffect(), "hearts", "Disabling one effect keeps the others enabled");
console.log("  ✓ Disabling an effect prevents it from activating, other effects stay enabled\n");

// 6. Test Custom Schedules
console.log("6. Testing Custom Schedules");
const customInst = createInstance({
  testDate: "2026-05-20",
  customSchedules: [
    { name: "MySpecialEvent", month: 5, day: 20, effect: "confetti" }
  ]
});
assert.strictEqual(customInst.determineActiveEffect(), "confetti", "customSchedules triggers correctly");
console.log("  ✓ Custom schedule correctly triggers specified effect\n");

// 7. Test SVG Web & Spider Generation
console.log("7. Testing SVG Web and Spider Generation");
const webSvg = testInstance.generateCornerWebSvg(320, "rgba(255,255,255,0.45)");
assert(webSvg.includes("<svg"), "Must contain svg opening tag");
assert(webSvg.includes("</svg>"), "Must contain svg closing tag");
assert(webSvg.includes('viewBox="0 0 320 320"'), "Must contain correct viewBox");

const spiderSvg = testInstance.generateSpiderSvg();
assert(spiderSvg.includes("<svg"), "Must contain spider svg tag");
assert(spiderSvg.includes("line"), "Must contain spider silk line");
console.log("  ✓ SVG generators output valid, properly formatted SVG\n");

// 8. Partial nested config keeps the remaining defaults
console.log("8. Testing Partial Nested Config Merge");
const partialInst = createInstance({ snow: { count: 50 }, turkeys: { thanksgivingType: "canadian" } });
assert.strictEqual(partialInst.config.snow.count, 50, "Override applied");
assert.strictEqual(partialInst.config.snow.speedMin, 0.8, "Missing nested keys fall back to defaults");
assert.deepStrictEqual(partialInst.config.turkeys.emojis, ["🦃"], "Emoji list kept");
assert.deepStrictEqual(registeredModule.defaults.snow.count, 90, "Defaults are not mutated");
console.log("  ✓ Partial nested objects merge with defaults\n");

// 9. Canadian Thanksgiving long weekend (Sat-Mon)
console.log("9. Testing Canadian Thanksgiving Weekend");
const canWeekend = { thanksgivingType: "canadian", thanksgivingIncludeWeekend: true };
assert.strictEqual(createInstance({ testDate: "2026-10-10", turkeys: canWeekend }).determineActiveEffect(), "turkeys", "Saturday");
assert.strictEqual(createInstance({ testDate: "2026-10-12", turkeys: canWeekend }).determineActiveEffect(), "turkeys", "Monday");
assert.strictEqual(createInstance({ testDate: "2026-10-13", turkeys: canWeekend }).determineActiveEffect(), "spiderwebs", "Tuesday after");
console.log("  ✓ Canadian long weekend runs Saturday through Monday\n");

// 10. Unknown effect names are ignored
console.log("10. Testing Unknown Effect Names");
assert.strictEqual(createInstance({ forceEffect: "rain" }).determineActiveEffect(), null, "Invalid forceEffect");
assert.strictEqual(createInstance({
  testDate: "2026-05-20",
  customSchedules: [{ month: 5, day: 20, effect: "rain" }]
}).determineActiveEffect(), null, "Invalid custom schedule effect");
console.log("  ✓ Unknown effects are rejected\n");

// 11. Notification overrides survive date checks
console.log("11. Testing Notification Overrides");
const notifyInst = createInstance({ testDate: "2026-12-15" });
notifyInst.override = null;
notifyInst.updateDom = function () {};
notifyInst.currentEffect = notifyInst.resolveEffect();
notifyInst.notificationReceived("OVERLAY_EFFECT_SET", { effect: "fireworks" });
notifyInst.refreshEffect();
assert.strictEqual(notifyInst.currentEffect, "fireworks", "SET survives a date check");
notifyInst.notificationReceived("OVERLAY_EFFECT_SET", { effect: "rain" });
assert.strictEqual(notifyInst.currentEffect, "fireworks", "Invalid SET is ignored");
notifyInst.notificationReceived("OVERLAY_EFFECT_TOGGLE");
notifyInst.refreshEffect();
assert.strictEqual(notifyInst.currentEffect, null, "Toggle off survives a date check");
notifyInst.notificationReceived("OVERLAY_EFFECT_TOGGLE");
assert.strictEqual(notifyInst.currentEffect, "snow", "Toggle on returns to the schedule");
notifyInst.notificationReceived("OVERLAY_EFFECT_SET", { effect: "hearts" });
notifyInst.notificationReceived("OVERLAY_EFFECT_RESET");
assert.strictEqual(notifyInst.currentEffect, "snow", "Reset returns to the schedule");
console.log("  ✓ SET / TOGGLE / RESET behave correctly\n");

// 12. Christmas lights layout
console.log("12. Testing Christmas Lights Layout");
const lightsInst = createInstance({ testDate: "2026-12-15" });
assert.strictEqual(lightsInst.showsLights("snow"), true, "Lights are on for December snow by default");
assert.strictEqual(lightsInst.showsLights("santas"), true, "Lights are on for Santas by default");
assert.strictEqual(lightsInst.showsLights("confetti"), false, "No lights for other effects");
assert.strictEqual(createInstance({ snow: { showLights: false } }).showsLights("snow"), false, "snow.showLights: false turns them off");

const W = 1920;
const H = 1080;
const lightsCfg = lightsInst.config.lights;
const full = lightsInst.layoutLights(W, H, lightsCfg);
assert(full.bulbs.length > 60, `Enough bulbs around a 1080p screen (got ${full.bulbs.length})`);
for (const b of full.bulbs) {
  const edgeDist = Math.min(b.x, b.y, W - b.x, H - b.y);
  assert(edgeDist >= 0 && edgeDist < 25, `Bulb hangs near an edge (${b.x.toFixed(0)}, ${b.y.toFixed(0)})`);
  assert(Math.abs(Math.hypot(b.cos, b.sin) - 1) < 1e-9, "Bulb rotation is a unit vector");
}
let minGap = Infinity;
for (let i = 0; i < full.bulbs.length; i++) {
  for (let j = i + 1; j < full.bulbs.length; j++) {
    minGap = Math.min(minGap, Math.hypot(full.bulbs[i].x - full.bulbs[j].x, full.bulbs[i].y - full.bulbs[j].y));
  }
}
assert(minGap > lightsCfg.spacing * 0.6, `Bulbs never crowd each other, even in the corners (closest pair ${minGap.toFixed(1)}px)`);
assert.strictEqual(new Set(full.bulbs.slice(0, 6).map((b) => b.color)).size, 6, "Colors cycle along the string");

const topOnly = lightsInst.layoutLights(W, H, Object.assign({}, lightsCfg, { edges: ["top"] }));
assert(topOnly.bulbs.length > 0 && topOnly.bulbs.every((b) => b.y < 25), "edges: [\"top\"] only lights the top edge");
const sidesOnly = lightsInst.layoutLights(W, H, Object.assign({}, lightsCfg, { edges: ["left", "right"] }));
const sidesWithTop = lightsInst.layoutLights(W, H, Object.assign({}, lightsCfg, { edges: ["left", "right", "top"] }));
assert.strictEqual(sidesWithTop.bulbs.length - topOnly.bulbs.length, sidesOnly.bulbs.length - 2, "Side strands drop their top corner bulbs only when the top strand is lit");
assert.strictEqual(lightsInst.layoutLights(W, H, Object.assign({}, lightsCfg, { edges: [] })).bulbs.length, 0, "No edges, no bulbs");
console.log(`  ✓ ${full.bulbs.length} bulbs on 1920x1080, hugging the edges and spaced apart in the corners\n`);

// 13. Snow emojis & symbols
console.log("13. Testing Snow Emojis and Symbols");
const defaultSnowInst = createInstance();
defaultSnowInst.intensityScale = 1.0;
defaultSnowInst.initSnow(1920, 1080);
assert.strictEqual(defaultSnowInst.particles.length, 90, "Default snow has 90 dot flakes");
assert.strictEqual(defaultSnowInst.secondaryParticles.length, 0, "Default snow has no emoji particles");

const emojiSnowInst = createInstance({
  snow: {
    emojis: ["❄️", "❅", "❆", "*", "", "  "],
    emojiCount: 20,
    emojiSizeMin: 16,
    emojiSizeMax: 24,
    emojiColor: "#CCE8FF"
  }
});
emojiSnowInst.intensityScale = 1.0;
emojiSnowInst.initSnow(1920, 1080);
assert.strictEqual(emojiSnowInst.particles.length, 90, "Snow dots remain at default count when emojis are added");
assert.strictEqual(emojiSnowInst.secondaryParticles.length, 20, "Configured number of snow emoji/symbol particles created");
const allowedSymbols = new Set(["❄️", "❅", "❆", "*"]);
for (const p of emojiSnowInst.secondaryParticles) {
  assert(allowedSymbols.has(p.emoji), `Particle uses configured emoji/symbol (got ${p.emoji})`);
  assert(p.size >= 16 && p.size <= 24, `Particle size within emojiSizeMin..emojiSizeMax (got ${p.size})`);
  assert.strictEqual(p.color, "#CCE8FF", "Particle stores configured emojiColor");
  assert.strictEqual(p.direction, "down", "Snow emojis fall downward");
}

const emojisOnlySnowInst = createInstance({
  snow: {
    count: 0,
    emojis: ["❄️", "☃️"],
    emojiCount: 15
  }
});
emojisOnlySnowInst.intensityScale = 1.6;
emojisOnlySnowInst.initSnow(1920, 1080);
assert.strictEqual(emojisOnlySnowInst.particles.length, 0, "count: 0 disables circular snow dots");
assert.strictEqual(emojisOnlySnowInst.secondaryParticles.length, 24, "emojiCount scales with intensity (15 * 1.6 = 24)");

const zeroEmojiCountInst = createInstance({
  snow: {
    emojis: ["❄️"],
    emojiCount: 0
  }
});
zeroEmojiCountInst.intensityScale = 1.0;
zeroEmojiCountInst.initSnow(1920, 1080);
assert.strictEqual(zeroEmojiCountInst.secondaryParticles.length, 0, "emojiCount: 0 disables emoji particles");

// Test renderEmojiLayer wind drift and horizontal wrap
const mockCtx = {
  globalAlpha: 1,
  setTransform: function () {},
  drawImage: function () {}
};
const testEmojiParticle = [{
  x: 1935,
  y: 100,
  vy: 2,
  size: 20,
  direction: "down",
  sway: 0,
  swaySpeed: 0,
  swayAmount: 0,
  rotation: 0,
  rotSpeed: 0.01,
  alpha: 0.9,
  sprite: null
}];
emojiSnowInst.renderEmojiLayer(mockCtx, testEmojiParticle, 1920, 1080, 1, 20);
assert.strictEqual(testEmojiParticle[0].x, -30, "Emoji drifting past right edge wraps to left margin");
assert.strictEqual(testEmojiParticle[0].y, 102, "Emoji advances downward by vy * step");
console.log("  ✓ Snow emojis/symbols, dot-only/emoji-only modes, intensity scaling, and wind wrapping verified\n");
// 14. Canvas & Raspberry Pi performance optimizations
console.log("14. Testing Performance Optimizations");
assert.strictEqual(registeredModule.defaults.maxFps, null, "maxFps defaults to null (native refresh rate)");
assert.strictEqual(registeredModule.defaults.renderScale, 1, "renderScale defaults to 1");
assert.strictEqual(createInstance({ renderScale: 0.5 }).getRenderScale(), 0.5, "renderScale 0.5 accepted");
assert.strictEqual(createInstance({ renderScale: 0.1 }).getRenderScale(), 0.25, "renderScale clamped at minimum 0.25");
assert.strictEqual(createInstance({ renderScale: 2 }).getRenderScale(), 1, "renderScale clamped at maximum 1");
assert.strictEqual(createInstance({ renderScale: 0 }).getRenderScale(), 1, "Invalid renderScale falls back to 1");

const perfSnowInst = createInstance();
perfSnowInst.intensityScale = 1.0;
perfSnowInst.initSnow(1920, 1080);
const snowAlphaSet = new Set();
const snowRadiusSet = new Set();
for (const p of perfSnowInst.particles) {
  snowAlphaSet.add(p.alpha);
  snowRadiusSet.add(p.radius);
  assert.strictEqual(Math.round(p.radius * 2), p.radius * 2, `Snowflake radius quantized to 0.5px (got ${p.radius})`);
  assert(Math.abs(Math.round(p.alpha * 10) - p.alpha * 10) < 1e-9, `Snowflake alpha quantized to 0.1 steps (got ${p.alpha})`);
}
assert(snowAlphaSet.size <= 6, `Snowflake alpha uses at most 6 opacity levels (got ${snowAlphaSet.size})`);
assert(snowRadiusSet.size <= 7, `Default snowflake radii use at most 7 sprite sizes (got ${snowRadiusSet.size})`);

// Quantized emoji sizes (4px buckets for 22..42 -> at most 6 distinct sizes)
const heartsInst = createInstance({ hearts: { count: 80 } });
heartsInst.intensityScale = 1.0;
heartsInst.initEmojis(1920, 1080, heartsInst.config.hearts);
const emojiSizes = new Set(heartsInst.particles.map((p) => p.size));
assert(emojiSizes.size <= 6, `Emoji sizes bucketed to <= 6 cached sizes (got ${emojiSizes.size})`);
for (const sz of emojiSizes) {
  assert(sz >= 22 && sz <= 42, `Bucketed emoji size stays within 22..42 (got ${sz})`);
}

// Sprite-based renderSnowLayer updates position, wraps, and minimizes globalAlpha switches
let drawCalls = 0;
let alphaChanges = 0;
let lastAlpha = 1;
const snowMockCtx = {
  _alpha: 1,
  get globalAlpha() { return this._alpha; },
  set globalAlpha(v) {
    if (v !== lastAlpha) {
      alphaChanges++;
      lastAlpha = v;
    }
    this._alpha = v;
  },
  drawImage: function () { drawCalls++; }
};
const fakeSprite = { canvas: {}, half: 3 };
const snowTestParticles = [
  { x: 100, y: 100, radius: 2, sprite: fakeSprite, speedY: 1.5, sway: 0, swaySpeed: 0, swayWidth: 0, alpha: 0.5 },
  { x: 200, y: 100, radius: 2, sprite: fakeSprite, speedY: 1.5, sway: 0, swaySpeed: 0, swayWidth: 0, alpha: 0.5 },
  { x: 1921, y: 1080, radius: 2, sprite: fakeSprite, speedY: 3.0, sway: 0, swaySpeed: 0, swayWidth: 0, alpha: 0.8 }
];
perfSnowInst.renderSnowLayer(snowMockCtx, snowTestParticles, 1920, 1080, 1, 0.5);
assert.strictEqual(drawCalls, 3, "Each snowflake with a sprite is drawn via drawImage");
assert.strictEqual(alphaChanges, 3, "Alpha only switches once per bucket (0.5 -> 0.8 -> reset to 1)");
assert.strictEqual(snowTestParticles[0].x, 100.5, "Snowflake moves horizontally by wind");
assert.strictEqual(snowTestParticles[0].y, 101.5, "Snowflake moves downward by speedY");
assert.strictEqual(snowTestParticles[2].y, -2, "Snowflake passing bottom wraps to top");

// Scaled canvas sizing and draw coordinates
const scaledCanvas = { width: 0, height: 0 };
const scaledInst = createInstance({ renderScale: 0.5 });
scaledInst.renderScale = scaledInst.getRenderScale();
scaledInst.sizeCanvas(scaledCanvas, 1080, 1920, scaledInst.renderScale);
assert.strictEqual(scaledCanvas.width, 540, "Scaled canvas width is half of 1080");
assert.strictEqual(scaledCanvas.height, 960, "Scaled canvas height is half of 1920");

let lastDrawX = null;
let lastDrawY = null;
const scaledMockCtx = {
  globalAlpha: 1,
  drawImage: function (img, dx, dy) {
    if (img) {
      lastDrawX = dx;
      lastDrawY = dy;
    }
  }
};
const scaledFlake = [{ x: 200, y: 400, radius: 2, sprite: { canvas: {}, half: 2 }, speedY: 0, sway: 0, swaySpeed: 0, swayWidth: 0, alpha: 0.8 }];
scaledInst.renderSnowLayer(scaledMockCtx, scaledFlake, 1080, 1920, 1, 0);
assert.strictEqual(lastDrawX, 98, "Scaled snow blit x = 200 * 0.5 - 2");
assert.strictEqual(lastDrawY, 198, "Scaled snow blit y = 400 * 0.5 - 2");

// Canvas GPU buffer release helper
const fakeCanvas = { width: 1920, height: 1080 };
perfSnowInst.releaseCanvas(fakeCanvas);
assert.strictEqual(fakeCanvas.width, 0, "releaseCanvas resets width to 0");
assert.strictEqual(fakeCanvas.height, 0, "releaseCanvas resets height to 0");
console.log("  ✓ Dot sprite blitting, alpha/size quantization, maxFps, renderScale, and canvas cleanup verified\n");

// 15. maxFps keeps motion speed below 15 fps
console.log("15. Testing maxFps Frame Steps");
// Drives startRenderLoop by hand with fake frame timestamps and returns the steps it produced
function runFrames(config, timestamps) {
  const realRaf = global.requestAnimationFrame;
  const realSetTimeout = global.setTimeout;
  let pending = null;
  global.requestAnimationFrame = function (cb) {
    pending = cb;
    return 1;
  };
  global.setTimeout = function (fn) {
    fn();
    return 1;
  };
  try {
    const inst = createInstance(config);
    const steps = [];
    inst.startRenderLoop(function (step) {
      steps.push(step);
    });
    for (const t of timestamps) pending(t);
    inst.animationRunning = false;
    return steps;
  } finally {
    global.requestAnimationFrame = realRaf;
    global.setTimeout = realSetTimeout;
  }
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
const fps10 = runFrames({ maxFps: 10 }, [0, 100, 200]);
assert(near(fps10[1], 6) && near(fps10[2], 6), `maxFps 10 advances 6 steps per frame, not capped at 4 (got ${fps10})`);
const fps15 = runFrames({ maxFps: 15 }, [0, 1000 / 12]);
assert(near(fps15[1], 5), `A late frame at maxFps 15 is not capped at 4 (got ${fps15})`);
const uncappedStall = runFrames({ maxFps: null }, [0, 500]);
assert.strictEqual(uncappedStall[1], 4, "Without maxFps a stall is still capped at 4 steps");
const cappedStall = runFrames({ maxFps: 10 }, [0, 2000]);
assert(near(cappedStall[1], 24), `With maxFps 10 a stall is capped at 4 frames' worth (24 steps, got ${cappedStall})`);
console.log("  ✓ Capped frame rates keep full motion speed while stalls stay capped\n");

console.log("ALL TESTS PASSED! 🎉");
