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

// 16. Snowmen built from roaming snowballs
console.log("16. Testing Snowmen");
const SW = 1920;
const SH = 1080;
const noSnowmen = createInstance();
assert.strictEqual(noSnowmen.config.snow.showSnowmen, false, "Snowmen are off by default for snow");
assert.strictEqual(noSnowmen.config.santas.showSnowmen, false, "Snowmen are off by default for Santas");
noSnowmen.intensityScale = 1.0;
noSnowmen.initSnow(SW, SH);
assert.strictEqual(noSnowmen.snowmen, null, "No snowman state when snowmen are off");
noSnowmen.initSantas(SW, SH);
assert.strictEqual(noSnowmen.snowmen, null, "No snowman state on Santas days when off");
const santasSnowmen = createInstance({ santas: { showSnowmen: true } });
santasSnowmen.intensityScale = 1.0;
santasSnowmen.initSantas(SW, SH);
assert(santasSnowmen.snowmen && Array.isArray(santasSnowmen.snowmen.balls), "santas.showSnowmen turns snowmen on for the Santas days");

// Tests add their own balls, so random spawning is off unless a test sets
// maxSnowballs; kings are off unless a test sets kingChance
function snowmenInstance(options) {
  const inst = createInstance({ snow: { showSnowmen: true }, snowmen: Object.assign({ maxSnowballs: 0, kingChance: 0 }, options) });
  inst.intensityScale = 1.0;
  inst.initSnow(SW, SH);
  return inst;
}
// A predictable ball: straight path, fixed speed, no growth, long roam
function testBall(inst, x, y, heading, r, extra) {
  return Object.assign(inst.createSnowball(x, y, heading, r), { speed: 1, growth: 0, maxR: r, wobble: 0, roam: 1e9 }, extra || {});
}
function runSnowmen(inst, frames, until) {
  for (let i = 0; i < frames; i++) {
    inst.updateSnowmen(1, SW, SH);
    if (until && until()) return i + 1;
  }
  return frames;
}
const onScreen = (o, slack) => o.x >= -slack && o.x <= SW + slack && o.y >= -slack && o.y <= SH + slack;

// Geometry helpers
assert.strictEqual(noSnowmen.snowballsTouch(0, 0, 10, 12, 16, 10), true, "Balls touch when their centers are no further apart than their radii");
assert.strictEqual(noSnowmen.snowballsTouch(0, 0, 10, 12, 17, 10), false, "Balls just apart don't touch");
assert.deepStrictEqual(noSnowmen.snowmanTierOffsets([{ r: 30 }, { r: 20 }, { r: 15 }]), [-30, -73, -102.75], "Each ball sinks 35% of its radius into the one below");

// Size cap: every snowball stays within maxSize, however far it rolls
assert.strictEqual(noSnowmen.config.snowmen.maxSize, 30, "Snowballs are capped at a 30px radius by default");
const capped = snowmenInstance({ maxSize: 25 });
for (let i = 0; i < 50; i++) {
  const b = capped.createSnowball(500, 500, 0, 8);
  assert(b.maxR <= 25, `A snowball's own limit never exceeds maxSize (got ${b.maxR})`);
}
assert(capped.createSnowball(500, 500, 0, 60).r <= 25, "A snowball can't even start above maxSize");
const grower = snowmenInstance({ maxSize: 25 });
const growBall = grower.createSnowball(200, 540, 0, 8);
// A ball whose own random limit landed on the cap itself
Object.assign(growBall, { growth: 0.5, wobble: 0, roam: 1e9, speed: 1, maxR: 25 });
grower.snowmen.balls.push(growBall);
runSnowmen(grower, 600);
assert(growBall.r <= 25, `A rolling snowball stops growing at maxSize (r ${growBall.r})`);
assert(growBall.r > 24, `It does grow up to the cap (r ${growBall.r})`);

