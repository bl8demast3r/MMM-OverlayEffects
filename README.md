# MMM-OverlayEffects

> [!NOTE]
> **AI disclaimer**: This module was written with AI assistance. The original code was AI-generated, and it has since been reviewed, bug-fixed and performance-optimized with **Claude** (Anthropic). All changes are tested, but review the code yourself before relying on it.

A lightweight holiday and seasonal overlay module for **[MagicMirror²](https://magicmirror.builders/)**.

It sits in the `fullscreen_above` region and draws effects across the whole mirror without blocking clicks or touches (`pointer-events: none`).

---

## Screenshots

| October: Spider Webs | December: Snow & Christmas Lights | July 1–4: Fireworks |
| :---: | :---: | :---: |
| ![Spider webs effect](screenshots/spiderwebs.png) | ![Snow effect](screenshots/snow.png) | ![Fireworks effect](screenshots/fireworks.png) |
| **February 14: Hearts** | **New Year: Confetti** | **St. Patrick's Day: Clovers** |
| ![Hearts effect](screenshots/hearts.png) | ![Confetti effect](screenshots/confetti.png) | ![Clovers effect](screenshots/clovers.png) |
| **Thanksgiving: Turkeys** | **Christmas: Santas** | **April Fools: Mirrored Screen** |
| ![Turkeys effect](screenshots/turkeys.png) | ![Santas effect](screenshots/santas.png) | ![Mirrored screen effect](screenshots/mirrored.png) |
| **Custom Images: Your Own Files** | | |
| ![Custom images falling with the Santas](screenshots/custom-images.png) | | |

---

## Holiday Schedule & Effects

| Date / Range | Effect | Visual Description |
| :--- | :--- | :--- |
| **October** *(All month)* | **Spider Webs** 🕸️ | SVG spider webs in the screen corners with a spider swinging on a silk thread, plus a spider that scuttles across the screen every so often along a random, wandering path. |
| **December** *(Dec 1–23, 26–30)* | **Snow & Christmas Lights** ❄️🎄 | Snowflakes of varied size and opacity drifting and swaying down the screen, framed by strings of colored bulbs around the screen edges that slowly twinkle. Optionally, snowballs roam the screen and build snowmen that come to life ([`showSnowmen`](#snowmen-optional)). |
| **July 1 – 4** | **Fireworks** 🎆 | Rockets launching upwards and bursting into multi-colored sparks. |
| **February 14** *(Valentine's)* | **Hearts & Emojis** 😍 | Hearts and heart-eyes emojis (`❤️`, `💖`, `💕`, `💓`, `😍`, `🥰`, `💘`) floating upwards. |
| **New Year’s Eve & Day** *(Dec 31, Jan 1)* | **Confetti** 🎉 | Tumbling 3D paper confetti fluttering downward. |
| **March 17** *(St. Patrick’s Day)* | **Green Clovers** ☘️🍀 | Falling 3-leaf shamrock and 4-leaf clover emojis. |
| **Thanksgiving** *(4th Thursday in Nov)* | **Turkeys** 🦃 | Falling, wobbling turkey emojis. |
| **Christmas Eve & Day** *(Dec 24 – 25)* | **Falling Santas** 🎅 | Falling Santa emojis (`🎅`, `🤶`, `🧑‍🎄`) with light background snow and the Christmas lights, plus optional snowmen ([`showSnowmen`](#snowmen-optional)). |
| **April 1** *(April Fools' Day)* | **Mirrored Screen** 🪞 | The entire mirror, every module included, is flipped horizontally for the day. |

> [!NOTE]
> When no effect is active, the overlay is an empty element and no animation loop runs.

---

## Installation

Navigate to your MagicMirror's `modules` folder and clone this repository:

```bash
cd ~/MagicMirror/modules
git clone https://github.com/bl8demast3r/MMM-OverlayEffects.git
```

No npm dependencies are required.

### Updating

```bash
cd ~/MagicMirror/modules/MMM-OverlayEffects
git pull
```

---

## Configuration

Add the module to your `config/config.js` file at `position: "fullscreen_above"`:

```javascript
{
  module: "MMM-OverlayEffects",
  position: "fullscreen_above",
  config: {
    intensity: "medium" // "low", "medium", or "high"
  }
},
```

### Testing & Previewing Effects
You don't need to wait for a holiday to see an effect. Force one with `forceEffect`, or simulate a date with `testDate`:

```javascript
{
  module: "MMM-OverlayEffects",
  position: "fullscreen_above",
  config: {
    // "spiderwebs", "snow", "fireworks", "hearts", "confetti", "clovers", "turkeys", "santas", "mirrored"
    forceEffect: "spiderwebs"
  }
},
```

```javascript
{
  module: "MMM-OverlayEffects",
  position: "fullscreen_above",
  config: {
    testDate: "2026-10-31" // October 31 (Halloween)
  }
},
```

An unknown effect name is ignored and logged as a warning in the browser console.

---

## Configuration Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `forceEffect` | `string \| null` | `null` | Force an effect regardless of date: `"spiderwebs"`, `"snow"`, `"fireworks"`, `"hearts"`, `"confetti"`, `"clovers"`, `"turkeys"`, `"santas"`, `"mirrored"`. Set to `null` for automatic calendar scheduling. |
| `testDate` | `string \| null` | `null` | Simulate a date formatted as `"YYYY-MM-DD"`. |
| `intensity` | `string` | `"medium"` | Particle count multiplier: `"low"` (0.55x), `"medium"` (1.0x), `"high"` (1.6x). |
| `maxFps` | `number \| null` | `null` | Optional frame rate cap (e.g. `15` or `30` to reduce CPU/GPU usage on Raspberry Pi). `null` uses the display's native refresh rate. |
| `renderScale` | `number` | `1` | Internal canvas resolution scale (`0.25`–`1.0`). Setting `0.5` renders ¼ as many pixels while keeping particle size and motion identical on screen. |
| `checkInterval` | `number` | `600000` | Fallback interval (ms) for re-checking the date. A check also runs automatically just after midnight, so effects switch on time. |
| `enabledEffects` | `object` | *(all true)* | Turn individual effects on or off, e.g. `{ snow: false }`. Effects you don't list stay enabled. |
| `customSchedules` | `array` | `[]` | Add custom recurring events or birthdays (see below). |

### Per-Effect Options

Every per-effect option is optional. You only need to list the settings you want to change; anything you leave out keeps its default (e.g. `snow: { count: 150 }` keeps the default speeds and sizes).

```javascript
config: {
  // October: Spider Webs
  spiderwebs: {
    corners: ["top-left", "top-right"], // also "bottom-left", "bottom-right"
    showSpider: true,                    // hanging swinging spider
    spiderCorner: "top-right",           // "top-left" or "top-right"
    webColor: "rgba(255, 255, 255, 0.45)",
    webSize: 320,                        // web size in px (capped at 40% of the screen)
    crawlingSpider: true,                // spider crawling from one edge to the opposite one
    crawlDelayMin: 20000,                // ms between crawls (random within this range)
    crawlDelayMax: 60000,
    crawlSpeed: 1.8,                     // px per frame while moving
    crawlerSize: 44                      // crawling spider size in px
  },

  // December: Snow
  snow: {
    count: 90,                           // base snowflake dot count (set to 0 to show only emojis/symbols)
    speedMin: 0.8,
    speedMax: 2.2,
    sizeMin: 1.5,
    sizeMax: 4.5,
    wind: 0.3,
    showLights: true,                    // Christmas lights around the screen edges
    emojis: [],                          // optional emojis or symbols, e.g. ["❄️", "❅", "❆", "☃️", "*"]
    emojiCount: 25,                      // number of emoji/symbol flakes when emojis is non-empty
    emojiSizeMin: 14,                    // min font size (px) for emoji/symbol flakes
    emojiSizeMax: 28,                    // max font size (px) for emoji/symbol flakes
    emojiColor: "#FFFFFF",               // color for monochrome text symbols (e.g. "❅", "❆", "*")
    showSnowmen: false                   // snowballs that roam the screen and build snowmen (see below)
  },

  // Custom Images: your own files falling along with other effects (see below)
  customImages: {
    files: [],                           // e.g. ["custom/flake.svg", "custom/bauble.png"]
    effects: ["snow", "santas"],         // also "fireworks", "hearts", "confetti", "clovers", "turkeys"
    count: 25,
    speedMin: 0.8,
    speedMax: 2.2,
    sizeMin: 20,                         // px, longest side of the image
    sizeMax: 44,
    rotation: "spin"                     // "spin", "sway" (tilts gently, stays upright) or "none"
  },

  // December: Snowmen (shown with snow or Santas when their showSnowmen is true)
  snowmen: {
    maxSnowballs: 3,                     // snowballs rolling at the same time
    maxSnowmen: 2,                       // snowmen standing at the same time
    spawnDelayMin: 12000,                // ms between new snowballs (random within this range)
    spawnDelayMax: 24000,
    headSpawnDelayMin: 2000,             // faster, while a two-ball snowman waits for its head
    headSpawnDelayMax: 5000,
    speedMin: 0.6,                       // rolling speed in px per frame
    speedMax: 1.5,
    startSize: 8,                        // starting snowball radius in px
    maxSize: 30,                         // hard cap on a snowball's radius in px (a snowman is up to ~4.8x this tall, a king ~5.8x)
    aliveMin: 10000,                     // ms a finished snowman comes to life (random within this range)
    aliveMax: 25000,
    kingChance: 0.005,                   // ultra rare: chance a finished snowman is crowned king (1 in 200)
    kingAliveMin: 180000,                // ms a king snowman reigns (random within this range, up to 10 minutes)
    kingAliveMax: 600000,
    waitTime: 60000,                     // ms a two-ball snowman waits for its head before it melts
    scarfColors: ["#FF3B30", "#0A84FF", "#34C759", "#FFCC00", "#BF5AF2"] // scarf and hat colors
  },

  // December: Christmas Lights (shown with snow and Santas)
  lights: {
    edges: ["top", "right", "bottom", "left"], // any subset, e.g. ["top"]
    spacing: 64,                         // px between bulbs
    bulbSize: 12,                        // bulb width in px
    colors: ["#FF3B30", "#FFCC00", "#34C759", "#0A84FF", "#FF9500", "#BF5AF2"],
    wireColor: "#2E4A2F",
    twinkle: true                        // slow fade in and out; false = steadily lit
  },

  // July 1-4: Fireworks
  fireworks: {
    dates: [1, 2, 3, 4],                 // days in July (e.g. [4] for July 4th only)
    launchInterval: 1100,                // ms between rocket launches
    sparkCount: 65,
    colors: ["#FF3366", "#FFFFFF", "#00D4FF", "#FFD700", "#00FF88", "#D154FF", "#FF9100"]
  },

  // February 14: Hearts
  hearts: {
    emojis: ["❤️", "💖", "💕", "💓", "💗", "😍", "🥰", "💘", "💌", "💝"],
    count: 32,
    direction: "up",                     // "up" (floating) or "down" (falling)
    speedMin: 0.9,
    speedMax: 2.2,
    sizeMin: 22,
    sizeMax: 42
  },

  // New Year's: Confetti
  confetti: {
    count: 85,
    speedMin: 2.0,
    speedMax: 4.4,
    colors: ["#FFD700", "#FF4081", "#00E5FF", "#76FF03", "#FF9100", "#E040FB", "#FFFFFF"]
  },

  // St. Patrick's Day: Clovers
  clovers: {
    emojis: ["☘️", "🍀"],
    count: 35,
    speedMin: 1.2,
    speedMax: 2.8,
    sizeMin: 24,
    sizeMax: 44
  },

  // Thanksgiving: Turkeys
  turkeys: {
    emojis: ["🦃"],
    count: 26,
    speedMin: 1.2,
    speedMax: 2.5,
    sizeMin: 28,
    sizeMax: 46,
    thanksgivingType: "us",              // "us" (4th Thursday Nov) or "canadian" (2nd Monday Oct)
    thanksgivingIncludeWeekend: false    // US: Thursday–Sunday, Canadian: Saturday–Monday
  },

  // Christmas: Santas
  santas: {
    emojis: ["🎅", "🤶", "🧑‍🎄"],
    count: 26,
    speedMin: 1.3,
    speedMax: 2.8,
    sizeMin: 28,
    sizeMax: 48,
    combineSnowWithSantas: true,         // light snowfall in background
    showLights: true,                    // Christmas lights around the screen edges
    showSnowmen: false                   // snowballs that roam the screen and build snowmen (see below)
  }
}
```

Speeds are in pixels per 1/60th of a second, so effects move at the same speed on 60 Hz, 75 Hz or 144 Hz displays.

### Custom Images (optional)

Let your own images fall along with the effects, such as detailed snowflakes, baubles, a family logo or a child's drawing. Create a `custom` folder inside the module folder, put your files in it, and list them in `customImages.files`:

```javascript
customImages: {
  files: ["custom/flake1.svg", "custom/bauble.png"],
  count: 25
}
```

- `effects` sets which effects the images fall with. By default that is the December snow and the Christmas Santas. `"fireworks"`, `"hearts"`, `"confetti"`, `"clovers"` and `"turkeys"` work too; `"spiderwebs"` and `"mirrored"` don't. An effect that can't be used logs a warning in the browser console.
- Any format the browser can show works. SVG stays sharp at every size; PNG or WebP with a transparent background also works well. Animated images are drawn as a still.
- Paths are relative to the module folder. Full URLs work too.
- Git ignores the `custom` folder, so `git pull` leaves your files alone.
- Images keep their proportions: `sizeMin` and `sizeMax` set the length of the longest side.
- `rotation` sets how images turn while they fall: `"spin"` slowly turns them all the way round, `"sway"` tilts them gently from side to side and `"none"` keeps them level. Use `"sway"` or `"none"` for photos, logos and anything else that should stay upright.
- To try it with ready-made images, use the samples in `demo/images`, e.g. `files: ["demo/images/flake1.svg"]`.
- List a file more than once to make it appear more often.
- An image that can't be loaded is skipped, with a warning in the browser console. One that takes more than 5 seconds stops holding back the others and joins in the next time the effect starts.

### Snowmen (optional)

Set `snow: { showSnowmen: true }` to add snowballs to the December snow, and `santas: { showSnowmen: true }` for the Christmas Santas days. Snowballs roll in from the screen edges and roam around on wandering paths, each growing at its own random rate up to `maxSize`:

- When two snowballs meet, the bigger one stays put and the smaller one hops on top, making a two-ball snowman. A snowman only forms where its full height fits on the screen. While it waits for its head, a two-ball snowman glows faintly, with rings rippling out from it, as if calling for the third ball.
- When another snowball rolls into a two-ball snowman, it hops on as the head. The finished snowman gets a face, carrot nose, stick arms, scarf and knit hat, and comes to life for a random time between `aliveMin` and `aliveMax`: it blinks, waves and hops around the screen, then melts away.
- Very rarely (`kingChance`, 1 in 200 by default) a finished snowman is crowned **king**: a gold crown drops onto his head with a burst of sparkles, he grows a little bigger, and he wears a crimson cape and carries a gold scepter. A king reigns for `kingAliveMin`–`kingAliveMax` (3 to 10 minutes by default), waving more and hopping less than other snowmen, before he melts too.
- Snowballs arrive slowly (every `spawnDelayMin`–`spawnDelayMax` ms). While a two-ball snowman waits for its head they come faster (`headSpawnDelayMin`–`headSpawnDelayMax`), and once it is finished they slow down again.
- Roaming snowballs drift toward a nearby two-ball snowman, or toward each other, so snowmen actually get built. A two-ball snowman that gets no head within `waitTime` melts too.
- Snowballs bounce off finished snowmen, and off each other once `maxSnowmen` are standing. After a while each snowball rolls away off the screen.

`maxSize` is a hard cap, so snowmen never cover much of the screen: with the default 30px, a finished snowman is at most about 145px tall, and a king about 175px. Snowmen lower on the screen are drawn in front of higher ones, in front of the Christmas lights and, on the Santas days, behind the falling Santas.

---

## Custom Holidays & Anniversaries

Define your own events with `customSchedules`. Use `day` for a single day, or `startDay`/`endDay` for a range within one month. Custom schedules take priority over the built-in holidays.

```javascript
config: {
  customSchedules: [
    {
      name: "Birthday",
      month: 6,
      day: 18,
      effect: "confetti"
    },
    {
      name: "Halloween Party",
      month: 10,
      startDay: 25,
      endDay: 31,
      effect: "spiderwebs"
    }
  ]
}
```

---

## MagicMirror Notifications

Control the overlay from other modules, e.g. `MMM-Remote-Control`, voice assistants, or motion sensors:

- `OVERLAY_EFFECT_SET`: Show an effect immediately. Without a `duration` it stays until `OVERLAY_EFFECT_RESET`; with one it returns to the calendar schedule afterwards.
  ```javascript
  this.sendNotification("OVERLAY_EFFECT_SET", {
    effect: "fireworks",
    duration: 15000 // optional, in ms
  });
  ```
- `OVERLAY_EFFECT_RESET`: Return to the calendar schedule.
  ```javascript
  this.sendNotification("OVERLAY_EFFECT_RESET");
  ```
- `OVERLAY_EFFECT_TOGGLE`: Turn the overlay off (it stays off until toggled again or reset), or back on to the calendar schedule.
  ```javascript
  this.sendNotification("OVERLAY_EFFECT_TOGGLE");
  ```

---

## Standalone Preview

Open `preview.html` in any modern browser (double-click it, or `firefox preview.html`). It shows a mock mirror with a control bar for choosing an effect, an intensity, or a simulated date, plus a live frame-rate readout. On the snow effect, a Symbols field tries out emoji or symbol snowflakes; on the snow and Santas effects, an Images picker tries out your own image files, a Snowmen checkbox turns the snowmen on, and Always king crowns every finished snowman so you can see a king without waiting. No server is needed.

### Demo Page

Open `demo/index.html` the same way to try out [custom images](#custom-images-optional). It runs the real module with a button for every effect, some sample images (in `demo/images`) and a picker for your own files, which stay in your browser. You can choose which effect the images fall with, or none, and set their number, size and rotation. **copy config** copies the matching `customImages` block, ready to paste into the module's `config`. The **demo** button shows everything in turn, and H hides the panel.

Settings can also go in the address, for example `demo/index.html?show=baubles&count=40&rotation=sway&with=santas` or `demo/index.html?demo=12`.

---

## Performance

- **No input blocking**: The overlay uses `pointer-events: none`, so touches and clicks pass through to the modules underneath.
- **Single canvas, one animation loop**: Particle effects draw to one fullscreen 2D canvas using `requestAnimationFrame`.
- **Cached emoji images**: Each emoji (or custom image, per size) is drawn once into a small image and then copied every frame. Redrawing color emoji text every frame is much slower; this makes the emoji effects roughly 3–4x cheaper per frame.
- **Fewer drawing state changes**: Snowflakes reuse pre-rendered dot sprites grouped into 6 opacity levels, confetti is grouped by color, and fireworks sparks are reused instead of being created and garbage-collected.
- **Same speed at any refresh rate**: Movement is based on elapsed time, so effects look the same on 60 Hz and high-refresh displays, and `maxFps` can cap the frame rate without slowing motion down.
- **Christmas lights drawn once**: The wire and unlit bulbs are drawn a single time onto their own layer. Each frame only copies one small pre-rendered glow image per bulb (about 90 on a 1080p screen). With `twinkle: false`, the lights cost nothing per frame.
- **CSS spider animation**: The spider swing runs as a CSS transform animation on the GPU compositor, with no JavaScript.
- **Pauses when hidden**: Animation stops when MagicMirror hides the module (`suspend()`) or when the page becomes hidden (`visibilitychange`), for example via a screensaver or a module that hides all modules. Modules that only switch off the HDMI output do not hide modules, so the animation keeps running in that case.
- **Raspberry Pi tip**: MagicMirror² turns off Electron's GPU acceleration by default (`app.disableHardwareAcceleration()` in `js/electron.js`), which forces CPU compositing for fullscreen overlays. Setting `ELECTRON_ENABLE_GPU=1` in your MagicMirror start script turns it back on and (alongside optional `maxFps` / `renderScale` settings) significantly reduces CPU usage on Raspberry Pi 4/5.

---

## Development

Install the dev dependencies, then lint and test:

```bash
npm install
node --run lint
node --run test
```

See [CHANGELOG.md](CHANGELOG.md) for the release history.

---

## Contributors

- **bl8demast3r** - Creator & Maintainer
- **Claude** (Anthropic) - AI code review, bug fixes & performance optimization

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
