/**
 * MagicMirror² Module: MMM-OverlayEffects
 *
 * Fullscreen atmospheric and holiday overlay effects:
 * - October: Spider webs in corners with hanging spider, plus a spider that
 *   crawls across the screen every so often
 * - December: Realistic gentle snowfall with twinkling Christmas lights
 *   strung around the screen edges, and optional roaming snowballs that build
 *   snowmen which come to life (also on the Santas days)
 * - July 1-4: Spectacular fireworks
 * - Feb 14: Floating hearts and heart-eyes emojis
 * - New Year’s Eve / Day (Dec 31, Jan 1): Vibrant falling 3D confetti
 * - St. Patrick’s Day (March 17): Falling 3- and 4-leaf green clovers
 * - Thanksgiving: Falling wobbling turkey emojis
 * - Christmas Eve / Day (Dec 24-25): Falling Santas (with optional snow and
 *   Christmas lights)
 * - April Fools' Day (April 1): The whole mirror is shown flipped horizontally
 *
 * Author: bl8demast3r
 * Written with AI assistance (Claude by Anthropic)
 * License: MIT
 */

// All motion constants are tuned per 60 fps frame; the render loop scales them
// by elapsed time so effects run at the same speed on any refresh rate.
const OVERLAY_FRAME_MS = 1000 / 60;
// Cap a single step (e.g. after a stall) so particles never jump across the screen
const OVERLAY_MAX_STEP = 4;
const OVERLAY_TAU = Math.PI * 2;
const OVERLAY_EFFECTS = ["spiderwebs", "snow", "fireworks", "hearts", "confetti", "clovers", "turkeys", "santas", "mirrored"];
const OVERLAY_IMAGE_EFFECTS = ["snow", "santas", "fireworks", "hearts", "confetti", "clovers", "turkeys"]; // can show customImages
const OVERLAY_IMAGE_WAIT_MS = 5000; // how long a slow custom image may hold back the others
const OVERLAY_EMOJI_FONT = 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
// Snowmen: radius of the cached snowball image, and animation timings
const OVERLAY_SNOWBALL_R = 96;
const OVERLAY_STACK_FRAMES = 36; // a ball hopping onto a snowman
const OVERLAY_APPEAR_FRAMES = 30; // face, arms, scarf and hat popping in
const OVERLAY_MELT_MS = 3000;
const OVERLAY_GLOW_FADE_FRAMES = 45; // the two-ball snowman's "calling" glow fading in or out
const OVERLAY_GLOW_RING_FRAMES = 120; // one ring rippling out from it
const OVERLAY_KING_SCALE = 1.2; // a king snowman grows this much bigger
const OVERLAY_CORONATION_FRAMES = 60; // its crown dropping on and the king growing
const OVERLAY_KING_COLOR = "#C8102E"; // crimson cape and scarf
const OVERLAY_HEAD_PULL_PX = 350; // a roaming ball this close to a two-ball snowman heads for it
const OVERLAY_BALL_PULL_PX = 300; // roaming balls this close drift toward each other
const OVERLAY_BOUNCE_COOLDOWN_MS = 4000; // after a bounce, a ball ignores those pulls for a while