// Spawning: just outside an edge, aimed into the screen, never more than maxSnowballs
const spawner = snowmenInstance({ maxSnowballs: 2, spawnDelayMin: 500, spawnDelayMax: 500 });
for (let i = 0; i < 20; i++) {
  const b = spawner.spawnSnowball(SW, SH);
  assert(b.x <= 0 || b.x >= SW || b.y <= 0 || b.y >= SH, `A new snowball starts at an edge (${b.x}, ${b.y})`);
  const towardCenter = Math.cos(b.heading) * (SW / 2 - b.x) + Math.sin(b.heading) * (SH / 2 - b.y);
  assert(towardCenter > 0, "A new snowball heads into the screen");
  assert(b.r >= 6.4 && b.r <= 9.6, `A new snowball starts near startSize (r ${b.r})`);
}
spawner.snowmen.spawnIn = 0;
let mostBalls = 0;
for (let i = 0; i < 1500; i++) {
  spawner.updateSnowmen(1, SW, SH);
  mostBalls = Math.max(mostBalls, spawner.snowmen.balls.length);
}
assert(mostBalls >= 1 && mostBalls <= 2, `Snowballs spawn, never more than maxSnowballs at once (saw ${mostBalls})`);

// Spawn rate: slow at first, faster while a two-ball snowman needs a head, slow again once it's finished
const pacer = snowmenInstance({ spawnDelayMin: 12000, spawnDelayMax: 24000, headSpawnDelayMin: 2000, headSpawnDelayMax: 5000, maxSnowballs: 0 });
const ps = pacer.snowmen;
const frameMs = 1000 / 60;
ps.spawnIn = 0;
pacer.updateSnowmen(1, SW, SH);
assert(ps.spawnIn >= 12000 - frameMs && ps.spawnIn <= 24000, `With no snowman being built, the next snowball comes in 12-24 s (${Math.round(ps.spawnIn)} ms)`);
const twoBall = Object.assign(pacer.buildSnowman(testBall(pacer, 960, 700, 0, 30), testBall(pacer, 960, 700, 0, 20)), { state: "waiting", hop: null, timer: 1e9 });
ps.figures.push(twoBall);
pacer.updateSnowmen(1, SW, SH);
assert(ps.spawnIn <= 5000, `Once two balls make a snowman, the next snowball comes within 5 s (${Math.round(ps.spawnIn)} ms)`);
ps.spawnIn = 0;
pacer.updateSnowmen(1, SW, SH);
assert(ps.spawnIn >= 2000 - frameMs && ps.spawnIn <= 5000, `While it waits for its head, snowballs keep coming every 2-5 s (${Math.round(ps.spawnIn)} ms)`);
pacer.addSnowmanHead(twoBall, testBall(pacer, 960, 600, 0, 15));
runSnowmen(pacer, 40);
assert.strictEqual(twoBall.state, "alive", "Test snowman is finished");
assert(ps.spawnIn >= 12000 - 41 * frameMs, `Once the snowman is finished, snowballs slow down again (${Math.round(ps.spawnIn)} ms)`);
ps.spawnIn = 0;
pacer.updateSnowmen(1, SW, SH);
assert(ps.spawnIn >= 12000 - frameMs, `...and stay slow (${Math.round(ps.spawnIn)} ms)`);

// Roaming: a wandering ball stays on screen while it roams, then rolls away
const roamer = snowmenInstance();
const roamBall = roamer.createSnowball(960, 540, 0.3, 10);
roamBall.roam = 30000;
roamer.snowmen.balls.push(roamBall);
let strayedOut = false;
for (let i = 0; i < 1700; i++) {
  roamer.updateSnowmen(1, SW, SH);
  if (!onScreen(roamBall, 0)) strayedOut = true;
}
assert(!strayedOut, "A roaming snowball stays on the screen");
runSnowmen(roamer, 4000, () => roamer.snowmen.balls.length === 0);
assert.strictEqual(roamer.snowmen.balls.length, 0, "After roaming, a snowball rolls off the screen and is removed");

// Two balls meet: a two-ball snowman, bigger ball at the bottom
const builder = snowmenInstance({ aliveMin: 5000, aliveMax: 6000 });
const bs = builder.snowmen;
bs.balls.push(testBall(builder, 900, 700, 0, 30), testBall(builder, 1000, 700, Math.PI, 20));
runSnowmen(builder, 100, () => bs.figures.length > 0);
assert.strictEqual(bs.figures.length, 1, "Two touching snowballs build a snowman");
assert.strictEqual(bs.balls.length, 0, "Both snowballs are used up");
const fig = bs.figures[0];
assert.strictEqual(fig.tiers.length, 2, "The snowman has two balls");
assert.strictEqual(fig.tiers[0].r, 30, "The bigger ball is the base");
assert.strictEqual(fig.tiers[1].r, 20, "The smaller ball sits on top");
assert.strictEqual(fig.y, 730, "The snowman stands where the base ball was resting");
assert.strictEqual(fig.state, "stacking", "The top ball hops on first");
runSnowmen(builder, 40);
assert.strictEqual(fig.state, "waiting", "A two-ball snowman waits for its head");
assert(fig.glow > 0 && fig.glow < 1, `Its calling glow fades in (glow ${fig.glow})`);
runSnowmen(builder, 45);
assert.strictEqual(fig.glow, 1, "The glow is at full strength while it waits");

// A third ball rolls into it from above: it becomes the head and the snowman comes to life
bs.balls.push(testBall(builder, fig.x, 300, Math.PI / 2, 25));
runSnowmen(builder, 400, () => fig.tiers.length === 3);
assert.strictEqual(fig.tiers.length, 3, "A ball rolling into a two-ball snowman becomes its head");
assert.strictEqual(fig.tiers[2].r, 17, "The head is capped at 85% of the middle ball");
runSnowmen(builder, 40);
assert.strictEqual(fig.state, "alive", "The finished snowman comes to life");
assert(fig.glow < 0.2, `The glow fades out as the head hops on (glow ${fig.glow})`);
assert(fig.timer >= 4900 && fig.timer <= 6000, `It lives for aliveMin..aliveMax ms (timer ${fig.timer})`);
const start = { x: fig.x, y: fig.y };
let hopped = false;
let leftScreen = false;
for (let i = 0; i < 280; i++) {
  builder.updateSnowmen(1, SW, SH);
  if (fig.lift > 1) hopped = true;
  if (fig.x < fig.tiers[0].r || fig.x > SW - fig.tiers[0].r || fig.y > SH || fig.y - fig.tiers[0].r * 4.8 < 0) leftScreen = true;
}
assert.strictEqual(fig.state, "alive", "Still alive within aliveMin");
assert.strictEqual(fig.glow, 0, "A finished snowman doesn't glow");
assert(hopped, "A living snowman hops about");
assert(Math.hypot(fig.x - start.x, fig.y - start.y) > 5, "A living snowman wanders away from where it was built");
assert(!leftScreen, "A wandering snowman stays fully on screen");
runSnowmen(builder, 120, () => fig.state === "melting");
assert.strictEqual(fig.state, "melting", "It melts after its time is up");
runSnowmen(builder, 200);
assert.strictEqual(bs.figures.length, 0, "A melted snowman is removed");

// A two-ball snowman that never gets a head melts after waitTime
const waiter = snowmenInstance({ waitTime: 1000 });
waiter.snowmen.balls.push(testBall(waiter, 900, 700, 0, 30), testBall(waiter, 1000, 700, Math.PI, 20));
runSnowmen(waiter, 100, () => waiter.snowmen.figures.length > 0);
runSnowmen(waiter, 40 + 61);
assert.strictEqual(waiter.snowmen.figures[0].state, "melting", "An unfinished snowman melts after waitTime");

// A roaming ball that passes near a two-ball snowman is drawn in as its head
const puller = snowmenInstance();
puller.snowmen.balls.push(testBall(puller, 900, 700, 0, 30), testBall(puller, 1000, 700, Math.PI, 20));
runSnowmen(puller, 100, () => puller.snowmen.figures.length > 0);
runSnowmen(puller, 40);
const target = puller.snowmen.figures[0];
assert.strictEqual(target.state, "waiting", "Test snowman is waiting for a head");
// 250px to its left, rolling straight up, so it would pass by without the pull
puller.snowmen.balls.push(testBall(puller, target.x - 250, target.y - 30, -Math.PI / 2, 18));
runSnowmen(puller, 600, () => target.tiers.length === 3);
assert.strictEqual(target.tiers.length, 3, "A nearby roaming ball curves in to become the head");
const farPuller = snowmenInstance();
farPuller.snowmen.figures.push(Object.assign(farPuller.buildSnowman(testBall(farPuller, 400, 700, 0, 30), testBall(farPuller, 400, 700, 0, 20)), { state: "waiting", hop: null, timer: 1e9 }));
const farBall = testBall(farPuller, 1400, 600, -Math.PI / 2, 18);
farPuller.snowmen.balls.push(farBall);
runSnowmen(farPuller, 100);
assert.strictEqual(farBall.heading, -Math.PI / 2, "A ball far from any waiting snowman keeps its own path");