Module.register("MMM-OverlayEffects", {
  defaults: {
    // Force a specific effect regardless of date:
    // "spiderwebs" | "snow" | "fireworks" | "hearts" | "confetti" | "clovers" | "turkeys" | "santas" | "mirrored" | null
    forceEffect: null,

    // Test a simulated date: "YYYY-MM-DD" or null
    testDate: null,

    // Fallback interval to re-check the date (a check also runs right after midnight)
    checkInterval: 10 * 60 * 1000,

    // Particle density / intensity: "low" (0.55x), "medium" (1.0x), "high" (1.6x)
    intensity: "medium",

    // Optional frame rate cap (e.g. 15 or 30 for Raspberry Pi); null uses the display refresh rate
    maxFps: null,

    // Internal canvas resolution scale (0.25 to 1.0); e.g. 0.5 renders 1/4 of the pixels for Raspberry Pi
    renderScale: 1,

    // Enable or disable individual effects
    enabledEffects: {
      spiderwebs: true,
      snow: true,
      fireworks: true,
      hearts: true,
      confetti: true,
      clovers: true,
      turkeys: true,
      santas: true,
      mirrored: true
    },

    // --- October: Spider Webs Settings ---
    spiderwebs: {
      corners: ["top-left", "top-right"], // ["top-left", "top-right", "bottom-left", "bottom-right"]
      showSpider: true,
      spiderCorner: "top-right", // "top-left" or "top-right"
      webColor: "rgba(255, 255, 255, 0.45)",
      webSize: 320,
      // A spider that wanders across the screen from one edge to the opposite one
      crawlingSpider: true,
      crawlDelayMin: 20000, // ms between crawls (random within this range)
      crawlDelayMax: 60000,
      crawlSpeed: 1.8, // px per frame while moving
      crawlerSize: 44 // px
    },

    // --- December: Snow Settings ---
    snow: {
      count: 90,
      speedMin: 0.8,
      speedMax: 2.2,
      sizeMin: 1.5,
      sizeMax: 4.5,
      wind: 0.3,
      showLights: true, // Christmas lights around the screen edges
      emojis: [], // optional emojis or symbols (e.g. ["❄️", "❅", "❆", "☃️", "*"])
      emojiCount: 25, // number of emoji/symbol particles when emojis is non-empty
      emojiSizeMin: 14, // min font size in px for emojis/symbols
      emojiSizeMax: 28, // max font size in px for emojis/symbols
      emojiColor: "#FFFFFF", // fill color for monochrome text symbols (e.g. "❅", "❆", "*")
      showSnowmen: false // snowballs that roam the screen, grow and build snowmen that come to life
    },

    // --- Custom Images: your own files falling along with the effects listed in effects ---
    customImages: {
      files: [], // image files (SVG, PNG, ...), relative to the module folder (e.g. ["custom/flake.svg"])
      effects: ["snow", "santas"], // also "fireworks", "hearts", "confetti", "clovers", "turkeys"
      count: 25,
      speedMin: 0.8,
      speedMax: 2.2,
      sizeMin: 20, // px, longest side of the image
      sizeMax: 44,
      rotation: "spin" // "spin" (turns all the way round), "sway" (tilts gently, stays upright) or "none"
    },

    // --- December: Snowmen (shown with snow or Santas when their showSnowmen is true) ---
    snowmen: {
      maxSnowballs: 3, // snowballs rolling at the same time
      maxSnowmen: 2, // snowmen standing at the same time; other snowballs bounce off each other
      spawnDelayMin: 12000, // ms between new snowballs (random within this range)
      spawnDelayMax: 24000,
      headSpawnDelayMin: 2000, // faster, while a two-ball snowman waits for its head
      headSpawnDelayMax: 5000,
      speedMin: 0.6, // rolling speed in px per frame
      speedMax: 1.5,
      startSize: 8, // starting snowball radius in px
      maxSize: 30, // hard cap on a snowball's radius in px (a finished snowman is up to ~4.8x this tall, a king ~5.8x)
      aliveMin: 10000, // ms a finished snowman comes to life (random within this range)
      aliveMax: 25000,
      kingChance: 0.005, // ultra rare: chance a finished snowman is crowned king (0.005 = 1 in 200)
      kingAliveMin: 180000, // ms a king snowman reigns (random within this range, up to 10 minutes)
      kingAliveMax: 600000,
      waitTime: 60000, // ms a two-ball snowman waits for its head before it melts
      scarfColors: ["#FF3B30", "#0A84FF", "#34C759", "#FFCC00", "#BF5AF2"] // scarf and hat colors
    },

    // --- December: Christmas Lights (shown with snow and Santas) ---
    lights: {
      edges: ["top", "right", "bottom", "left"],
      spacing: 64, // px between bulbs
      bulbSize: 12, // bulb width in px
      colors: [
        "#FF3B30", // red
        "#FFCC00", // yellow
        "#34C759", // green
        "#0A84FF", // blue
        "#FF9500", // orange
        "#BF5AF2"  // purple
      ],
      wireColor: "#2E4A2F",
      twinkle: true // bulbs slowly fade in and out; false keeps them steadily lit
    },

    // --- July 1-4: Fireworks Settings ---
    fireworks: {
      dates: [1, 2, 3, 4], // days of July (1, 2, 3, 4)
      launchInterval: 1100, // ms between rocket launches
      sparkCount: 65,
      colors: [
        "#FF3366", // bright red
        "#FFFFFF", // white
        "#00D4FF", // cyan / blue
        "#FFD700", // gold
        "#00FF88", // neon green
        "#D154FF", // purple
        "#FF9100"  // orange
      ]
    },

    // --- Feb 14: Hearts Settings ---
    hearts: {
      emojis: ["❤️", "💖", "💕", "💓", "💗", "😍", "🥰", "💘", "💌", "💝"],
      count: 32,
      direction: "up", // "up" (floating) or "down" (falling)
      speedMin: 0.9,
      speedMax: 2.2,
      sizeMin: 22,
      sizeMax: 42
    },

    // --- New Year's Eve / Day: Confetti Settings ---
    confetti: {
      count: 85,
      speedMin: 2.0,
      speedMax: 4.4,
      colors: [
        "#FFD700", // gold
        "#FF4081", // pink
        "#00E5FF", // cyan
        "#76FF03", // lime
        "#FF9100", // orange
        "#E040FB", // violet
        "#FFFFFF"  // white
      ]
    },

    // --- St. Patrick's Day: Clovers Settings ---
    clovers: {
      emojis: ["☘️", "🍀"],
      count: 35,
      speedMin: 1.2,
      speedMax: 2.8,
      sizeMin: 24,
      sizeMax: 44
    },

    // --- Thanksgiving: Turkeys Settings ---
    turkeys: {
      emojis: ["🦃"],
      count: 26,
      speedMin: 1.2,
      speedMax: 2.5,
      sizeMin: 28,
      sizeMax: 46,
      thanksgivingType: "us", // "us" (4th Thursday Nov) or "canadian" (2nd Monday Oct)
      thanksgivingIncludeWeekend: false // US: Thu-Sun, Canadian: Sat-Mon
    },

    // --- Christmas Eve / Day: Santas Settings ---
    santas: {
      emojis: ["🎅", "🤶", "🧑‍🎄"],
      count: 26,
      speedMin: 1.3,
      speedMax: 2.8,
      sizeMin: 28,
      sizeMax: 48,
      combineSnowWithSantas: true, // add light snow behind falling Santas
      showLights: true, // Christmas lights around the screen edges
      showSnowmen: false // snowballs that roam the screen and build snowmen (see the snowmen options)
    },

    // Custom schedule overrides
    // e.g. [{ name: "Birthday", month: 5, day: 20, effect: "confetti" }]
    customSchedules: []
  },

  getStyles: function () {
    return ["MMM-OverlayEffects.css"];
  },

  start: function () {
    Log.info("Starting module: " + this.name);
    this.applyConfigDefaults();

    this.currentEffect = null;
    this.override = null; // { effect } set by notifications; survives date checks
    this.overrideTimer = null;
    this.suspended = false;
    this.hiddenByPage = typeof document !== "undefined" && !!document.hidden;
    this.animationRunning = false;
    this.rafId = null;
    this.frameTimer = null;
    this.lastFrameTime = null;
    this.resizeTimer = null;
    this.viewportWidth = 0;
    this.viewportHeight = 0;
    this.renderScale = this.getRenderScale();
    this.canvas = null;
    this.ctx = null;
    this.lightsCanvas = null;
    this.lights = null;
    this.crawlerEl = null;
    this.crawler = null;
    this.crawlTimer = null;
    this.particles = [];
    this.secondaryParticles = [];
    this.imageParticles = [];
    this.rockets = [];
    this.sparks = [];
    this.sparkPool = [];
    this.dotSprites = {};
    this.emojiSprites = {};
    this.imageSprites = {};
    this.loadedImages = {}; // kept across restarts, so images load only once
    this.snowmen = null;
    this.snowballSprites = null;

    this.intensityScale = 1.0;
    if (this.config.intensity === "low") {
      this.intensityScale = 0.55;
    } else if (this.config.intensity === "high") {
      this.intensityScale = 1.6;
    }

    this.currentEffect = this.resolveEffect();

    // Date checks: right after each midnight, plus a periodic fallback
    const self = this;
    this.checkTimer = setInterval(function () {
      self.refreshEffect();
    }, this.config.checkInterval);
    this.scheduleMidnightCheck();

    this.onResize = function () {
      clearTimeout(self.resizeTimer);
      self.resizeTimer = setTimeout(function () {
        self.resizeTimer = null;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const scale = self.getRenderScale();
        self.viewportWidth = w;
        self.viewportHeight = h;
        self.renderScale = scale;
        if (self.canvas) {
          self.sizeCanvas(self.canvas, w, h, scale);
        }
        if (self.lightsCanvas) {
          self.sizeCanvas(self.lightsCanvas, w, h, scale);
          // Resizing clears the canvas and the strands depend on the screen size
          if (self.lights) self.initLights();
        }
      }, 150);
    };
    window.addEventListener("resize", this.onResize);

    this.onVisibilityChange = function () {
      self.hiddenByPage = !!document.hidden;
      if (self.hiddenByPage) {
        self.stopAnimation();
      } else if (!self.suspended && self.currentEffect && self.currentEffect !== "mirrored") {
        if (self.currentEffect === "spiderwebs") {
          self.scheduleCrawl(true);
        } else {
          self.startCanvasAnimation();
        }
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibilityChange);
    }
  },

  // MagicMirror merges user config with defaults only one level deep, so a
  // partial nested object (e.g. snow: { count: 50 }) would drop the other keys.
  applyConfigDefaults: function () {
    this.config = this.mergeDeep(this.mergeDeep({}, this.defaults), this.config || {});
    this.checkImageEffects();
  },

  mergeDeep: function (target, source) {
    for (const key in source) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      const value = source[key];
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const base = target[key] && typeof target[key] === "object" && !Array.isArray(target[key]) ? target[key] : {};
        target[key] = this.mergeDeep(Object.assign({}, base), value);
      } else {
        target[key] = value;
      }
    }
    return target;
  },

  suspend: function () {
    Log.info(this.name + " suspended.");
    this.suspended = true;
    this.stopAnimation();
    this.setMirrored(false);
  },

  resume: function () {
    Log.info(this.name + " resumed.");
    this.suspended = false;
    if (this.currentEffect === "mirrored") {
      this.setMirrored(true);
    } else if (this.hiddenByPage) {
      return;
    } else if (this.currentEffect === "spiderwebs") {
      this.scheduleCrawl(true);
    } else if (this.currentEffect && this.currentEffect !== "spiderwebs") {
      this.startCanvasAnimation();
    }
  },

  getRenderScale: function () {
    const raw = Number(this.config.renderScale);
    if (!raw || raw <= 0 || !isFinite(raw)) return 1;
    return Math.min(Math.max(raw, 0.25), 1);
  },

  sizeCanvas: function (canvas, w, h, scale) {
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
  },

  releaseCanvas: function (canvas) {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  },

  // Stops all timers and listeners (used by the standalone preview)
  destroy: function () {
    this.stopAnimation();
    this.releaseCanvas(this.canvas);
    this.releaseCanvas(this.lightsCanvas);
    this.canvas = null;
    this.ctx = null;
    this.lightsCanvas = null;
    this.setMirrored(false);
    clearInterval(this.checkTimer);
    clearTimeout(this.midnightTimer);
    clearTimeout(this.overrideTimer);
    clearTimeout(this.resizeTimer);
    window.removeEventListener("resize", this.onResize);
    if (typeof document !== "undefined" && this.onVisibilityChange) {
      document.removeEventListener("visibilitychange", this.onVisibilityChange);
    }
  },

  scheduleMidnightCheck: function () {
    const self = this;
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    this.midnightTimer = setTimeout(function () {
      self.refreshEffect();
      self.scheduleMidnightCheck();
    }, next - now);
  },

  // -------------------------------------------------------------
  // EFFECT SELECTION
  // -------------------------------------------------------------
  isValidEffect: function (effect) {
    return OVERLAY_EFFECTS.indexOf(effect) !== -1;
  },

  validateEffect: function (effect, source) {
    if (!effect) return null;
    if (this.isValidEffect(effect)) return effect;
    Log.warn(this.name + ': Unknown effect "' + effect + '" from ' + source + ". Valid: " + OVERLAY_EFFECTS.join(", "));
    return null;
  },

  resolveEffect: function () {
    return this.override ? this.override.effect : this.determineActiveEffect();
  },

  refreshEffect: function () {
    const nextEffect = this.resolveEffect();
    if (nextEffect !== this.currentEffect) {
      Log.info(this.name + ": Transitioning effect from " + this.currentEffect + " to " + nextEffect);
      this.currentEffect = nextEffect;
      this.updateDom(0);
    }
  },

  // Calculate US Thanksgiving (4th Thursday of November)
  getUSThanksgiving: function (year) {
    const firstDayNov = new Date(year, 10, 1);
    const dayOfWeek = firstDayNov.getDay();
    const offset = (4 - dayOfWeek + 7) % 7;
    const firstThursday = 1 + offset;
    return firstThursday + 21;
  },

  // Calculate Canadian Thanksgiving (2nd Monday of October)
  getCanadianThanksgiving: function (year) {
    const firstDayOct = new Date(year, 9, 1);
    const dayOfWeek = firstDayOct.getDay();
    const offset = (1 - dayOfWeek + 7) % 7;
    const firstMonday = 1 + offset;
    return firstMonday + 7;
  },

  // Determine which holiday effect should be active right now
  determineActiveEffect: function () {
    // 1. Force effect override
    if (this.config.forceEffect) {
      return this.validateEffect(this.config.forceEffect, "forceEffect");
    }

    // Reference date
    let date = new Date();
    if (this.config.testDate) {
      date = new Date(this.config.testDate + "T12:00:00");
    }

    const month = date.getMonth() + 1; // 1 - 12
    const day = date.getDate();
    const year = date.getFullYear();
    const enabled = this.config.enabledEffects;

    // Check custom schedules first
    if (Array.isArray(this.config.customSchedules)) {
      for (let i = 0; i < this.config.customSchedules.length; i++) {
        const cs = this.config.customSchedules[i];
        if (cs.month === month && (cs.day === day || (cs.startDay <= day && cs.endDay >= day))) {
          const effect = this.validateEffect(cs.effect, "customSchedules");
          if (effect) return effect;
        }
      }
    }

    // 2. High-priority specific date holidays:
    // New Year's Eve (Dec 31) & New Year's Day (Jan 1) -> Confetti
    if (enabled.confetti && ((month === 12 && day === 31) || (month === 1 && day === 1))) {
      return "confetti";
    }

    // Christmas Eve & Christmas Day (Dec 24 - 25) -> Santas
    if (enabled.santas && month === 12 && (day === 24 || day === 25)) {
      return "santas";
    }

    // Valentine's Day (Feb 14) -> Hearts
    if (enabled.hearts && month === 2 && day === 14) {
      return "hearts";
    }

    // St. Patrick's Day (March 17) -> Clovers
    if (enabled.clovers && month === 3 && day === 17) {
      return "clovers";
    }

    // July 1-4 -> Fireworks
    const fwDates = this.config.fireworks.dates || [1, 2, 3, 4];
    if (enabled.fireworks && month === 7 && fwDates.includes(day)) {
      return "fireworks";
    }

    // Thanksgiving -> Turkeys
    if (enabled.turkeys) {
      const includeWeekend = this.config.turkeys.thanksgivingIncludeWeekend;
      if (this.config.turkeys.thanksgivingType === "canadian") {
        // Long weekend runs Saturday through the Monday holiday
        const canDay = this.getCanadianThanksgiving(year);
        if (month === 10 && (day === canDay || (includeWeekend && day >= canDay - 2 && day <= canDay))) {
          return "turkeys";
        }
      } else {
        // Thursday through Sunday
        const usDay = this.getUSThanksgiving(year);
        if (month === 11 && (day === usDay || (includeWeekend && day >= usDay && day <= usDay + 3))) {
          return "turkeys";
        }
      }
    }

    // April Fools' Day (April 1) -> Mirrored screen
    if (enabled.mirrored && month === 4 && day === 1) {
      return "mirrored";
    }

    // 3. Month-long atmospheric effects:
    // October -> Spider webs in corner
    if (enabled.spiderwebs && month === 10) {
      return "spiderwebs";
    }

    // December -> Snow
    if (enabled.snow && month === 12) {
      return "snow";
    }

    return null;
  },

  getDom: function () {
    const wrapper = document.createElement("div");
    wrapper.className = "mmm-overlay-root mmm-overlay-fade-in";

    // Clean up previous animations and release old GPU canvas buffers
    this.stopAnimation();
    this.releaseCanvas(this.canvas);
    this.releaseCanvas(this.lightsCanvas);
    this.canvas = null;
    this.ctx = null;
    this.lightsCanvas = null;
    this.crawlerEl = null;
    this.setMirrored(this.currentEffect === "mirrored" && !this.suspended);

    if (!this.currentEffect || this.currentEffect === "mirrored") {
      return wrapper; // Empty overlay when no holiday is active
    }

    if (this.currentEffect === "spiderwebs") {
      this.buildSpiderWebsDom(wrapper);
      if (!this.suspended && !this.hiddenByPage) {
        this.scheduleCrawl(true);
      }
    } else {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const scale = this.getRenderScale();
      this.viewportWidth = w;
      this.viewportHeight = h;
      this.renderScale = scale;

      // Wire and unlit bulbs sit on their own canvas, drawn once, under the
      // animated canvas
      if (this.showsLights(this.currentEffect)) {
        this.lightsCanvas = document.createElement("canvas");
        this.lightsCanvas.className = "mmm-overlay-canvas";
        this.sizeCanvas(this.lightsCanvas, w, h, scale);
        wrapper.appendChild(this.lightsCanvas);
      }

      this.canvas = document.createElement("canvas");
      this.canvas.className = "mmm-overlay-canvas";
      this.sizeCanvas(this.canvas, w, h, scale);
      this.ctx = this.canvas.getContext("2d");
      wrapper.appendChild(this.canvas);

      // First frame is drawn on the next animation frame, after DOM insertion
      if (!this.suspended && !this.hiddenByPage) {
        this.startCanvasAnimation();
      }
    }

    return wrapper;
  },

  // -------------------------------------------------------------
  // MIRRORED EFFECT (April Fools' Day)
  // -------------------------------------------------------------
  // Flips the entire page (every module, not just this overlay) horizontally
  setMirrored: function (on) {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("mmm-overlay-mirrored", on);
  },

  // -------------------------------------------------------------
  // SPIDER WEBS EFFECT (October)
  // -------------------------------------------------------------
  generateCornerWebSvg: function (size, color) {
    const angles = [0, 15, 30, 45, 60, 75, 90].map(function (a) {
      return (a * Math.PI) / 180;
    });
    const ringFactors = [0.15, 0.28, 0.44, 0.62, 0.81, 1.0];
    const rings = ringFactors.map(function (f) {
      return f * size;
    });

    let spokes = "";
    for (let i = 0; i < angles.length; i++) {
      const a = angles[i];
      const x = (Math.cos(a) * size * 1.06).toFixed(1);
      const y = (Math.sin(a) * size * 1.06).toFixed(1);
      spokes += "M0,0 L" + x + "," + y + " ";
    }

    let curves = "";
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const r = rings[rIdx];
      for (let i = 0; i < angles.length - 1; i++) {
        const a1 = angles[i];
        const a2 = angles[i + 1];
        const aMid = (a1 + a2) / 2;
        const x1 = (Math.cos(a1) * r).toFixed(1);
        const y1 = (Math.sin(a1) * r).toFixed(1);
        const x2 = (Math.cos(a2) * r).toFixed(1);
        const y2 = (Math.sin(a2) * r).toFixed(1);
        const sag = r * 0.09;
        const cx = (Math.cos(aMid) * (r - sag)).toFixed(1);
        const cy = (Math.sin(aMid) * (r - sag)).toFixed(1);
        curves += "M" + x1 + "," + y1 + " Q" + cx + "," + cy + " " + x2 + "," + y2 + " ";
      }
    }

    return (
      // Anchored to the corner (xMinYMin) so the web still reaches the screen
      // edges when the 40vw/40vh cap makes its box non-square
      '<svg viewBox="0 0 ' + size + " " + size + '" width="100%" height="100%" preserveAspectRatio="xMinYMin meet" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="' + spokes + '" stroke="' + color + '" stroke-width="1.3" fill="none" opacity="0.85" />' +
      '<path d="' + curves + '" stroke="' + color + '" stroke-width="1.1" fill="none" opacity="0.75" />' +
      "</svg>"
    );
  },

  generateSpiderSvg: function () {
    return (
      // The thread starts well above the top of the box (drawn with overflow
      // visible) so its end never shows when the spider bobs downward
      '<svg viewBox="0 0 60 160" width="60" height="160" overflow="visible" xmlns="http://www.w3.org/2000/svg">' +
      '  <line x1="30" y1="-100" x2="30" y2="108" stroke="rgba(255,255,255,0.4)" stroke-width="1.2" />' +
      '  <path d="M30,116 Q18,102 6,112 M30,120 Q14,115 4,126 M30,124 Q14,128 8,142 M30,126 Q20,138 12,150" stroke="#777" stroke-width="1.4" fill="none" stroke-linecap="round" />' +
      '  <path d="M30,116 Q42,102 54,112 M30,120 Q46,115 56,126 M30,124 Q46,128 52,142 M30,126 Q40,138 48,150" stroke="#777" stroke-width="1.4" fill="none" stroke-linecap="round" />' +
      '  <ellipse cx="30" cy="132" rx="9" ry="12" fill="#222" stroke="#555" stroke-width="1" />' +
      '  <ellipse cx="30" cy="132" rx="3" ry="5" fill="#444" opacity="0.5" />' +
      '  <circle cx="30" cy="118" r="6" fill="#181818" stroke="#555" stroke-width="0.9" />' +
      '  <circle cx="28" cy="116" r="1.1" fill="#ff3333" />' +
      '  <circle cx="32" cy="116" r="1.1" fill="#ff3333" />' +
      "</svg>"
    );
  },

  buildSpiderWebsDom: function (wrapper) {
    const cfg = this.config.spiderwebs;
    const corners = cfg.corners || ["top-left", "top-right"];
    const size = cfg.webSize || 320;
    const color = cfg.webColor || "rgba(255, 255, 255, 0.45)";
    const webSvg = this.generateCornerWebSvg(size, color);

    for (let i = 0; i < corners.length; i++) {
      const webDiv = document.createElement("div");
      webDiv.className = "mmm-web-corner " + corners[i];
      webDiv.style.width = size + "px";
      webDiv.style.height = size + "px";
      webDiv.innerHTML = webSvg;
      wrapper.appendChild(webDiv);
    }

    if (cfg.showSpider) {
      const spiderDiv = document.createElement("div");
      spiderDiv.className = "mmm-spider-container";
      // Hang the spider from the web, 140px in from the edge on a 320px web
      const inset = Math.round(size * 0.44) + "px";
      if (String(cfg.spiderCorner).indexOf("left") !== -1) {
        spiderDiv.style.left = inset;
      } else {
        spiderDiv.style.right = inset;
      }
      const bobber = document.createElement("div");
      bobber.className = "mmm-spider-bobber";
      bobber.innerHTML = this.generateSpiderSvg();
      spiderDiv.appendChild(bobber);
      wrapper.appendChild(spiderDiv);
    }

    if (cfg.crawlingSpider) {
      const crawlerSize = cfg.crawlerSize || 44;
      const crawler = document.createElement("div");
      crawler.className = "mmm-crawler";
      crawler.style.width = crawlerSize + "px";
      crawler.style.height = crawlerSize + "px";
      crawler.innerHTML = this.generateCrawlerSvg();
      wrapper.appendChild(crawler);
      this.crawlerEl = crawler;
    }
  },

  // Top-down spider facing +x; legs are split into the two alternating sets of
  // a real spider's gait so CSS can swing them out of phase
  generateCrawlerSvg: function () {
    const legs = [
      [5, 3, 14, 12, 25, 9],
      [4, 4, 10, 14, 16, 22],
      [2, 4, -2, 15, -6, 23],
      [1, 3, -8, 12, -21, 18]
    ];
    const sets = ["", ""];
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i];
      for (let side = -1; side <= 1; side += 2) {
        const d = "M" + l[0] + "," + side * l[1] + " L" + l[2] + "," + side * l[3] + " L" + l[4] + "," + side * l[5] + " ";
        sets[(i + (side > 0 ? 1 : 0)) % 2] += d;
      }
    }
    return (
      '<svg viewBox="-30 -30 60 60" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<g stroke="#777" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path class="mmm-crawler-legs-a" d="' + sets[0] + '" />' +
      '<path class="mmm-crawler-legs-b" d="' + sets[1] + '" />' +
      "</g>" +
      '<ellipse cx="-9" cy="0" rx="11" ry="8" fill="#222" stroke="#555" stroke-width="1" />' +
      '<ellipse cx="-10" cy="0" rx="5" ry="2.5" fill="#444" opacity="0.5" />' +
      '<ellipse cx="5" cy="0" rx="6" ry="5" fill="#181818" stroke="#555" stroke-width="0.9" />' +
      '<circle cx="10" cy="-1.6" r="1.1" fill="#ff3333" />' +
      '<circle cx="10" cy="1.6" r="1.1" fill="#ff3333" />' +
      "</svg>"
    );
  },

  // Waits a random delay, then sends the spider across the screen. The render
  // loop only runs during a crawl, so the idle time between crawls costs nothing.
  scheduleCrawl: function (first) {
    if (!this.crawlerEl) return;
    clearTimeout(this.crawlTimer);
    this.crawlerEl.style.visibility = "hidden";
    const cfg = this.config.spiderwebs;
    const delay = first ? this.randomRange(3000, 10000) : this.randomRange(cfg.crawlDelayMin, cfg.crawlDelayMax);
    const self = this;
    this.crawlTimer = setTimeout(function () {
      self.crawlTimer = null;
      self.startCrawl();
    }, delay);
  },

  startCrawl: function () {
    if (!this.crawlerEl || this.suspended) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = this.config.spiderwebs.crawlerSize || 44;
    const self = this;
    const along = function (len) {
      return self.randomRange(len * 0.1, len * 0.9);
    };

    // Enter just off a random edge and head for a random point off the opposite one
    // (ax, ay) is the direction across the screen, used to detect the exit
    let x, y, tx, ty, ax, ay;
    const side = Math.floor(Math.random() * 4);
    if (side === 0) {
      x = -margin; y = along(h); tx = w + margin; ty = along(h); ax = 1; ay = 0;
    } else if (side === 1) {
      x = w + margin; y = along(h); tx = -margin; ty = along(h); ax = -1; ay = 0;
    } else if (side === 2) {
      x = along(w); y = -margin; tx = along(w); ty = h + margin; ax = 0; ay = 1;
    } else {
      x = along(w); y = h + margin; tx = along(w); ty = -margin; ax = 0; ay = -1;
    }

    this.crawler = {
      x: x,
      y: y,
      tx: tx,
      ty: ty,
      ax: ax,
      ay: ay,
      heading: Math.atan2(ty - y, tx - x),
      wander: 0, // offset (radians) from the bearing to the target
      speed: this.newCrawlSpeed(),
      pause: 0,
      nextPause: this.randomRange(60, 240),
      half: margin / 2,
      w: w,
      h: h,
      entered: false
    };
    this.crawlerEl.style.visibility = "visible";
    this.setCrawlerWalking(true);
    this.positionCrawler();
    this.startRenderLoop(function (step) {
      self.updateCrawler(step);
    });
  },

  newCrawlSpeed: function () {
    return this.config.spiderwebs.crawlSpeed * this.randomRange(0.6, 1.4);
  },

  setCrawlerWalking: function (walking) {
    this.crawlerEl.classList.toggle("mmm-crawler-walking", walking);
  },

  positionCrawler: function () {
    const c = this.crawler;
    this.crawlerEl.style.transform =
      "translate3d(" + (c.x - c.half).toFixed(1) + "px," + (c.y - c.half).toFixed(1) + "px,0) rotate(" + c.heading.toFixed(3) + "rad)";
  },

  updateCrawler: function (step) {
    const c = this.crawler;

    // Spiders move in bursts: stop now and then, then dart off at a new speed
    if (c.pause > 0) {
      c.pause -= step;
      if (c.pause <= 0) {
        c.speed = this.newCrawlSpeed();
        this.setCrawlerWalking(true);
      }
      return;
    }
    c.nextPause -= step;
    if (c.nextPause <= 0) {
      c.pause = this.randomRange(20, 110);
      c.nextPause = this.randomRange(60, 300);
      // Often pick a new direction while stopped
      if (Math.random() < 0.5) {
        c.wander = this.randomRange(-0.9, 0.9);
      }
      this.setCrawlerWalking(false);
      return;
    }

    // Random walk on the heading offset; capped well below 90 degrees so the
    // spider always keeps making progress toward the far edge
    c.wander = Math.min(Math.max(c.wander + (Math.random() - 0.5) * 0.15 * step, -0.9), 0.9);
    // Once it has wandered off a side edge, head straight back toward the target
    if (c.entered && (c.x < 0 || c.x > c.w || c.y < 0 || c.y > c.h)) {
      c.wander *= Math.pow(0.85, step);
    } else if (!c.entered && c.x >= 0 && c.x <= c.w && c.y >= 0 && c.y <= c.h) {
      c.entered = true;
    }
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    let turn = Math.atan2(dy, dx) + c.wander - c.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // normalize to [-PI, PI]
    c.heading += turn * Math.min(1, 0.08 * step);

    const move = c.speed * step;
    c.x += Math.cos(c.heading) * move;
    c.y += Math.sin(c.heading) * move;
    this.positionCrawler();

    // Done once it has crossed the far edge and is fully out of sight
    if ((c.x - c.tx) * c.ax + (c.y - c.ty) * c.ay >= 0) {
      this.stopAnimation();
      this.scheduleCrawl(false);
    }
  },

  // -------------------------------------------------------------
  // CANVAS EFFECTS ENGINE
  // -------------------------------------------------------------
  stopAnimation: function () {
    this.animationRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.frameTimer) {
      clearTimeout(this.frameTimer);
      this.frameTimer = null;
    }
    clearTimeout(this.crawlTimer);
    this.crawlTimer = null;
    this.crawler = null;
    this.lights = null;
    this.particles = [];
    this.secondaryParticles = [];
    this.imageParticles = [];
    this.rockets = [];
    this.sparks = [];
    this.sparkPool = [];
    this.dotSprites = {};
    this.emojiSprites = {};
    this.imageSprites = {};
    this.snowmen = null;
  },

  startCanvasAnimation: function () {
    if (!this.canvas || !this.ctx) return;
    this.stopAnimation();

    const w = this.viewportWidth || this.canvas.width;
    const h = this.viewportHeight || this.canvas.height;

    if (this.currentEffect === "snow") {
      this.initSnow(w, h);
    } else if (this.currentEffect === "fireworks") {
      this.initFireworks();
    } else if (this.currentEffect === "confetti") {
      this.initConfetti(w, h);
    } else if (this.currentEffect === "hearts" || this.currentEffect === "clovers" || this.currentEffect === "turkeys") {
      this.initEmojis(w, h, this.config[this.currentEffect]);
    } else if (this.currentEffect === "santas") {
      this.initSantas(w, h);
    }
    if (this.showsCustomImages(this.currentEffect)) {
      this.initCustomImages(w, h);
    }
    if (this.lightsCanvas) {
      this.initLights();
    }

    const self = this;
    this.startRenderLoop(function (step) {
      self.updateAndRender(step);
    });
  },

  // Calls onFrame(step) every animation frame (or at maxFps) until stopAnimation()
  startRenderLoop: function (onFrame) {
    this.animationRunning = true;
    this.lastFrameTime = null;
    const maxFps = this.config.maxFps;
    const minFrameMs = maxFps && maxFps > 0 ? 1000 / maxFps : 0;
    // The step cap guards against huge jumps after a stall. A capped frame rate
    // has longer frames by design, so scale the cap with it; otherwise motion
    // slows down below 15 fps (where one frame is more than 4 steps).
    const maxStep = OVERLAY_MAX_STEP * Math.max(1, minFrameMs / OVERLAY_FRAME_MS);
    const self = this;

    function scheduleNext(delayMs) {
      if (!self.animationRunning) return;
      if (delayMs > 4) {
        self.frameTimer = setTimeout(function () {
          self.frameTimer = null;
          if (self.animationRunning) {
            self.rafId = requestAnimationFrame(renderLoop);
          }
        }, delayMs);
      } else {
        self.rafId = requestAnimationFrame(renderLoop);
      }
    }

    function renderLoop(now) {
      self.rafId = null;
      if (!self.animationRunning) return;
      // Frame step in units of 60 fps frames
      let step = 1;
      if (self.lastFrameTime !== null) {
        step = Math.min(Math.max((now - self.lastFrameTime) / OVERLAY_FRAME_MS, 0), maxStep);
      }
      self.lastFrameTime = now;
      onFrame(step);
      // onFrame may have stopped the loop (e.g. a finished crawl)
      if (!self.animationRunning) return;
      if (minFrameMs > 0) {
        // Sleep until just before the next target vsync so Chromium doesn't wake at 60 Hz
        const elapsed = performance.now() - now;
        scheduleNext(Math.max(0, minFrameMs - elapsed - 8));
      } else {
        self.rafId = requestAnimationFrame(renderLoop);
      }
    }
    this.rafId = requestAnimationFrame(renderLoop);
  },

  randomRange: function (min, max) {
    return Math.random() * (max - min) + min;
  },

  // Small offscreen canvas with a filled circle, drawn with drawImage instead of
  // building and filling a new arc path for every point every frame
  createDotSprite: function (radius, color) {
    const size = Math.ceil(radius * 2) + 2;
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const sctx = sprite.getContext("2d");
    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.arc(size / 2, size / 2, radius, 0, OVERLAY_TAU);
    sctx.fill();
    return { canvas: sprite, half: size / 2 };
  },

  // Rasterizes an emoji or text symbol once at its exact display size. Drawing
  // glyphs with fillText every frame is far more expensive than a bitmap blit.
  createEmojiSprite: function (emoji, size, color) {
    const font = size + OVERLAY_EMOJI_FONT;
    const sprite = document.createElement("canvas");
    let sctx = sprite.getContext("2d");
    sctx.font = font;
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    const m = sctx.measureText(emoji);
    const pad = 2;
    const hasMetrics = typeof m.actualBoundingBoxLeft === "number" &&
      typeof m.actualBoundingBoxRight === "number" &&
      typeof m.actualBoundingBoxAscent === "number" &&
      typeof m.actualBoundingBoxDescent === "number";
    const left = Math.ceil(hasMetrics ? Math.max(0, m.actualBoundingBoxLeft) : size * 0.6) + pad;
    const right = Math.ceil(hasMetrics ? Math.max(0, m.actualBoundingBoxRight) : size * 0.6) + pad;
    const top = Math.ceil(hasMetrics ? Math.max(0, m.actualBoundingBoxAscent) : size * 0.6) + pad;
    const bottom = Math.ceil(hasMetrics ? Math.max(0, m.actualBoundingBoxDescent) : size * 0.6) + pad;

    sprite.width = left + right;
    sprite.height = top + bottom;
    // Resizing resets context state
    sctx = sprite.getContext("2d");
    sctx.font = font;
    // Color emoji fonts ignore fillStyle; monochrome text symbols (e.g. "❅", "*") use it
    sctx.fillStyle = color || "#FFFFFF";
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.fillText(emoji, left, top);
    // Offsets place the glyph anchor exactly where fillText(emoji, 0, 0) would
    return { canvas: sprite, offsetX: -left, offsetY: -top };
  },

  getEmojiSprite: function (emoji, size, color) {
    if (typeof document === "undefined") return null;
    const fill = color || "#FFFFFF";
    const key = emoji + "\0" + size + "\0" + fill;
    if (!this.emojiSprites) this.emojiSprites = {};
    if (!this.emojiSprites[key]) {
      this.emojiSprites[key] = this.createEmojiSprite(emoji, size, fill);
    }
    return this.emojiSprites[key];
  },

  normalizeEmojis: function (emojis) {
    if (typeof emojis === "string") {
      return emojis.trim().length > 0 ? [emojis] : [];
    }
    if (!Array.isArray(emojis)) return [];
    const result = [];
    for (let i = 0; i < emojis.length; i++) {
      if (typeof emojis[i] === "string" && emojis[i].trim().length > 0) {
        result.push(emojis[i]);
      }
    }
    return result;
  },

  // --- CUSTOM IMAGES ---
  // Accepts a single effect name as well as a list, and warns about names that
  // can't show images instead of silently ignoring them
  checkImageEffects: function () {
    const cfg = this.config.customImages;
    if (!cfg) return;
    const self = this;
    cfg.effects = this.normalizeEmojis(cfg.effects).filter(function (effect) {
      if (OVERLAY_IMAGE_EFFECTS.indexOf(effect) !== -1) return true;
      Log.warn(self.name + ': customImages.effects can\'t use "' + effect + '". Valid: ' + OVERLAY_IMAGE_EFFECTS.join(", "));
      return false;
    });
  },

  showsCustomImages: function (effect) {
    const cfg = this.config.customImages;
    return !!cfg && Array.isArray(cfg.effects) && cfg.effects.indexOf(effect) !== -1;
  },

  // The images are a layer of their own, added once the files have loaded. They
  // move and wrap like the emojis.
  initCustomImages: function (w, h) {
    const cfg = this.config.customImages;
    const layer = [];
    this.imageParticles = layer;
    const files = this.normalizeEmojis(cfg.files);
    const count = Math.max(0, Math.round((cfg.count || 0) * this.intensityScale));
    if (files.length === 0 || count === 0) return;

    const rotation = cfg.rotation;
    if (["spin", "sway", "none"].indexOf(rotation) === -1) {
      Log.warn(this.name + ': Unknown customImages.rotation "' + rotation + '", using "spin". Valid: spin, sway, none');
    }

    const self = this;
    this.loadImages(files, function (images) {
      // The effect was stopped or restarted while the images were loading
      if (self.imageParticles !== layer || images.length === 0) return;
      const imageCfg = {
        loadedImages: images,
        speedMin: cfg.speedMin,
        speedMax: cfg.speedMax,
        sizeMin: cfg.sizeMin,
        sizeMax: cfg.sizeMax
      };
      for (let i = 0; i < count; i++) {
        const p = self.createEmojiParticle(w, h, imageCfg, true);
        if (rotation === "sway" || rotation === "none") {
          p.rotation = 0;
          p.rotSpeed = 0;
          // Largest tilt in radians (about 6 to 11 degrees)
          if (rotation === "sway") p.tilt = self.randomRange(0.1, 0.2);
        }
        layer.push(p);
      }
    });
  },

  // Paths are relative to the module folder; full URLs and absolute paths are kept
  resolveImageUrl: function (src) {
    return /^([a-z][a-z\d+.-]*:|\/)/i.test(src) ? src : this.file(src);
  },

  // Loads every image, then calls done(images) once with the ones that worked, in
  // order. Files that fail are skipped with a warning and retried next time. Slow
  // files only hold the others back for OVERLAY_IMAGE_WAIT_MS; if they load after
  // done() was called, they join in the next time the effect starts.
  loadImages: function (sources, done) {
    if (typeof Image === "undefined") return;
    if (!this.loadedImages) this.loadedImages = {};
    const self = this;
    const cache = this.loadedImages;
    const waiting = new Set(sources);
    let waitTimer = null;
    let timedOut = false;
    let finished = false;

    function finishIfReady() {
      if (finished) return;
      const loaded = sources.filter(function (src) {
        return cache[src];
      });
      if (waiting.size > 0 && !(timedOut && loaded.length > 0)) return;
      finished = true;
      clearTimeout(waitTimer);
      done(loaded.map(function (src) {
        return { src: src, img: cache[src] };
      }));
    }

    function settle(src) {
      waiting.delete(src);
      finishIfReady();
    }

    Array.from(waiting).forEach(function (src) {
      if (cache[src]) {
        settle(src);
        return;
      }
      const img = new Image();
      img.onload = function () {
        cache[src] = img;
        settle(src);
      };
      img.onerror = function () {
        Log.warn(self.name + ': Could not load image "' + src + '", skipping it.');
        settle(src);
      };
      img.src = self.resolveImageUrl(src);
    });

    if (!finished) {
      waitTimer = setTimeout(function () {
        timedOut = true;
        Log.warn(self.name + ": Still waiting for image(s), not holding back the others: " + Array.from(waiting).join(", "));
        finishIfReady();
      }, OVERLAY_IMAGE_WAIT_MS);
    }
  },

  // Draws an image once at its display size (longest side = size), like the emojis
  createImageSprite: function (img, size) {
    // An SVG without its own dimensions may report 0; treat it as square
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const fit = size / Math.max(iw, ih);
    const w = Math.max(1, Math.round(iw * fit));
    const h = Math.max(1, Math.round(ih * fit));
    const pad = 1; // transparent border keeps the edges smooth when rotated
    const sprite = document.createElement("canvas");
    sprite.width = w + pad * 2;
    sprite.height = h + pad * 2;
    const sctx = sprite.getContext("2d");
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, pad, pad, w, h);
    return { canvas: sprite, offsetX: -sprite.width / 2, offsetY: -sprite.height / 2 };
  },

  getImageSprite: function (image, size) {
    if (typeof document === "undefined") return null;
    const key = image.src + "\0" + size;
    if (!this.imageSprites) this.imageSprites = {};
    if (!this.imageSprites[key]) {
      this.imageSprites[key] = this.createImageSprite(image.img, size);
    }
    return this.imageSprites[key];
  },

  // --- SNOW ---
  getSnowDotSprite: function (radius) {
    if (typeof document === "undefined") return null;
    const key = String(radius);
    if (!this.dotSprites) this.dotSprites = {};
    if (!this.dotSprites[key]) {
      this.dotSprites[key] = this.createDotSprite(radius, "#FFFFFF");
    }
    return this.dotSprites[key];
  },

  createSnowflake: function (w, h, radius, speedY, swayWidth, alpha) {
    // Quantize radius to 0.5px steps so flakes share a handful of cached dot sprites
    const scale = this.renderScale || this.getRenderScale();
    const quantizedRadius = Math.max(0.5, Math.round(radius * 2) / 2);
    const spriteRadius = Math.max(0.5, Math.round(quantizedRadius * scale * 2) / 2);
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      radius: quantizedRadius,
      sprite: this.getSnowDotSprite(spriteRadius),
      speedY: speedY,
      sway: Math.random() * OVERLAY_TAU,
      swaySpeed: Math.random() * 0.02 + 0.01,
      swayWidth: swayWidth,
      // Quantized to 1/10 steps (6 opacity levels) to minimize globalAlpha switches
      alpha: Math.round(alpha * 10) / 10
    };
  },

  sortByAlpha: function (particles) {
    particles.sort(function (a, b) {
      return a.alpha - b.alpha;
    });
  },

  initSnow: function (w, h) {
    const cfg = this.config.snow;
    const count = Math.max(0, Math.round((cfg.count != null ? cfg.count : 90) * this.intensityScale));
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push(this.createSnowflake(
        w, h,
        this.randomRange(cfg.sizeMin, cfg.sizeMax),
        this.randomRange(cfg.speedMin, cfg.speedMax),
        Math.random() * 0.9 + 0.3,
        Math.random() * 0.5 + 0.4
      ));
    }
    this.sortByAlpha(this.particles);

    // Optional emojis or symbols falling with the snow
    this.secondaryParticles = [];
    const snowEmojis = this.normalizeEmojis(cfg.emojis);
    if (snowEmojis.length > 0) {
      const emojiCount = Math.max(0, Math.round((cfg.emojiCount != null ? cfg.emojiCount : 25) * this.intensityScale));
      const emojiCfg = {
        emojis: snowEmojis,
        direction: "down",
        speedMin: cfg.speedMin,
        speedMax: cfg.speedMax,
        sizeMin: cfg.emojiSizeMin != null ? cfg.emojiSizeMin : 14,
        sizeMax: cfg.emojiSizeMax != null ? cfg.emojiSizeMax : 28,
        emojiColor: cfg.emojiColor || "#FFFFFF"
      };
      for (let j = 0; j < emojiCount; j++) {
        this.secondaryParticles.push(this.createEmojiParticle(w, h, emojiCfg, true));
      }
    }

    // Optional snowballs that build snowmen along the bottom of the screen
    this.snowmen = null;
    if (cfg.showSnowmen && this.config.snowmen) {
      this.initSnowmen();
    }
  },

  // --- SNOWMEN ---
  // Snowballs roll in from the screen edges and roam around on wandering paths,
  // each growing at its own rate up to a size cap. Two that meet are stacked
  // into a two-ball snowman; a third that rolls into it becomes the head, and
  // the finished snowman comes to life and wanders about, like the crawling
  // spider, before it melts. The update functions only change state, so the
  // logic can be tested without a DOM.
  initSnowmen: function () {
    const cfg = this.config.snowmen;
    this.snowmen = {
      balls: [],
      figures: [],
      drawList: [],
      building: false, // a two-ball snowman is waiting for its head
      // The first snowball arrives a little sooner than the rest
      spawnIn: this.randomRange(1000, Math.max(1000, cfg.spawnDelayMin * 0.5))
    };
  },

  // Hard cap on every snowball's radius, so snowmen never cover much of the screen
  getSnowballCap: function () {
    return Math.max(4, Number(this.config.snowmen.maxSize) || 30);
  },

  createSnowball: function (x, y, heading, r) {
    const cfg = this.config.snowmen;
    const cap = this.getSnowballCap();
    const start = Math.min(r, cap);
    return {
      x: x,
      y: y,
      r: start,
      heading: heading,
      turn: 0, // current turn rate; it drifts at random so the path curves
      wobble: 0.003, // how fast the turn rate drifts
      speed: this.randomRange(cfg.speedMin, cfg.speedMax),
      growth: this.randomRange(0.006, 0.015), // radius gained per px rolled
      maxR: this.randomRange(Math.max(start, cap * 0.6), cap),
      roam: this.randomRange(12000, 28000), // ms on screen before it rolls away
      cooldown: 0, // ms left in which pulls toward snowmen and other balls are ignored
      angle: Math.random() * OVERLAY_TAU
    };
  },

  // A new snowball just outside a random edge, aimed at a random spot inside
  spawnSnowball: function (w, h) {
    const r = Math.min(this.config.snowmen.startSize * this.randomRange(0.8, 1.2), this.getSnowballCap());
    const edge = Math.floor(Math.random() * 4);
    let x = -r;
    let y = Math.random() * h;
    if (edge === 0) {
      x = Math.random() * w;
      y = -r;
    } else if (edge === 1) {
      x = w + r;
    } else if (edge === 2) {
      x = Math.random() * w;
      y = h + r;
    }
    const tx = this.randomRange(w * 0.2, w * 0.8);
    const ty = this.randomRange(h * 0.2, h * 0.8);
    return this.createSnowball(x, y, Math.atan2(ty - y, tx - x), r);
  },

  snowballsTouch: function (ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const reach = ar + br;
    return dx * dx + dy * dy <= reach * reach;
  },

  // Turns a heading part of the way toward a target angle
  steerToward: function (heading, target, rate) {
    let d = target - heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return heading + d * Math.min(1, rate);
  },

  // Ball centers of a snowman, bottom to top, as y offsets from its feet
  // (negative is up). Each ball sinks a little into the one below it.
  snowmanTierOffsets: function (tiers) {
    const ys = [];
    for (let i = 0; i < tiers.length; i++) {
      const r = tiers[i].r;
      ys.push(i === 0 ? -r : ys[i - 1] - tiers[i - 1].r - r * 0.65);
    }
    return ys;
  },

  // A finished snowman with its hat is at most 4.8 base radii tall. A snowman
  // only forms where it fits on the screen.
  roomForSnowman: function (base, w, h) {
    const feet = base.y + base.r;
    return base.x >= base.r && base.x <= w - base.r && feet - base.r * 4.8 >= 0 && feet <= h;
  },

  // The bigger ball stays put as the base and the smaller one hops on top.
  // The middle ball is kept at 65-80% of the base, and the head at 65-85%
  // of the middle ball, so the snowman keeps classic proportions.
  buildSnowman: function (a, b) {
    const big = a.r >= b.r ? a : b;
    const small = big === a ? b : a;
    const baseR = big.r;
    const colors = this.config.snowmen.scarfColors;
    return {
      x: big.x,
      y: big.y + baseR, // feet
      tiers: [{ r: baseR }, { r: Math.min(Math.max(small.r, baseR * 0.65), baseR * 0.8) }],
      state: "stacking",
      hop: { tier: 1, fromX: small.x, fromY: small.y, fromR: small.r, t: 0 },
      timer: 0,
      time: 0,
      lift: 0,
      glow: 0,
      heading: Math.random() * OVERLAY_TAU,
      turn: 0,
      facing: small.x < big.x ? -1 : 1,
      color: colors && colors.length ? colors[Math.floor(Math.random() * colors.length)] : "#FF3B30"
    };
  },

  addSnowmanHead: function (fig, ball) {
    const midR = fig.tiers[1].r;
    fig.tiers.push({ r: Math.min(Math.max(ball.r, midR * 0.65), midR * 0.85) });
    fig.state = "stacking";
    fig.hop = { tier: 2, fromX: ball.x, fromY: ball.y, fromR: ball.r, t: 0 };
    // Look toward the side the head came from
    fig.facing = ball.x < fig.x ? -1 : 1;
  },

  // The center of the snowman ball a snowball touches, or null
  snowmanTouch: function (f, b) {
    const ys = this.snowmanTierOffsets(f.tiers);
    for (let i = 0; i < f.tiers.length; i++) {
      const cy = f.y + ys[i] - f.lift;
      if (this.snowballsTouch(b.x, b.y, b.r, f.x, cy, f.tiers[i].r)) return { x: f.x, y: cy };
    }
    return null;
  },

  // True while a two-ball snowman is being stacked or is waiting for its head
  isBuildingSnowman: function (figures) {
    for (let k = 0; k < figures.length; k++) {
      const f = figures[k];
      if (f.state === "waiting" || (f.state === "stacking" && f.tiers.length === 2)) return true;
    }
    return false;
  },

  nextSpawnDelay: function (building) {
    const cfg = this.config.snowmen;
    return building
      ? this.randomRange(cfg.headSpawnDelayMin, cfg.headSpawnDelayMax)
      : this.randomRange(cfg.spawnDelayMin, cfg.spawnDelayMax);
  },

  nearestWaitingSnowman: function (b, figures, range) {
    let best = null;
    let bestDist = range * range;
    for (let k = 0; k < figures.length; k++) {
      const f = figures[k];
      if (f.state !== "waiting") continue;
      const dx = f.x - b.x;
      const dy = f.y - f.tiers[0].r - b.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        best = f;
        bestDist = d;
      }
    }
    return best;
  },

  nearestRoamingBall: function (b, balls, range) {
    let best = null;
    let bestDist = range * range;
    for (let i = 0; i < balls.length; i++) {
      const o = balls[i];
      if (o === b || o.roam <= 0 || o.cooldown > 0) continue;
      const dx = o.x - b.x;
      const dy = o.y - b.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        best = o;
        bestDist = d;
      }
    }
    return best;
  },

  // Turns a finished snowman into a king: a long reign, a crown, a cape and a
  // scepter, and he grows a little bigger than the rest
  crownSnowman: function (f) {
    const cfg = this.config.snowmen;
    f.king = true;
    f.timer = this.randomRange(cfg.kingAliveMin, cfg.kingAliveMax);
    f.color = OVERLAY_KING_COLOR;
    f.crown = 0;
    f.reign = 0;
    f.kingRadii = f.tiers.map(function (t) {
      return t.r;
    });
  },

  startMelting: function (fig) {
    fig.state = "melting";
    fig.timer = OVERLAY_MELT_MS;
    fig.lift = 0;
  },

  updateSnowmen: function (step, w, h) {
    const s = this.snowmen;
    const cfg = this.config.snowmen;
    const ms = step * OVERLAY_FRAME_MS;

    // Snowballs come slowly until two of them make a snowman, faster while it
    // waits for its head, and slowly again once it is finished. On a change,
    // the current wait is shortened or stretched right away.
    const building = this.isBuildingSnowman(s.figures);
    if (building !== s.building) {
      const next = this.nextSpawnDelay(building);
      s.spawnIn = building ? Math.min(s.spawnIn, next) : Math.max(s.spawnIn, next);
      s.building = building;
    }
    s.spawnIn -= ms;
    if (s.spawnIn <= 0) {
      if (s.balls.length < cfg.maxSnowballs) s.balls.push(this.spawnSnowball(w, h));
      s.spawnIn = this.nextSpawnDelay(building);
    }

    // Roll, grow and wander; drop balls that have rolled away off the screen
    let kept = 0;
    for (let i = 0; i < s.balls.length; i++) {
      const b = s.balls[i];
      b.roam -= ms;
      if (b.roam > 0) {
        b.turn = Math.min(Math.max(b.turn + (Math.random() - 0.5) * b.wobble * step, -0.008), 0.008);
        // On a whole screen, random paths rarely cross, so nearby things pull
        // a roaming ball in: a two-ball snowman (to become its head) first,
        // otherwise another ball, while there is room for another snowman
        b.cooldown -= ms;
        if (b.cooldown <= 0) {
          let pulled = false;
          let tx = 0;
          let ty = 0;
          const waiting = this.nearestWaitingSnowman(b, s.figures, OVERLAY_HEAD_PULL_PX);
          if (waiting) {
            pulled = true;
            tx = waiting.x;
            ty = waiting.y - waiting.tiers[0].r;
          } else if (s.figures.length < cfg.maxSnowmen) {
            const mate = this.nearestRoamingBall(b, s.balls, OVERLAY_BALL_PULL_PX);
            if (mate) {
              pulled = true;
              tx = mate.x;
              ty = mate.y;
            }
          }
          if (pulled) {
            b.heading = this.steerToward(b.heading, Math.atan2(ty - b.y, tx - b.x), 0.03 * step);
            b.turn = 0;
          }
        }
        // Steer back in from the edges while roaming
        const m = Math.max(60, b.r * 3);
        if (b.x < m || b.x > w - m || b.y < m || b.y > h - m) {
          b.heading = this.steerToward(b.heading, Math.atan2(h / 2 - b.y, w / 2 - b.x), 0.04 * step);
        }
      } else {
        // Done roaming: straighten out and roll away
        b.turn *= Math.pow(0.95, step);
      }
      b.heading += b.turn * step;
      const dist = b.speed * step;
      b.x += Math.cos(b.heading) * dist;
      b.y += Math.sin(b.heading) * dist;
      b.r = Math.min(b.maxR, b.r + dist * b.growth);
      b.angle += (dist / b.r) * (Math.cos(b.heading) >= 0 ? 1 : -1);
      if (b.roam <= 0 && (b.x < -b.r || b.x > w + b.r || b.y < -b.r || b.y > h + b.r)) continue;
      s.balls[kept++] = b;
    }
    s.balls.length = kept;

    // Two balls meet: build a snowman where it fits, or bounce apart when
    // there are already enough snowmen
    for (let i = 0; i < s.balls.length; i++) {
      for (let j = i + 1; j < s.balls.length; j++) {
        const a = s.balls[i];
        const b = s.balls[j];
        if (!this.snowballsTouch(a.x, a.y, a.r, b.x, b.y, b.r)) continue;
        const base = a.r >= b.r ? a : b;
        if (s.figures.length < cfg.maxSnowmen && this.roomForSnowman(base, w, h)) {
          s.figures.push(this.buildSnowman(a, b));
          s.balls.splice(j, 1);
          s.balls.splice(i, 1);
          i--;
          break;
        }
        a.heading = Math.atan2(a.y - b.y, a.x - b.x);
        b.heading = a.heading + Math.PI;
        a.turn = 0;
        b.turn = 0;
        a.cooldown = OVERLAY_BOUNCE_COOLDOWN_MS;
        b.cooldown = OVERLAY_BOUNCE_COOLDOWN_MS;
      }
    }

    // A ball meets a snowman: a two-ball snowman takes it as its head; any
    // other snowman bounces it away. Melting snowmen let balls roll past.
    for (let i = 0; i < s.balls.length; i++) {
      const b = s.balls[i];
      for (let k = 0; k < s.figures.length; k++) {
        const f = s.figures[k];
        if (f.state === "melting") continue;
        const hit = this.snowmanTouch(f, b);
        if (!hit) continue;
        if (f.state === "waiting") {
          this.addSnowmanHead(f, b);
          s.balls.splice(i, 1);
          i--;
        } else {
          b.heading = Math.atan2(b.y - hit.y, b.x - hit.x);
          b.turn = 0;
          b.cooldown = OVERLAY_BOUNCE_COOLDOWN_MS;
        }
        break;
      }
    }

    kept = 0;
    for (let k = 0; k < s.figures.length; k++) {
      const f = s.figures[k];
      if (this.updateSnowman(f, step, ms, w, h)) s.figures[kept++] = f;
    }
    s.figures.length = kept;

    // Living snowmen turn away from each other instead of walking through
    for (let k = 0; k < s.figures.length; k++) {
      const f = s.figures[k];
      if (f.state !== "alive") continue;
      for (let n = 0; n < s.figures.length; n++) {
        const o = s.figures[n];
        if (o === f) continue;
        const near = (f.tiers[0].r + o.tiers[0].r) * 1.6;
        if (Math.abs(f.x - o.x) < near && Math.abs(f.y - o.y) < near * 0.6) {
          f.heading = this.steerToward(f.heading, Math.atan2(f.y - o.y, f.x - o.x), 0.1 * step);
        }
      }
    }
  },

  // Returns false once the snowman has melted away
  updateSnowman: function (f, step, ms, w, h) {
    const cfg = this.config.snowmen;
    f.time += step;

    // A two-ball snowman glows faintly, as if calling for its head; the glow
    // fades in while it waits and out once the head is on its way
    const glowStep = step / OVERLAY_GLOW_FADE_FRAMES;
    f.glow = f.state === "waiting" ? Math.min(1, f.glow + glowStep) : Math.max(0, f.glow - glowStep);

    if (f.state === "stacking") {
      f.hop.t += step / OVERLAY_STACK_FRAMES;
      if (f.hop.t >= 1) {
        f.hop = null;
        if (f.tiers.length < 3) {
          f.state = "waiting";
          f.timer = cfg.waitTime;
        } else {
          // Complete: it comes to life, and very rarely it is crowned king
          f.state = "alive";
          if (Math.random() < cfg.kingChance) {
            this.crownSnowman(f);
          } else {
            f.timer = this.randomRange(cfg.aliveMin, cfg.aliveMax);
          }
          f.appear = 0;
          f.hopPhase = 0;
          f.restPhase = 0;
          f.mood = "wave";
          f.moodIn = this.randomRange(1200, 2500);
          f.blink = 0;
          f.blinkIn = this.randomRange(1000, 3000);
        }
      }
    } else if (f.state === "waiting") {
      f.timer -= ms;
      if (f.timer <= 0) this.startMelting(f);
    } else if (f.state === "alive") {
      f.timer -= ms;
      f.appear = Math.min(1, f.appear + step / OVERLAY_APPEAR_FRAMES);

      f.blinkIn -= ms;
      if (f.blinkIn <= 0) {
        f.blink = 150;
        f.blinkIn = this.randomRange(2000, 5000);
      }
      if (f.blink > 0) f.blink -= ms;

      // A new king's crown drops on and he grows to full size
      if (f.king) {
        f.reign += step;
        f.crown = Math.min(1, f.crown + step / OVERLAY_CORONATION_FRAMES);
        const grow = 1 + (OVERLAY_KING_SCALE - 1) * (1 - Math.pow(1 - f.crown, 3));
        for (let i = 0; i < f.tiers.length; i++) f.tiers[i].r = f.kingRadii[i] * grow;
      }

      // Switch between waving on the spot and hopping about; a king waves
      // more and hops less
      f.moodIn -= ms;
      if (f.moodIn <= 0) {
        f.mood = f.mood === "hop" ? "wave" : "hop";
        if (f.king) {
          f.moodIn = f.mood === "hop" ? this.randomRange(2000, 4000) : this.randomRange(3000, 6000);
        } else {
          f.moodIn = f.mood === "hop" ? this.randomRange(3000, 6000) : this.randomRange(1500, 3000);
        }
        // Finish the current hop before standing still
        if (f.mood === "wave") f.restPhase = Math.ceil(f.hopPhase / Math.PI) * Math.PI;
      }
      if (f.mood === "hop") {
        f.hopPhase += 0.11 * step;
      } else if (f.hopPhase < f.restPhase) {
        f.hopPhase = Math.min(f.restPhase, f.hopPhase + 0.11 * step);
      }
      const baseR = f.tiers[0].r;
      f.lift = Math.abs(Math.sin(f.hopPhase)) * Math.min(14, baseR * 0.4);

      // Wander while in the air: the heading drifts at random and is steered
      // back from the edges, keeping the whole snowman on screen
      if (f.lift > 1) {
        f.turn = Math.min(Math.max(f.turn + (Math.random() - 0.5) * 0.01 * step, -0.02), 0.02);
        f.heading += f.turn * step;
        const m = 20;
        if (f.x < baseR + m || f.x > w - baseR - m || f.y - baseR * 4.8 < m || f.y > h - m) {
          f.heading = this.steerToward(f.heading, Math.atan2(h * 0.6 - f.y, w / 2 - f.x), 0.06 * step);
        }
        const pace = f.king ? 0.5 : 0.7;
        f.x += Math.cos(f.heading) * pace * step;
        f.y += Math.sin(f.heading) * pace * step;
        const c = Math.cos(f.heading);
        if (Math.abs(c) > 0.2) f.facing = c > 0 ? 1 : -1;
      }

      if (f.timer <= 0) this.startMelting(f);
    } else if (f.state === "melting") {
      f.timer -= ms;
      if (f.timer <= 0) return false;
    }
    return true;
  },

  // A shaded snowball and a separate layer of speckles; the speckles rotate
  // with a rolling ball while the light stays fixed
  getSnowballSprites: function () {
    if (this.snowballSprites) return this.snowballSprites;
    const R = OVERLAY_SNOWBALL_R;
    const size = R * 2 + 4;
    const half = size / 2;

    const ball = document.createElement("canvas");
    ball.width = size;
    ball.height = size;
    const bctx = ball.getContext("2d");
    const g = bctx.createRadialGradient(half - R * 0.35, half - R * 0.4, R * 0.1, half, half, R);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.55, "#EEF3FA");
    g.addColorStop(1, "#B9C7DA");
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(half, half, R, 0, OVERLAY_TAU);
    bctx.fill();

    const speckles = document.createElement("canvas");
    speckles.width = size;
    speckles.height = size;
    const sctx = speckles.getContext("2d");
    sctx.fillStyle = "rgba(150, 170, 205, 0.22)";
    const spots = [[0.35, -0.2, 0.07], [-0.4, 0.3, 0.055], [0.1, 0.5, 0.05], [-0.15, -0.45, 0.04], [0.5, 0.3, 0.05], [-0.55, -0.1, 0.04], [0.05, 0.05, 0.035]];
    for (let i = 0; i < spots.length; i++) {
      sctx.beginPath();
      sctx.arc(half + spots[i][0] * R, half + spots[i][1] * R, spots[i][2] * R, 0, OVERLAY_TAU);
      sctx.fill();
    }

    // Soft icy halo for the two-ball snowman's "calling" glow
    const glow = document.createElement("canvas");
    glow.width = size;
    glow.height = size;
    const gctx = glow.getContext("2d");
    const gg = gctx.createRadialGradient(half, half, 0, half, half, half);
    gg.addColorStop(0, "rgba(205, 232, 255, 1)");
    gg.addColorStop(0.45, "rgba(170, 215, 255, 0.45)");
    gg.addColorStop(1, "rgba(170, 215, 255, 0)");
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, size, size);

    this.snowballSprites = { ball: ball, speckles: speckles, glow: glow, half: half };
    return this.snowballSprites;
  },

  // Lower on the screen is nearer, so things are drawn from the top down
  compareSnowDepth: function (a, b) {
    return (a.tiers ? a.y : a.y + a.r) - (b.tiers ? b.y : b.y + b.r);
  },

  renderSnowmen: function (ctx) {
    const s = this.snowmen;
    if (!s || typeof document === "undefined") return;
    const sp = this.getSnowballSprites();
    const scale = this.renderScale || 1;

    const items = s.drawList;
    items.length = 0;
    for (let i = 0; i < s.balls.length; i++) items.push(s.balls[i]);
    for (let i = 0; i < s.figures.length; i++) items.push(s.figures[i]);
    items.sort(this.compareSnowDepth);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.tiers) {
        this.drawSnowman(ctx, item, scale, sp);
        continue;
      }
      const k = (item.r / OVERLAY_SNOWBALL_R) * scale;
      const x = item.x * scale;
      const y = item.y * scale;
      ctx.globalAlpha = 1;
      ctx.setTransform(k, 0, 0, k, x, y);
      ctx.drawImage(sp.ball, -sp.half, -sp.half);
      const cos = Math.cos(item.angle) * k;
      const sin = Math.sin(item.angle) * k;
      ctx.setTransform(cos, sin, -sin, cos, x, y);
      ctx.drawImage(sp.speckles, -sp.half, -sp.half);
    }
    items.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  },

  // Draws in coordinates relative to the snowman's feet
  drawSnowman: function (ctx, f, scale, sp) {
    let sx = 1;
    let sy = 1;
    let alpha = 1;
    if (f.state === "melting") {
      // Slump and spread out while fading away
      const m = 1 - Math.max(0, f.timer) / OVERLAY_MELT_MS;
      sx = 1 + 0.3 * m;
      sy = 1 - 0.8 * m;
      alpha = 1 - m * m;
    }
    ctx.setTransform(scale * sx, 0, 0, scale * sy, f.x * scale, f.y * scale);
    ctx.globalAlpha = alpha;

    const ys = this.snowmanTierOffsets(f.tiers);
    const pos = [];
    for (let i = 0; i < f.tiers.length; i++) {
      let x = 0;
      let y = ys[i] - f.lift;
      let r = f.tiers[i].r;
      if (f.hop && f.hop.tier === i) {
        // Hop along an arc from where the ball was rolling
        const t = Math.min(1, f.hop.t);
        const fromX = f.hop.fromX - f.x;
        const fromY = f.hop.fromY - f.y;
        x = fromX * (1 - t);
        r = f.hop.fromR + (r - f.hop.fromR) * t;
        y = fromY + (ys[i] - fromY) * t - Math.sin(Math.PI * t) * (r * 1.5 + 30);
      }
      pos.push({ x: x, y: y, r: r });
    }

    if (f.glow > 0) this.drawSnowmanGlow(ctx, f, ys, sp, alpha);

    const details = pos.length === 3 && !f.hop;
    const detailAlpha = alpha * (f.appear == null ? 1 : f.appear);
    // A king's cape hangs behind him
    if (details && f.king) {
      ctx.globalAlpha = detailAlpha;
      this.drawKingCape(ctx, f, pos[0], pos[1]);
      ctx.globalAlpha = alpha;
    }
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i];
      const q = p.r / OVERLAY_SNOWBALL_R;
      const size = sp.half * 2 * q;
      ctx.drawImage(sp.ball, p.x - sp.half * q, p.y - sp.half * q, size, size);
      ctx.drawImage(sp.speckles, p.x - sp.half * q, p.y - sp.half * q, size, size);
      // Arms go on right after the middle ball, so they stick out from it
      if (i === 1 && details) {
        ctx.globalAlpha = detailAlpha;
        this.drawSnowmanArms(ctx, f, p);
        ctx.globalAlpha = alpha;
      }
    }

    if (details) {
      ctx.globalAlpha = detailAlpha;
      this.drawSnowmanDetails(ctx, f, pos[1], pos[2]);
    }
    ctx.globalAlpha = 1;
  },

  // A slowly pulsing halo behind the bottom two balls, and a faint ring that
  // ripples out from it every couple of seconds
  drawSnowmanGlow: function (ctx, f, ys, sp, alpha) {
    const cy = (ys[0] + ys[1]) / 2 - f.lift;
    const radius = ys[0] - ys[1] + f.tiers[0].r * 1.6;
    const pulse = 0.5 + 0.5 * Math.sin(f.time * 0.07);
    ctx.globalAlpha = alpha * f.glow * (0.22 + 0.18 * pulse);
    ctx.drawImage(sp.glow, -radius, cy - radius, radius * 2, radius * 2);

    const q = (f.time % OVERLAY_GLOW_RING_FRAMES) / OVERLAY_GLOW_RING_FRAMES;
    ctx.globalAlpha = alpha * f.glow * 0.35 * (1 - q) * (1 - q);
    ctx.strokeStyle = "rgb(205, 232, 255)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, cy, radius * (0.55 + 0.9 * q), 0, OVERLAY_TAU);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  },

  drawSnowmanArms: function (ctx, f, mid) {
    const len = mid.r * 1.15;
    const waveArm = f.facing;
    ctx.strokeStyle = "#A0703C";
    ctx.lineWidth = Math.max(2, mid.r * 0.08);
    ctx.lineCap = "round";
    for (let side = -1; side <= 1; side += 2) {
      // Angle above horizontal: the arm on the facing side waves, the other
      // rests; when hopping, both flap with each hop
      let a = 0.35;
      if (f.state === "alive") {
        if (f.mood === "hop") {
          a = 0.35 + (f.lift / Math.max(1, Math.min(14, f.tiers[0].r * 0.4))) * 0.7;
        } else if (side === waveArm) {
          a = 1.1 + Math.sin(f.time * 0.25) * 0.4;
        }
      } else if (f.state === "melting") {
        a = -0.6; // drooping
      }
      const rx = mid.x + side * mid.r * 0.8;
      const ry = mid.y - mid.r * 0.15;
      const ex = rx + side * Math.cos(a) * len;
      const ey = ry - Math.sin(a) * len;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(ex, ey);
      // Two twig fingers at the end
      const fl = len * 0.25;
      for (let t = -1; t <= 1; t += 2) {
        const fa = a + t * 0.6;
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + side * Math.cos(fa) * fl, ey - Math.sin(fa) * fl);
      }
      ctx.stroke();
      // A king holds a gold scepter in the hand he isn't waving
      if (f.king && side !== waveArm) {
        this.drawKingScepter(ctx, ex, ey, len, mid.r);
        ctx.strokeStyle = "#A0703C";
        ctx.lineWidth = Math.max(2, mid.r * 0.08);
      }
    }
  },

  drawKingScepter: function (ctx, x, y, len, r) {
    ctx.strokeStyle = "#FFD23F";
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(x, y + len * 0.25);
    ctx.lineTo(x, y - len * 0.85);
    ctx.stroke();
    const orb = Math.max(2.5, r * 0.15);
    ctx.fillStyle = "#FFD23F";
    ctx.beginPath();
    ctx.arc(x, y - len * 0.85 - orb, orb, 0, OVERLAY_TAU);
    ctx.fill();
    ctx.fillStyle = "#FFF4C2";
    ctx.beginPath();
    ctx.arc(x - orb * 0.3, y - len * 0.85 - orb * 1.3, orb * 0.35, 0, OVERLAY_TAU);
    ctx.fill();
  },

  // Crimson, flaring out behind the body, with a gold hem that sways while
  // he is alive
  drawKingCape: function (ctx, f, base, mid) {
    const neckY = mid.y - mid.r * 0.8;
    const hemY = base.y + base.r * 0.8;
    const sway = f.state === "alive" ? Math.sin(f.time * 0.05) * base.r * 0.1 : 0;
    const top = mid.r * 0.55;
    const hem = base.r * 1.3;
    const midY = (neckY + hemY) / 2;
    ctx.fillStyle = OVERLAY_KING_COLOR;
    ctx.beginPath();
    ctx.moveTo(-top, neckY);
    ctx.lineTo(top, neckY);
    ctx.quadraticCurveTo(hem * 0.9 + sway * 0.5, midY, hem + sway, hemY);
    ctx.quadraticCurveTo(sway, hemY + base.r * 0.2, -hem + sway, hemY);
    ctx.quadraticCurveTo(-hem * 0.9 + sway * 0.5, midY, -top, neckY);
    ctx.fill();
    ctx.strokeStyle = "#FFD23F";
    ctx.lineWidth = Math.max(2, base.r * 0.08);
    ctx.beginPath();
    ctx.moveTo(hem + sway, hemY);
    ctx.quadraticCurveTo(sway, hemY + base.r * 0.2, -hem + sway, hemY);
    ctx.stroke();
  },

  easeOutBounce: function (t) {
    const n = 7.5625;
    const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },

  // A gold crown that drops onto his head and bounces into place at the
  // coronation, with red and blue jewels
  drawKingCrown: function (ctx, f, head) {
    const hr = head.r;
    const drop = (1 - this.easeOutBounce(f.crown)) * hr * 4;
    const bandY = head.y - hr * 0.72 - drop;
    const w = hr * 0.68;
    const bandH = hr * 0.24;
    const tipH = hr * 0.5;
    const x = head.x;
    ctx.fillStyle = "#FFD23F";
    ctx.strokeStyle = "#E0A100";
    ctx.lineWidth = Math.max(1, hr * 0.05);
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - w, bandY + bandH);
    ctx.lineTo(x - w, bandY - tipH);
    ctx.lineTo(x - w * 0.5, bandY - tipH * 0.35);
    ctx.lineTo(x, bandY - tipH * 1.15);
    ctx.lineTo(x + w * 0.5, bandY - tipH * 0.35);
    ctx.lineTo(x + w, bandY - tipH);
    ctx.lineTo(x + w, bandY + bandH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFF4C2";
    const tips = [[-w, -tipH], [0, -tipH * 1.15], [w, -tipH]];
    for (let i = 0; i < tips.length; i++) {
      ctx.beginPath();
      ctx.arc(x + tips[i][0], bandY + tips[i][1], Math.max(1.5, hr * 0.08), 0, OVERLAY_TAU);
      ctx.fill();
    }
    const jewelR = Math.max(1.5, hr * 0.08);
    ctx.fillStyle = "#E63946";
    ctx.beginPath();
    ctx.arc(x, bandY + bandH * 0.5, jewelR, 0, OVERLAY_TAU);
    ctx.fill();
    ctx.fillStyle = "#3A86FF";
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.arc(x + side * w * 0.55, bandY + bandH * 0.5, jewelR * 0.8, 0, OVERLAY_TAU);
      ctx.fill();
    }
  },

  // Gold sparkles circling his crown, twinkling in turn; a burst of bigger
  // ones right after the crown lands
  drawKingSparkles: function (ctx, f, head) {
    const hr = head.r;
    const baseAlpha = ctx.globalAlpha;
    const sinceLanded = f.reign - OVERLAY_CORONATION_FRAMES;
    const burst = f.crown >= 1 ? Math.max(0, 1 - sinceLanded / 90) : 0;
    ctx.fillStyle = "#FFF4C2";
    for (let k = 0; k < 5; k++) {
      const twinkle = Math.max(0, Math.sin(f.time * 0.09 + k * 1.9));
      const a = Math.min(1, twinkle * twinkle * 0.85 + burst * 0.7);
      if (a <= 0.02) continue;
      const angle = f.time * 0.012 + (k * OVERLAY_TAU) / 5;
      const rad = hr * (1.5 + burst * 1.2);
      const sx = head.x + Math.cos(angle) * rad;
      const sy = head.y - hr * 0.9 + Math.sin(angle) * rad * 0.6;
      const size = hr * (0.16 + burst * 0.14) * (0.6 + 0.4 * a);
      ctx.globalAlpha = baseAlpha * a;
      ctx.beginPath();
      ctx.moveTo(sx, sy - size);
      ctx.lineTo(sx + size * 0.22, sy - size * 0.22);
      ctx.lineTo(sx + size, sy);
      ctx.lineTo(sx + size * 0.22, sy + size * 0.22);
      ctx.lineTo(sx, sy + size);
      ctx.lineTo(sx - size * 0.22, sy + size * 0.22);
      ctx.lineTo(sx - size, sy);
      ctx.lineTo(sx - size * 0.22, sy - size * 0.22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = baseAlpha;
  },

  // Buttons, scarf, face and hat. Nothing is black, since black is invisible
  // on a mirror; the coal is dark grey on the white snow.
  drawSnowmanDetails: function (ctx, f, mid, head) {
    const face = f.facing;
    const hr = head.r;
    const coal = "#2E2E33";

    // Buttons
    ctx.fillStyle = coal;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(mid.x + face * mid.r * 0.12, mid.y + i * mid.r * 0.38, Math.max(1.5, mid.r * 0.08), 0, OVERLAY_TAU);
      ctx.fill();
    }

    // Scarf around the neck, with a tail that flutters while it is alive
    ctx.fillStyle = f.color;
    const neckY = head.y + hr * 0.85;
    ctx.beginPath();
    ctx.ellipse(head.x, neckY, hr * 1.02, hr * 0.22, 0, 0, OVERLAY_TAU);
    ctx.fill();
    const tailX = head.x - face * hr * 0.55;
    const flutter = f.state === "alive" ? Math.sin(f.time * 0.2) * hr * 0.12 : 0;
    ctx.beginPath();
    ctx.moveTo(tailX - hr * 0.14, neckY);
    ctx.lineTo(tailX + hr * 0.14, neckY);
    ctx.lineTo(tailX + hr * 0.12 - face * flutter, neckY + hr * 0.9);
    ctx.lineTo(tailX - hr * 0.16 - face * flutter, neckY + hr * 0.85);
    ctx.closePath();
    ctx.fill();

    // Eyes (closed while blinking)
    const ex = head.x + face * hr * 0.12;
    const ey = head.y - hr * 0.2;
    ctx.fillStyle = coal;
    ctx.strokeStyle = coal;
    for (let side = -1; side <= 1; side += 2) {
      const x = ex + side * hr * 0.32;
      if (f.blink > 0) {
        ctx.lineWidth = Math.max(1.5, hr * 0.06);
        ctx.beginPath();
        ctx.moveTo(x - hr * 0.1, ey);
        ctx.lineTo(x + hr * 0.1, ey);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, ey, Math.max(1.5, hr * 0.1), 0, OVERLAY_TAU);
        ctx.fill();
      }
    }

    // Smile of coal dots
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.25 + i * 0.125);
      ctx.beginPath();
      ctx.arc(ex + Math.cos(a) * hr * 0.45, head.y + hr * 0.02 + Math.sin(a) * hr * 0.45, Math.max(1, hr * 0.055), 0, OVERLAY_TAU);
      ctx.fill();
    }

    // Carrot nose, pointing the way it faces
    ctx.fillStyle = "#FF8A1F";
    ctx.beginPath();
    ctx.moveTo(ex, head.y - hr * 0.06);
    ctx.lineTo(ex + face * hr * 0.85, head.y + hr * 0.06);
    ctx.lineTo(ex, head.y + hr * 0.14);
    ctx.closePath();
    ctx.fill();

    if (f.king) {
      this.drawKingCrown(ctx, f, head);
      if (f.state === "alive") this.drawKingSparkles(ctx, f, head);
      return;
    }

    // Knit hat in the scarf color, with a folded brim and a white pompom
    const hatY = head.y - hr * 0.55;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(head.x, hatY, hr * 0.82, hr * 0.72, 0, Math.PI, OVERLAY_TAU);
    ctx.fill();
    ctx.fillRect(head.x - hr * 0.9, hatY - hr * 0.05, hr * 1.8, hr * 0.25);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(head.x, hatY - hr * 0.78, hr * 0.2, 0, OVERLAY_TAU);
    ctx.fill();
  },

  // --- FIREWORKS ---
  initFireworks: function () {
    this.rockets = [];
    this.sparks = [];
    this.sparkPool = [];
    this.nextLaunchIn = 0; // launch immediately
    this.pendingLaunches = [];
    this.sparkDot = this.sparkDot || this.createDotSprite(1.0, "#FFFFFF");
    this.trailDot = this.trailDot || this.createDotSprite(1.8, "rgb(255, 220, 150)");
  },

  launchRocket: function () {
    const cfg = this.config.fireworks;
    const w = this.viewportWidth || this.canvas.width;
    const h = this.viewportHeight || this.canvas.height;
    this.rockets.push({
      x: Math.random() * (w * 0.7) + w * 0.15,
      y: h,
      targetY: Math.random() * (h * 0.45) + h * 0.15,
      vx: (Math.random() - 0.5) * 1.8,
      vy: -(Math.random() * 3 + 12),
      trailX: [],
      trailY: [],
      color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)]
    });
  },

  // Rocket launches are scheduled on the render clock instead of timers, so
  // they pause with the animation and never pile up
  scheduleLaunches: function (elapsedMs) {
    this.nextLaunchIn -= elapsedMs;
    while (this.nextLaunchIn <= 0) {
      this.launchRocket();
      // Occasionally launch a 2nd rocket shortly after
      if (Math.random() < 0.35) {
        this.pendingLaunches.push(180);
      }
      this.nextLaunchIn += this.config.fireworks.launchInterval;
    }
    for (let i = this.pendingLaunches.length - 1; i >= 0; i--) {
      this.pendingLaunches[i] -= elapsedMs;
      if (this.pendingLaunches[i] <= 0) {
        this.launchRocket();
        this.pendingLaunches.splice(i, 1);
      }
    }
  },

  explodeRocket: function (r) {
    const sparkCount = this.config.fireworks.sparkCount || 65;
    for (let s = 0; s < sparkCount; s++) {
      const angle = (OVERLAY_TAU * s) / sparkCount + (Math.random() - 0.5) * 0.35;
      const speed = Math.random() * 4.6 + 1.8;
      const sp = this.sparkPool.pop() || {};
      sp.x = r.x;
      sp.y = r.y;
      sp.vx = Math.cos(angle) * speed;
      sp.vy = Math.sin(angle) * speed;
      sp.color = r.color;
      sp.alpha = 1.0;
      sp.decay = Math.random() * 0.016 + 0.012;
      this.sparks.push(sp);
    }
  },

  // --- CONFETTI ---
  initConfetti: function (w, h) {
    const cfg = this.config.confetti;
    const count = Math.round(cfg.count * this.intensityScale);
    this.particles = [];
    for (let i = 0; i < count; i++) {
      const p = { color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)] };
      this.resetConfettiPiece(p, w, h, true);
      this.particles.push(p);
    }
    // Group by color so fillStyle only changes once per color each frame.
    // Pieces keep their color when they respawn to preserve the grouping.
    this.particles.sort(function (a, b) {
      return a.color < b.color ? -1 : a.color > b.color ? 1 : 0;
    });
  },

  resetConfettiPiece: function (p, w, h, initial) {
    const cfg = this.config.confetti;
    p.x = Math.random() * w;
    p.y = initial ? Math.random() * h : -20;
    p.size = Math.random() * 8 + 7;
    p.aspectRatio = Math.random() * 0.4 + 0.35;
    p.vx = (Math.random() - 0.5) * 1.8;
    p.vy = this.randomRange(cfg.speedMin, cfg.speedMax);
    p.rotX = Math.random() * OVERLAY_TAU;
    p.rotY = Math.random() * OVERLAY_TAU;
    p.rotZ = Math.random() * OVERLAY_TAU;
    p.vRotX = (Math.random() - 0.5) * 0.1;
    p.vRotY = (Math.random() - 0.5) * 0.12;
    p.vRotZ = (Math.random() - 0.5) * 0.08;
    p.sway = Math.random() * OVERLAY_TAU;
    p.swaySpeed = Math.random() * 0.03 + 0.015;
  },

  // --- EMOJIS (Hearts, Clovers, Turkeys, Santas) ---
  initEmojis: function (w, h, cfg) {
    const count = Math.round(cfg.count * this.intensityScale);
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push(this.createEmojiParticle(w, h, cfg, true));
    }
  },

  initSantas: function (w, h) {
    const cfg = this.config.santas;
    this.initEmojis(w, h, cfg);
    // Combine with background snow flurries if enabled
    if (cfg.combineSnowWithSantas) {
      const snowCount = Math.round(45 * this.intensityScale);
      this.secondaryParticles = [];
      for (let j = 0; j < snowCount; j++) {
        this.secondaryParticles.push(this.createSnowflake(
          w, h,
          Math.random() * 2.5 + 1.2,
          Math.random() * 1.5 + 0.7,
          0.5,
          Math.random() * 0.45 + 0.3
        ));
      }
      this.sortByAlpha(this.secondaryParticles);
    }
    if (cfg.showSnowmen && this.config.snowmen) {
      this.initSnowmen();
    }
  },

  // Also creates image particles, when cfg.loadedImages is set (see loadImages)
  createEmojiParticle: function (w, h, cfg, initial) {
    const normalized = this.normalizeEmojis(cfg.emojis);
    const emojis = normalized.length ? normalized : ["✨"];
    const direction = cfg.direction || "down";
    const speedMin = cfg.speedMin || 1.2;
    const speedMax = cfg.speedMax || 2.5;
    const sizeMin = cfg.sizeMin || 24;
    const sizeMax = cfg.sizeMax || 42;
    const color = cfg.emojiColor || cfg.color || "#FFFFFF";

    // Quantize font sizes into coarse whole-pixel buckets so sprites are reused
    // across particles (fewer offscreen canvases in GPU memory, crisp 1:1 blits)
    const span = Math.max(0, sizeMax - sizeMin);
    const sizeStep = span >= 12 ? 4 : span >= 6 ? 2 : 1;
    const rawSize = this.randomRange(sizeMin, sizeMax);
    const size = Math.max(1, Math.min(sizeMax, Math.round(sizeMin + Math.round((rawSize - sizeMin) / sizeStep) * sizeStep)));
    const speed = this.randomRange(speedMin, speedMax);
    const images = cfg.loadedImages;
    const image = images ? images[Math.floor(Math.random() * images.length)] : null;
    const emoji = image ? null : emojis[Math.floor(Math.random() * emojis.length)];

    let y, vy;
    if (direction === "up") {
      y = initial ? Math.random() * h : h + size + 10;
      vy = -speed;
    } else {
      y = initial ? Math.random() * h : -size - 10;
      vy = speed;
    }

    const scale = this.renderScale || this.getRenderScale();
    const spriteSize = Math.max(1, Math.round(size * scale));

    return {
      x: Math.random() * w,
      y: y,
      vy: vy,
      size: size,
      emoji: emoji,
      image: image ? image.src : null,
      color: color,
      sprite: image ? this.getImageSprite(image, spriteSize) : this.getEmojiSprite(emoji, spriteSize, color),
      direction: direction,
      sway: Math.random() * OVERLAY_TAU,
      swaySpeed: Math.random() * 0.025 + 0.012,
      swayAmount: Math.random() * 1.0 + 0.6,
      rotation: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      alpha: Math.random() * 0.25 + 0.75
    };
  },

  // --- CHRISTMAS LIGHTS (December snow, Santas) ---
  showsLights: function (effect) {
    const cfg = this.config[effect];
    return !!(cfg && cfg.showLights && this.config.lights);
  },

  // Strands of wire run corner to corner along each enabled edge, sagging
  // inward between anchor points. A bulb hangs from the low point of each swag,
  // pointing into the screen. Pure geometry, so it can be tested without a DOM.
  layoutLights: function (w, h, cfg) {
    const spacing = Math.max(cfg.spacing || 64, 16);
    const sag = Math.min(spacing * 0.22, 16);
    const m = 3; // wire inset from the screen edge
    const edges = Array.isArray(cfg.edges) ? cfg.edges : [];
    const has = function (e) {
      return edges.indexOf(e) !== -1;
    };
    const colors = cfg.colors && cfg.colors.length ? cfg.colors : ["#FFCC00"];
    const tl = [m, m];
    const tr = [w - m, m];
    const br = [w - m, h - m];
    const bl = [m, h - m];
    // (nx, ny) points into the screen; angle rotates a bulb pointing down (+y)
    // to point that way. Side strands drop their corner bulbs when the
    // top/bottom strand is also lit, so bulbs never collide in the corners.
    const runs = [
      { edge: "top", from: tl, to: tr, nx: 0, ny: 1, angle: 0, skipFirst: false, skipLast: false },
      { edge: "right", from: tr, to: br, nx: -1, ny: 0, angle: Math.PI / 2, skipFirst: has("top"), skipLast: has("bottom") },
      { edge: "bottom", from: br, to: bl, nx: 0, ny: -1, angle: Math.PI, skipFirst: false, skipLast: false },
      { edge: "left", from: bl, to: tl, nx: 1, ny: 0, angle: -Math.PI / 2, skipFirst: has("bottom"), skipLast: has("top") }
    ];

    const swags = [];
    const bulbs = [];
    let colorIdx = 0;
    for (let r = 0; r < runs.length; r++) {
      const run = runs[r];
      if (!has(run.edge)) continue;
      const dx = run.to[0] - run.from[0];
      const dy = run.to[1] - run.from[1];
      const n = Math.max(1, Math.round(Math.hypot(dx, dy) / spacing));
      for (let i = 0; i < n; i++) {
        const x0 = run.from[0] + (dx * i) / n;
        const y0 = run.from[1] + (dy * i) / n;
        const x1 = run.from[0] + (dx * (i + 1)) / n;
        const y1 = run.from[1] + (dy * (i + 1)) / n;
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        // A quadratic curve's midpoint lies halfway to its control point
        swags.push({ x0: x0, y0: y0, cx: mx + run.nx * sag * 2, cy: my + run.ny * sag * 2, x1: x1, y1: y1 });
        if ((i === 0 && run.skipFirst) || (i === n - 1 && run.skipLast)) continue;
        const angle = run.angle + this.randomRange(-0.18, 0.18);
        bulbs.push({
          x: mx + run.nx * sag,
          y: my + run.ny * sag,
          cos: Math.cos(angle),
          sin: Math.sin(angle),
          color: colors[colorIdx++ % colors.length],
          phase: Math.random() * OVERLAY_TAU,
          speed: this.randomRange(0.01, 0.035)
        });
      }
    }
    return { swags: swags, bulbs: bulbs };
  },

  // Bulb shape in local coordinates: the socket starts at the origin and the
  // bulb points down (+y)
  bulbBodyPath: function (ctx, s) {
    const y0 = s * 0.35;
    const len = s * 1.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.26, y0);
    ctx.bezierCurveTo(-s * 0.62, y0 + len * 0.35, -s * 0.42, y0 + len * 0.85, 0, y0 + len);
    ctx.bezierCurveTo(s * 0.42, y0 + len * 0.85, s * 0.62, y0 + len * 0.35, s * 0.26, y0);
    ctx.closePath();
  },

  // Pre-renders one bulb (lit with glow, or unlit) so each frame is a bitmap blit
  createBulbSprite: function (color, s, lit) {
    const glowR = Math.ceil(s * 2.3);
    const glowY = s * 0.35 + s * 1.5 * 0.45; // center of the bulb body
    const size = glowR * 2 + 2;
    const ox = glowR + 1;
    const oy = Math.round(glowR + 1 - glowY);
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const sctx = sprite.getContext("2d");
    sctx.translate(ox, oy);

    if (lit) {
      // Glow: fill with the bulb color, then mask it with a radial falloff
      // (works with any CSS color string, not just hex)
      sctx.fillStyle = color;
      sctx.fillRect(-ox, -oy, size, size);
      const fade = sctx.createRadialGradient(0, glowY, 0, 0, glowY, glowR);
      fade.addColorStop(0, "rgba(0, 0, 0, 0.6)");
      fade.addColorStop(0.35, "rgba(0, 0, 0, 0.22)");
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      sctx.globalCompositeOperation = "destination-in";
      sctx.fillStyle = fade;
      sctx.fillRect(-ox, -oy, size, size);
      sctx.globalCompositeOperation = "source-over";
    }

    this.bulbBodyPath(sctx, s);
    sctx.fillStyle = color;
    sctx.fill();
    sctx.save();
    sctx.clip();
    if (lit) {
      // Hot, near-white center
      const hot = sctx.createRadialGradient(0, glowY, 0, 0, glowY, s * 0.75);
      hot.addColorStop(0, "rgba(255, 255, 255, 0.75)");
      hot.addColorStop(1, "rgba(255, 255, 255, 0)");
      sctx.fillStyle = hot;
    } else {
      sctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    }
    sctx.fillRect(-s, 0, s * 2, s * 2.5);
    sctx.restore();

    // Socket
    sctx.fillStyle = "#1C2E1D";
    sctx.fillRect(-s * 0.27, -s * 0.1, s * 0.54, s * 0.55);
    sctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    sctx.fillRect(-s * 0.27, -s * 0.1, s * 0.12, s * 0.55);

    return { canvas: sprite, offsetX: -ox, offsetY: -oy };
  },

  initLights: function () {
    const cfg = this.config.lights;
    const lcanvas = this.lightsCanvas;
    const scale = this.renderScale || this.getRenderScale();
    const w = this.viewportWidth || lcanvas.width;
    const h = this.viewportHeight || lcanvas.height;
    const s = Math.max(cfg.bulbSize || 12, 4);
    const layout = this.layoutLights(w, h, cfg);

    const sprites = {};
    for (let i = 0; i < layout.bulbs.length; i++) {
      const b = layout.bulbs[i];
      if (!sprites[b.color]) {
        sprites[b.color] = {
          lit: this.createBulbSprite(b.color, s, true),
          dim: cfg.twinkle ? this.createBulbSprite(b.color, s, false) : null
        };
      }
      b.sprite = sprites[b.color].lit;
    }

    // Static layer: wire plus unlit bulbs (or lit ones when not twinkling,
    // in which case nothing is drawn per frame at all)
    const lctx = lcanvas.getContext("2d");
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, lcanvas.width, lcanvas.height);
    lctx.setTransform(scale, 0, 0, scale, 0, 0);
    lctx.strokeStyle = cfg.wireColor || "#2E4A2F";
    lctx.lineWidth = 2;
    lctx.lineCap = "round";
    lctx.beginPath();
    for (let i = 0; i < layout.swags.length; i++) {
      const sw = layout.swags[i];
      lctx.moveTo(sw.x0, sw.y0);
      lctx.quadraticCurveTo(sw.cx, sw.cy, sw.x1, sw.y1);
    }
    lctx.stroke();
    for (let i = 0; i < layout.bulbs.length; i++) {
      const b = layout.bulbs[i];
      const sp = cfg.twinkle ? sprites[b.color].dim : b.sprite;
      lctx.setTransform(b.cos * scale, b.sin * scale, -b.sin * scale, b.cos * scale, b.x * scale, b.y * scale);
      lctx.drawImage(sp.canvas, sp.offsetX, sp.offsetY);
    }
    lctx.setTransform(1, 0, 0, 1, 0, 0);

    this.lights = { bulbs: layout.bulbs, twinkle: !!cfg.twinkle };
  },

  // Lit bulbs fade slowly in and out over the unlit ones on the static layer
  renderLights: function (ctx, step) {
    const lights = this.lights;
    if (!lights || !lights.twinkle) return;
    const scale = this.renderScale || 1;
    const bulbs = lights.bulbs;
    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      b.phase += b.speed * step;
      ctx.globalAlpha = 0.3 + 0.35 * (1 + Math.sin(b.phase));
      ctx.setTransform(b.cos * scale, b.sin * scale, -b.sin * scale, b.cos * scale, b.x * scale, b.y * scale);
      ctx.drawImage(b.sprite.canvas, b.sprite.offsetX, b.sprite.offsetY);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  },

  // -------------------------------------------------------------
  // ANIMATION FRAME UPDATE & RENDER
  // -------------------------------------------------------------
  updateAndRender: function (step) {
    const w = this.viewportWidth || this.canvas.width;
    const h = this.viewportHeight || this.canvas.height;
    const scale = this.renderScale || 1;
    const ctx = this.ctx;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Custom images go behind the effect itself
    if (this.imageParticles.length > 0) {
      this.renderEmojiLayer(ctx, this.imageParticles, w, h, step, this.currentEffect === "snow" ? this.config.snow.wind : 0);
    }

    if (this.currentEffect === "snow") {
      const wind = this.config.snow.wind || 0;
      this.renderSnowLayer(ctx, this.particles, w, h, step, wind);
      if (this.secondaryParticles.length > 0) {
        this.renderEmojiLayer(ctx, this.secondaryParticles, w, h, step, wind);
      }
      this.renderLights(ctx, step);
      // In front of the lights, so twinkling bulbs don't shine through them
      if (this.snowmen) {
        this.updateSnowmen(step, w, h);
        this.renderSnowmen(ctx);
      }
    } else if (this.currentEffect === "fireworks") {
      this.scheduleLaunches(step * OVERLAY_FRAME_MS);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      this.renderFireworks(ctx, step);
    } else if (this.currentEffect === "confetti") {
      this.renderConfetti(ctx, w, h, step);
    } else {
      // Optional background snow (e.g. for Santas)
      if (this.secondaryParticles.length > 0) {
        this.renderSnowLayer(ctx, this.secondaryParticles, w, h, step, 0.2);
      }
      // Under the emojis so Santas fall in front of the lights
      this.renderLights(ctx, step);
      // Snowmen (Santas days) go between the lights and the falling Santas
      if (this.snowmen) {
        this.updateSnowmen(step, w, h);
        this.renderSnowmen(ctx);
      }
      this.renderEmojiLayer(ctx, this.particles, w, h, step, 0);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  },

  // Particles are pre-sorted by alpha and drawn from cached dot sprites to avoid
  // re-tessellating arc paths every frame and minimize globalAlpha changes
  renderSnowLayer: function (ctx, particles, w, h, step, wind) {
    const scale = this.renderScale || 1;
    let currentAlpha = -1;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.sway += p.swaySpeed * step;
      p.x += (Math.sin(p.sway) * p.swayWidth + wind) * step;
      p.y += p.speedY * step;

      if (p.y > h + p.radius) {
        p.y = -p.radius;
        p.x = Math.random() * w;
      }
      if (p.x > w + p.radius) p.x = -p.radius;
      if (p.x < -p.radius) p.x = w + p.radius;

      if (!p.sprite) continue;
      if (p.alpha !== currentAlpha) {
        ctx.globalAlpha = p.alpha;
        currentAlpha = p.alpha;
      }
      ctx.drawImage(p.sprite.canvas, p.x * scale - p.sprite.half, p.y * scale - p.sprite.half);
    }
    ctx.globalAlpha = 1;
  },

  renderFireworks: function (ctx, step) {
    const trailDot = this.trailDot;
    const sparkDot = this.sparkDot;

    // 1. Update & draw rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx * step;
      r.y += r.vy * step;
      r.vy += 0.15 * step; // rocket gravity deceleration

      r.trailX.push(r.x);
      r.trailY.push(r.y);
      if (r.trailX.length > 7) {
        r.trailX.shift();
        r.trailY.shift();
      }

      const len = r.trailX.length;
      for (let t = 0; t < len; t++) {
        ctx.globalAlpha = 0.9 * (t / len);
        ctx.drawImage(trailDot.canvas, r.trailX[t] - trailDot.half, r.trailY[t] - trailDot.half);
      }

      // Rocket head
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.5, 0, OVERLAY_TAU);
      ctx.fill();

      // Trigger explosion at apex
      if (r.y <= r.targetY || r.vy >= -1) {
        this.explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // 2. Update & draw sparks. Dead sparks are compacted out in place (keeping
    // each burst contiguous so strokeStyle changes once per burst) and recycled.
    const friction = Math.pow(0.955, step);
    const gravity = 0.052 * step;
    const sparks = this.sparks;
    let alive = 0;
    let currentColor = null;
    ctx.lineWidth = 2.0;

    for (let s = 0; s < sparks.length; s++) {
      const sp = sparks[s];
      sp.vx *= friction;
      sp.vy *= friction;
      sp.vy += gravity;
      sp.x += sp.vx * step;
      sp.y += sp.vy * step;
      sp.alpha -= sp.decay * step;

      if (sp.alpha <= 0) {
        this.sparkPool.push(sp);
        continue;
      }
      sparks[alive++] = sp;

      ctx.globalAlpha = sp.alpha;
      if (sp.color !== currentColor) {
        ctx.strokeStyle = sp.color;
        currentColor = sp.color;
      }
      ctx.beginPath();
      ctx.moveTo(sp.x - sp.vx * 1.5, sp.y - sp.vy * 1.5);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();

      // Bright center point
      ctx.drawImage(sparkDot.canvas, sp.x - sparkDot.half, sp.y - sparkDot.half);
    }
    sparks.length = alive;
    ctx.globalAlpha = 1;
  },

  renderConfetti: function (ctx, w, h, step) {
    const scale = this.renderScale || 1;
    let currentColor = null;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.sway += p.swaySpeed * step;
      p.x += (p.vx + Math.sin(p.sway) * 0.9) * step;
      p.y += p.vy * step;
      p.rotX += p.vRotX * step;
      p.rotY += p.vRotY * step;
      p.rotZ += p.vRotZ * step;

      if (p.y > h + 25) {
        this.resetConfettiPiece(p, w, h, false);
        continue;
      }

      if (p.color !== currentColor) {
        ctx.fillStyle = p.color;
        currentColor = p.color;
      }
      // Equivalent to translate(x, y) -> rotate(rotZ) -> scale(sx, sy), without save/restore
      const cos = Math.cos(p.rotZ) * scale;
      const sin = Math.sin(p.rotZ) * scale;
      const sx = Math.cos(p.rotX);
      const sy = Math.sin(p.rotY);
      ctx.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, p.x * scale, p.y * scale);
      const ph = p.size * p.aspectRatio;
      ctx.fillRect(-p.size / 2, -ph / 2, p.size, ph);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },

  renderEmojiLayer: function (ctx, particles, w, h, step, wind) {
    const drift = wind || 0;
    const scale = this.renderScale || 1;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.sway += p.swaySpeed * step;
      p.x += (Math.sin(p.sway) * p.swayAmount + drift) * step;
      p.y += p.vy * step;
      if (p.tilt) {
        // Leans along with the side-to-side sway instead of turning round
        p.rotation = Math.sin(p.sway) * p.tilt;
      } else {
        p.rotation += p.rotSpeed * step;
      }

      // Wrap around screen vertically
      if (p.direction === "up") {
        if (p.y < -p.size - 25) {
          p.y = h + p.size + 10;
          p.x = Math.random() * w;
        }
      } else if (p.y > h + p.size + 25) {
        p.y = -p.size - 10;
        p.x = Math.random() * w;
      }

      // Wrap around screen horizontally (e.g. when wind is applied)
      const margin = p.size + 10;
      if (p.x > w + margin) p.x = -margin;
      if (p.x < -margin) p.x = w + margin;

      if (!p.sprite) continue;
      const cos = Math.cos(p.rotation);
      const sin = Math.sin(p.rotation);
      ctx.globalAlpha = p.alpha;
      ctx.setTransform(cos, sin, -sin, cos, p.x * scale, p.y * scale);
      ctx.drawImage(p.sprite.canvas, p.sprite.offsetX, p.sprite.offsetY);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  },

  // -------------------------------------------------------------
  // NOTIFICATION HANDLING (Remote Control / Integration)
  // -------------------------------------------------------------
  clearOverrideTimer: function () {
    if (this.overrideTimer) {
      clearTimeout(this.overrideTimer);
      this.overrideTimer = null;
    }
  },

  notificationReceived: function (notification, payload) {
    if (notification === "OVERLAY_EFFECT_SET") {
      const effect = payload && this.validateEffect(payload.effect, "OVERLAY_EFFECT_SET");
      if (!effect) return;
      Log.info(this.name + ": Received OVERLAY_EFFECT_SET for " + effect);
      this.clearOverrideTimer();
      this.override = { effect: effect };
      // Optional temporary duration; without one the effect stays until reset
      if (payload.duration && payload.duration > 0) {
        const self = this;
        this.overrideTimer = setTimeout(function () {
          self.overrideTimer = null;
          self.override = null;
          self.refreshEffect();
        }, payload.duration);
      }
      this.refreshEffect();
    } else if (notification === "OVERLAY_EFFECT_RESET") {
      Log.info(this.name + ": Resetting effect to current date default");
      this.clearOverrideTimer();
      this.override = null;
      this.refreshEffect();
    } else if (notification === "OVERLAY_EFFECT_TOGGLE") {
      this.clearOverrideTimer();
      // Off stays off until toggled again or reset; on returns to the schedule
      this.override = this.currentEffect ? { effect: null } : null;
      this.refreshEffect();
    }
  }
});