// Two roaming balls on parallel paths 200px apart drift together and build a snowman
const pair = snowmenInstance();
pair.snowmen.balls.push(testBall(pair, 500, 500, 0, 20), testBall(pair, 500, 700, 0, 20));
runSnowmen(pair, 600, () => pair.snowmen.figures.length > 0);
assert.strictEqual(pair.snowmen.figures.length, 1, "Nearby roaming balls drift together and build a snowman");
// ...but not once maxSnowmen are standing
const fullPair = snowmenInstance({ maxSnowmen: 1 });
fullPair.snowmen.figures.push(fullPair.buildSnowman(testBall(fullPair, 1700, 900, 0, 30), testBall(fullPair, 1700, 900, 0, 20)));
const parallelA = testBall(fullPair, 300, 500, 0, 20);
const parallelB = testBall(fullPair, 300, 700, 0, 20);
fullPair.snowmen.balls.push(parallelA, parallelB);
runSnowmen(fullPair, 100);
assert(parallelA.heading === 0 && parallelB.heading === 0, "Balls don't pull together once maxSnowmen are standing");

// No snowman where it wouldn't fit (too close to the top): the balls bounce apart
const cramped = snowmenInstance();
// y = 100: outside the edge-steering margin, but a 30px base needs 144px of height
const highA = testBall(cramped, 900, 100, 0, 30);
const highB = testBall(cramped, 1000, 100, Math.PI, 20);
cramped.snowmen.balls.push(highA, highB);
runSnowmen(cramped, 100, () => highA.heading !== 0);
assert.strictEqual(cramped.snowmen.figures.length, 0, "No snowman forms without room for its full height");
assert(Math.cos(highA.heading) < 0 && Math.cos(highB.heading) > 0, "The balls bounce away from each other");
assert(highA.cooldown > 0 && highB.cooldown > 0, "After a bounce, the balls ignore each other's pull for a while");
runSnowmen(cramped, 60);
assert.strictEqual(cramped.snowmen.figures.length, 0, "They don't pull straight back together and bounce again");
assert(Math.cos(highA.heading) < 0 && Math.cos(highB.heading) > 0, "They keep rolling apart during the cooldown");

// With maxSnowmen standing, meeting balls bounce apart instead
const limited = snowmenInstance({ maxSnowmen: 1 });
const ls = limited.snowmen;
ls.figures.push(limited.buildSnowman(testBall(limited, 1700, 700, 0, 30), testBall(limited, 1700, 700, 0, 20)));
const left = testBall(limited, 300, 700, 0, 20);
const right = testBall(limited, 400, 700, Math.PI, 20);
ls.balls.push(left, right);
runSnowmen(limited, 100, () => left.heading !== 0);
assert.strictEqual(ls.figures.length, 1, "No extra snowman beyond maxSnowmen");
assert(Math.cos(left.heading) < 0, "Left ball bounces back left");
assert(Math.cos(right.heading) > 0, "Right ball bounces back right");

// A living snowman bounces a ball away
const bouncer = snowmenInstance();
const bos = bouncer.snowmen;
const living = bouncer.buildSnowman(testBall(bouncer, 960, 700, 0, 30), testBall(bouncer, 960, 700, 0, 20));
bouncer.addSnowmanHead(living, testBall(bouncer, 960, 700, 0, 15));
bos.figures.push(living);
runSnowmen(bouncer, 40);
assert.strictEqual(living.state, "alive", "Test snowman is alive");
living.mood = "wave"; // stand still so the ball's path is predictable
living.moodIn = 1e9;
living.hopPhase = 0;
living.restPhase = 0;
const incoming = testBall(bouncer, living.x - 200, living.y - 30, 0, 20);
bos.balls.push(incoming);
runSnowmen(bouncer, 300, () => incoming.heading !== 0);
assert(Math.cos(incoming.heading) < 0, "A ball rolling into a living snowman bounces away");
assert.strictEqual(living.tiers.length, 3, "A finished snowman doesn't take a fourth ball");

// Ultra rare king snowman: crowned at random, reigns up to 10 minutes
assert.strictEqual(noSnowmen.config.snowmen.kingChance, 0.005, "A finished snowman becomes king 1 time in 200 by default");
assert.strictEqual(noSnowmen.config.snowmen.kingAliveMax, 600000, "A king reigns for up to 10 minutes by default");
function finishSnowman(inst) {
  const f = inst.buildSnowman(testBall(inst, 960, 700, 0, 25), testBall(inst, 960, 700, 0, 19));
  inst.addSnowmanHead(f, testBall(inst, 960, 700, 0, 14));
  inst.snowmen.figures.push(f);
  runSnowmen(inst, 40);
  return f;
}
const royal = snowmenInstance({ kingChance: 1, kingAliveMin: 180000, kingAliveMax: 600000 });
const king = finishSnowman(royal);
assert.strictEqual(king.state, "alive", "The king comes to life");
assert.strictEqual(king.king, true, "With kingChance 1, a finished snowman is crowned king");
assert(king.timer >= 180000 - 1000 && king.timer <= 600000, `A king reigns for kingAliveMin..kingAliveMax (timer ${Math.round(king.timer)} ms)`);
const radiiBefore = king.kingRadii.slice();
runSnowmen(royal, 70);
assert(Math.abs(king.tiers[0].r - radiiBefore[0] * 1.2) < 1e-9, `A king grows 20% bigger (base ${king.tiers[0].r})`);
assert.strictEqual(king.crown, 1, "His crown has landed");
king.timer = 50;
runSnowmen(royal, 10);
assert.strictEqual(king.state, "melting", "A king melts too, once his reign is over");
const commoner = finishSnowman(snowmenInstance({ kingChance: 0 }));
assert(!commoner.king && commoner.timer <= 25000, "With kingChance 0, no snowman is ever king");
let crowned = 0;
const chanceInst = snowmenInstance({ kingChance: 0.5 });
for (let i = 0; i < 200; i++) {
  const f = chanceInst.buildSnowman(testBall(chanceInst, 960, 700, 0, 25), testBall(chanceInst, 960, 700, 0, 19));
  chanceInst.addSnowmanHead(f, testBall(chanceInst, 960, 700, 0, 14));
  f.hop.t = 1;
  chanceInst.updateSnowman(f, 1, 1000 / 60, SW, SH);
  if (f.king) crowned++;
}
assert(crowned > 60 && crowned < 140, `kingChance sets how often a snowman is crowned (${crowned} of 200 at 0.5)`);

// Drawing is skipped without a DOM instead of throwing
bouncer.renderSnowmen({});
console.log("  ✓ Snowballs roam and grow up to the cap, stack into snowmen that wander, come to life and melt\n");

// 17. Custom images
console.log("17. Testing Custom Images");
// Runs fn with fake Image and document globals. Images load or fail only when
// a test says so, via the created list.
function withFakeImages(fn) {
  const saved = { Image: global.Image, document: global.document, warn: global.Log.warn };
  const created = [];
  const warnings = [];
  const draws = [];
  global.Image = function () {
    this.naturalWidth = 200;
    this.naturalHeight = 100;
    created.push(this);
  };
  global.document = {
    createElement: function () {
      return {
        getContext: function () {
          return {
            drawImage: function (img, x, y, w, h) { draws.push({ img, w, h }); }
          };
        }
      };
    }
  };
  global.Log.warn = (msg) => warnings.push(msg);
  try {
    fn({ created, warnings, draws });
  } finally {
    global.Image = saved.Image;
    global.document = saved.document;
    global.Log.warn = saved.warn;
  }
}
function imageInstance(options) {
  const inst = createInstance({ customImages: options });
  inst.intensityScale = 1.0;
  inst.file = (f) => "modules/MMM-OverlayEffects/" + f;
  return inst;
}

// Which effects show images
const noImages = createInstance();
assert.deepStrictEqual(noImages.config.customImages.files, [], "No images by default");
assert(noImages.showsCustomImages("snow") && noImages.showsCustomImages("santas"), "Images go with snow and Santas by default");
assert(!noImages.showsCustomImages("hearts"), "...and not with other effects");
const heartImages = createInstance({ customImages: { effects: ["hearts"] } });
assert(heartImages.showsCustomImages("hearts") && !heartImages.showsCustomImages("snow"), "effects chooses which effects show images");
assert.strictEqual(createInstance({ customImages: { effects: null } }).showsCustomImages("snow"), false, "No effects list, no images");

withFakeImages(({ created, warnings, draws }) => {
  const inst = imageInstance({ files: ["custom/a.svg", "custom/missing.png", " "], count: 20, sizeMin: 20, sizeMax: 44 });
  inst.initCustomImages(1080, 1920);
  assert.deepStrictEqual(created.map((i) => i.src), ["modules/MMM-OverlayEffects/custom/a.svg", "modules/MMM-OverlayEffects/custom/missing.png"], "Paths are relative to the module folder; blank entries are ignored");
  created[0].onload();
  assert.strictEqual(inst.imageParticles.length, 0, "No images until every file has loaded or failed");
  created[1].onerror();
  assert.strictEqual(inst.imageParticles.length, 20, "The working images fill the whole count");
  assert(inst.imageParticles.every((p) => p.image === "custom/a.svg" && p.sprite), "An image that fails to load is skipped");
  assert(warnings.length === 1 && warnings[0].includes("custom/missing.png"), "A failed image logs one warning naming the file");
  const sizes = new Set(inst.imageParticles.map((p) => p.size));
  for (const size of sizes) assert(size >= 20 && size <= 44, `Image size within sizeMin..sizeMax (got ${size})`);
  assert.strictEqual(draws.length, sizes.size, "Each image is drawn once per size and then reused");
  for (const d of draws) assert.strictEqual(d.w, d.h * 2, `A 2:1 image keeps its proportions (${d.w}x${d.h})`);

  // Restarting reuses the loaded image and only retries the failed one
  inst.stopAnimation();
  assert.strictEqual(inst.imageParticles.length, 0, "Stopping the effect removes the images");
  inst.initCustomImages(1080, 1920);
  assert.strictEqual(created.length, 3, "Loaded images are not loaded again");
  created[2].onload();
  assert.strictEqual(inst.imageParticles.length, 20, "Images return after a restart");
});

withFakeImages(({ created }) => {
  const inst = imageInstance({ files: ["custom/a.svg"], count: 10 });
  inst.initCustomImages(1080, 1920);
  inst.stopAnimation();
  created[0].onload();
  assert.strictEqual(inst.imageParticles.length, 0, "Images that finish loading after the effect stopped are ignored");
  inst.initCustomImages(1080, 1920);
  assert.strictEqual(inst.imageParticles.length, 10, "Already loaded images appear right away");
  inst.intensityScale = 1.6;
  inst.initCustomImages(1080, 1920);
  assert.strictEqual(inst.imageParticles.length, 16, "count scales with intensity");
});

withFakeImages(({ created }) => {
  const inst = imageInstance({ files: ["custom/a.svg"], count: 0 });
  inst.initCustomImages(1080, 1920);
  assert.strictEqual(created.length, 0, "count: 0 loads nothing");
  assert.strictEqual(inst.resolveImageUrl("https://example.com/a.png"), "https://example.com/a.png", "Full URLs are kept");
  assert.strictEqual(inst.resolveImageUrl("/modules/x/a.png"), "/modules/x/a.png", "Absolute paths are kept");
  const square = inst.createImageSprite({ naturalWidth: 0, naturalHeight: 0 }, 30);
  assert(square.canvas.width === 32 && square.canvas.height === 32, "An SVG without dimensions is drawn square");
});

// A single effect name works like a list, and unusable names log a warning
withFakeImages(({ warnings }) => {
  const single = createInstance({ customImages: { effects: "snow" } });
  assert(single.showsCustomImages("snow") && !single.showsCustomImages("santas"), "A single effect name works without a list");
  assert.strictEqual(warnings.length, 0, "...and logs no warning");
  const typo = createInstance({ customImages: { effects: ["snows", "mirrored", "hearts"] } });
  assert(typo.showsCustomImages("hearts") && !typo.showsCustomImages("mirrored"), "Usable names still work next to unusable ones");
  assert(warnings.length === 2 && warnings[0].includes("snows") && warnings[1].includes("mirrored"), "Each unusable name logs a warning");
});

// A file that never finishes loading only holds the others back for a while
withFakeImages(({ created, warnings }) => {
  const saved = { setTimeout: global.setTimeout, clearTimeout: global.clearTimeout };
  let fire = null;
  global.setTimeout = (fn) => { fire = fn; return 1; };
  global.clearTimeout = () => { fire = null; };
  try {
    const inst = imageInstance({ files: ["custom/a.svg", "custom/stuck.png"], count: 10 });
    inst.initCustomImages(1080, 1920);
    created[0].onload();
    assert.strictEqual(inst.imageParticles.length, 0, "The others wait for a slow file at first");
    fire();
    assert(inst.imageParticles.length === 10 && inst.imageParticles.every((p) => p.image === "custom/a.svg"), "After the wait, the loaded images show without it");
    assert(warnings.length === 1 && warnings[0].includes("custom/stuck.png") && !warnings[0].includes("custom/a.svg"), "The warning names only the slow file");
    created[1].onload();
    assert.strictEqual(inst.imageParticles.length, 10, "A late file doesn't add a second set of images");
    inst.initCustomImages(1080, 1920);
    assert(created.length === 2 && inst.imageParticles.length === 10, "...but is ready for the next start");

    const slow = imageInstance({ files: ["custom/b.svg"], count: 10 });
    slow.initCustomImages(1080, 1920);
    fire();
    assert.strictEqual(slow.imageParticles.length, 0, "Nothing to show while no image has loaded");
    created[2].onload();
    assert.strictEqual(slow.imageParticles.length, 10, "A slow only image still appears once it loads");
  } finally {
    global.setTimeout = saved.setTimeout;
    global.clearTimeout = saved.clearTimeout;
  }
});

// rotation: spin turns right round, sway only tilts, none stays level
withFakeImages(({ warnings }) => {
  const ctx = { setTransform: function () {}, drawImage: function () {} };
  // The largest angle any image reaches in 60 seconds
  function maxAngle(options) {
    const inst = imageInstance(Object.assign({ files: ["custom/a.svg"], count: 30 }, options));
    inst.loadedImages = { "custom/a.svg": { naturalWidth: 10, naturalHeight: 10 } };
    inst.initCustomImages(1080, 1920);
    let max = 0;
    for (let i = 0; i < 3600; i++) {
      inst.renderEmojiLayer(ctx, inst.imageParticles, 1080, 1920, 1, 0.3);
      for (const p of inst.imageParticles) max = Math.max(max, Math.abs(p.rotation));
    }
    return max;
  }
  assert.strictEqual(registeredModule.defaults.customImages.rotation, "spin", "Images spin by default");
  assert(maxAngle({}) > Math.PI, "Spinning images turn past upside down");
  const sway = maxAngle({ rotation: "sway" });
  assert(sway > 0.09 && sway <= 0.2, `Swaying images only tilt gently (got ${sway})`);
  assert.strictEqual(maxAngle({ rotation: "none" }), 0, "Images with no rotation stay level");
  assert.strictEqual(warnings.length, 0, "Valid values log no warning");
  assert(maxAngle({ rotation: "wobble" }) > Math.PI, "An unknown value falls back to spin");
  assert(warnings.length === 1 && warnings[0].includes("wobble"), "...and logs a warning");
});
console.log("  ✓ Images load once, keep their proportions, and failed or late ones are skipped\n");

console.log("ALL TESTS PASSED! 🎉");
