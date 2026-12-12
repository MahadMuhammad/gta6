import { drawMap } from "./radar";
import { clock, landmarks } from "./district";
import { FrameLimit, sizes, type Resolution } from "./graphics";
import "./style.css";
import "./style-extra.css";
import { assets } from "./assets";
import { Game } from "./game";
import { View } from "./view";
import { Sound } from "./audio";
import { hintFor } from "./guidance";
import { display } from "./hud";
import { clamp } from "./map";
import { load, persist, fresh, checks, type Check } from "./save";
const el = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector("canvas")!,
  hud = el("hud"),
  menu = el("menu"),
  dialog = document.querySelector("dialog")!,
  status = el("status");
const sound = new Sound(),
  state = load();
let fatal = false;
let g: Game,
  v: View,
  paused = true,
  last = 0,
  acc = 0,
  started = false,
  loading = false,
  drag = false,
  locked = false,
  debug = false;
const limiter = new FrameLimit();
let resolution: Resolution = "auto",
  fps = 0,
  counters = false,
  frames = 0,
  since = 0;
const readout = el("readout");
try {
  const saved = JSON.parse(localStorage.getItem("neon.video.1") || "{}");
  if (Object.hasOwn(sizes, saved.resolution)) resolution = saved.resolution;
  if ([0, 30, 60, 120].includes(saved.fps)) fps = saved.fps;
  counters = saved.counters === true;
} catch {}
function videoChanged() {
  try {
    localStorage.setItem(
      "neon.video.1",
      JSON.stringify({ resolution, fps, counters }),
    );
  } catch {}
  if (v) {
    v.resolution = resolution;
    v.low = resolution === "low" || (resolution === "auto" && software);
    v.resize();
  }
}
let software = false,
  guide = true,
  flash = true,
  shake = true,
  sub = 1.17;
const step = 1 / 60;
function title() {
  status.textContent = state.warning;
  el("new-game").hidden = ["COMPLETE", "BRIEFING"].includes(state.save.check);
  el("start").querySelector("span")!.textContent =
    state.save.check === "COMPLETE"
      ? "Replay mission"
      : state.save.check === "BRIEFING"
        ? "Start mission"
        : "Continue";
}
title();
if ("neonFiles" in window) document.getElementById("trailer")?.remove();
const close = () => {
  dialog.close();
  dialog.innerHTML = "";
};
function modal(
  name: string,
  body: string,
  buttons: [string, () => void][],
  primary = true,
) {
  dialog.innerHTML =
    "<small>Port Meridian / Neon Debt</small><h2>" + name + "</h2>" + body;
  buttons.forEach(([label, run], i) => {
    let b = document.createElement("button");
    b.textContent = label;
    if (!i && primary) b.className = "primary";
    b.onclick = run;
    dialog.append(b);
  });
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("button")?.focus({ preventScroll: true });
}
function suspend() {
  paused = true;
  readout.hidden = true;
  g?.keys.clear();
  drag = false;
  locked = false;
  document.exitPointerLock?.();
  sound.pause();
}
function active() {
  close();
  paused = false;
  limiter.next = frames = 0;
  since = last = performance.now();
  acc = 0;
  try {
    sound.start();
  } catch {
    status.textContent = "Audio unavailable • subtitles enabled";
  }
  if (g.panel) {
    puzzle();
    return;
  }
  try {
    canvas.requestPointerLock?.()?.catch(() => {});
  } catch {}
}
function retry() {
  g.restore();
  active();
}
function home() {
  suspend();
  close();
  started = false;
  hud.hidden = true;
  menu.hidden = false;
  title();
}
function districtMap() {
  suspend();
  const free = g.cruise;
  const buttons: [string, () => void][] = [["Resume", active]];
  if (free) {
    landmarks.forEach((l, i) =>
      buttons.push([
        l.name,
        () => {
          free.setRoute(i);
          active();
        },
      ]),
    );
    if (free.destination)
      buttons.push([
        free.running ? "End night run" : "Clear route",
        () => {
          free.setRoute(null);
          active();
        },
      ]);
    buttons.push([
      free.running ? "Restart night run" : "Start night run",
      () => {
        g.startDrive(true);
        active();
      },
    ]);
  }
  if (g.stage === "ESCAPE" && g.gate < g.gateCount) {
    buttons.push([
      g.extended ? "Take pier shortcut" : "Route via South Quay",
      () => {
        g.toggleRoute();
        active();
      },
    ]);
  }
  const info = free
    ? "Pick a destination, or race from Mercer Auto through seven stops." +
      (free.best ? " Best time " + clock(free.best) + "." : "")
    : g.job +
      (g.stage === "ESCAPE" && g.gate < g.gateCount
        ? ". The longer South Quay route includes a free repair."
        : "");
  modal(
    g.zone === "port" ? "District map" : "Floor plan",
    '<canvas id="atlas" aria-label="North-up map of your location"></canvas><p>' +
      info +
      '</p><div class="legend"><b>▲</b> You &nbsp; <b>◆</b> Objective<br><b>●</b> Security &nbsp; <b>◆</b> ' +
      (g.zone === "port" ? "Place" : "Option") +
      "</div>",
    buttons,
  );
  const atlas = el("atlas") as HTMLCanvasElement;
  drawMap(atlas, g);
  if (free) {
    const items = dialog.querySelectorAll("button");
    landmarks.forEach((l, i) => {
      const b = items[i + 1];
      b.onmouseenter = b.onfocus = () => drawMap(atlas, g, true, l);
      b.onmouseleave = b.onblur = () => drawMap(atlas, g);
    });
  }
}
function help() {
  suspend();
  modal(
    "Mission help",
    "<h3>" +
      g.job +
      "</h3><p>" +
      hintFor(g) +
      "</p>" +
      (!guide
        ? "<p>Turn on waypoint guidance in Settings to see the map.</p>"
        : ""),
    [
      ["Resume", active],
      [
        g.cruise
          ? g.cruise.running
            ? "Restart night run"
            : "Reset free drive"
          : "Retry checkpoint",
        retry,
      ],
      ["Settings", options],
    ],
  );
}
function pause() {
  if (!started || g.failed || g.stage === "COMPLETE") return;
  suspend();
  modal("Paused", "<p>" + g.job + "</p>", [
    ["Resume", active],
    ["Mission help", help],
    ["Map", districtMap],
    [
      g.cruise
        ? g.cruise.running
          ? "Restart night run"
          : "Reset free drive"
        : "Retry checkpoint",
      retry,
    ],
    ["Settings", options],
    ["Controls", controls],
    ["Main menu", home],
  ]);
}
const back = () => (started ? pause() : close());
function controls() {
  modal(
    "Controls",
    `<p>W A S D    Move or drive
Shift      Sprint
Mouse      Look • drag if unlocked
← →        Turn camera
E          Interact / enter / exit
Space      Brake / advance dialogue
F / click  Tag visible security
1 2 3      Choose terminal tile
M          District map / floor plan
H          Mission help
P / Esc    Pause
R          Retry checkpoint</p>`,
    [["Back", back]],
  );
}
function options() {
  const toggle = (id: string, label: string, b: boolean) =>
    `<label>${label}<input id="${id}" type="checkbox" ${b ? "checked" : ""}></label>`;
  const slider = (id: string, label: string, value: number, min = 0, max = 1) =>
    `<label>${label}<input type="range" id="${id}" value="${value}" min="${min}" max="${max}" step=".01"></label>`;
  modal(
    "Settings",
    slider("vol", "Master volume", sound.volume) +
      slider("score", "Music volume", sound.score) +
      slider("sub", "Subtitle size", sub, 0.86, 1.7) +
      toggle("guide", "Waypoint guidance", guide) +
      toggle("reduce", "Reduce camera shake", !shake) +
      toggle("flash", "Reduce flashes", !flash) +
      `<label>Render resolution<select id="resolution">
      <option value="auto">Auto</option><option value="low">Performance</option><option value="hd">1080p HD</option><option value="qhd">1440p QHD</option><option value="uhd">4K UHD</option>
      </select></label>
      <label>Frame limit<select id="fps">
      <option value="0">Display refresh</option><option value="30">30 fps</option><option value="60">60 fps</option><option value="120">120 fps</option>
      </select></label>` +
      toggle("counters", "Show FPS and render size", counters) +
      (software
        ? "<small>Software rendering · Performance recommended</small>"
        : ""),
    [["Back", back]],
  );
  const res = el("resolution") as HTMLSelectElement,
    limit = el("fps") as HTMLSelectElement;
  res.value = resolution;
  limit.value = String(fps);
  res.onchange = () => {
    resolution = res.value as Resolution;
    videoChanged();
  };
  limit.onchange = () => {
    fps = Number(limit.value);
    videoChanged();
  };
  dialog.querySelectorAll("input").forEach(
    (input) =>
      (input.oninput = () => {
        const b = input.checked,
          val = Number(input.value);
        switch (input.id) {
          case "vol":
            sound.volume = val;
            break;
          case "score":
            sound.score = val;
            break;
          case "sub":
            sub = val;
            hud.style.setProperty("--sub", sub + "em");
            break;
          case "guide":
            guide = b;
            break;
          case "reduce":
            shake = !b;
            break;
          case "flash":
            flash = !b;
            break;
          case "counters":
            counters = b;
            videoChanged();
        }
      }),
  );
}
function puzzle() {
  g.keys.clear();
  locked = false;
  document.exitPointerLock?.();
  let badge = g.panel === "badge",
    files = g.panel === "files",
    trust = g.panel === "trust";
  let symbols = [
    ["○", "△", "□"],
    ["□", "△", "○"],
    ["△", "□", "○"],
  ];
  let labels = badge
    ? ["Blue", "Gold", "White"]
    : files
      ? ["INVESTOR_DEMO", "PITCH_DECK_FINAL_FINAL", "ACTUAL_MODEL_WEIGHTS"]
      : trust
        ? ["I’d still have driven.", "You owe me the truth."]
        : symbols[g.answer];
  let msg = badge
    ? "Night roster • Blue → White → Gold"
    : files
      ? "Select the package for transfer."
      : trust
        ? "I should’ve told you before you took the job."
        : "Please confirm you are not an AI agent.\nMatch the sample   " +
          ["△", "□", "○"][g.answer];
  modal(
    badge
      ? "Employee badge"
      : files
        ? "APEX archive"
        : trust
          ? "Ishan Cole"
          : "Human verification",
    "<p>" +
      msg +
      "</p><output>" +
      (g.error ||
        (!trust && !files ? "Input " + (g.answer + 1) + " / 3" : "")) +
      "</output>",
    labels.map((l, i) => [
      i + 1 + "   " + l,
      () => {
        g.choose(i);
        if (g.panel) puzzle();
        else active();
      },
    ]),
    false,
  );
}
function failure(msg: string) {
  suspend();
  loading = false;
  fatal = true;
  modal("Signal lost", "<p>" + msg + "</p>", [
    ["Reload game", () => location.reload()],
  ]);
}
function finish() {
  suspend();
  modal(
    "Mission passed",
    '<div class="cash">$1,000,000</div><h3>MERIDIAN INTELLIGENCE</h3><em>FREE WEIGHTS. EXPENSIVE ELECTRICITY.</em><p>' +
      (g.debug
        ? "Practice only • no save"
        : g.earned
          ? "Garage debt cleared."
          : "Reward already collected.") +
      "</p>",
    [
      [
        "Replay mission",
        () => {
          g.start(fresh(state.save.paid));
          g.checkpoint("BRIEFING");
          active();
        },
      ],
      ["Main menu", home],
    ],
  );
}
async function start(free = false, reset = false) {
  if (loading || started) return;
  loading = true;
  status.textContent = "Loading Port Meridian…";
  try {
    sound.start();
  } catch {}
  try {
    if (!v) {
      v = new View(await assets(), canvas);
      g = new Game();
      const gl = v.renderer.getContext(),
        ext = gl?.getExtension("WEBGL_debug_renderer_info");
      if (
        gl &&
        ext &&
        /SwiftShader|llvmpipe/i.test(
          gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        )
      )
        software = true;
      if (!gl) {
        software = true;
        state.warning = [state.warning, "Software 3D • WebGL 2 unavailable"]
          .filter(Boolean)
          .join(" · ");
      }
      g.sound = sound.fx;
      g.store = (s) => {
        state.save = { ...s };
        if (!persist(s))
          status.textContent = state.warning =
            "Storage unavailable • session checkpoints only";
      };
    }
    v.resolution = resolution;
    v.low = resolution === "low" || (resolution === "auto" && software);
    v.resize();
    g.debug = false;
    if (free) g.startDrive();
    else if (reset) {
      g.start(fresh(state.save.paid));
      g.checkpoint("BRIEFING");
    } else g.start(state.save.check === "COMPLETE" ? fresh(true) : state.save);
    v.draw(g, 0, 0);
    started = true;
    status.textContent = state.warning;
    loading = false;
    menu.hidden = true;
    hud.hidden = false;
    active();
  } catch (err) {
    console.error(err);
    failure(
      "WebGL 2 or a required asset failed to load. Enable hardware acceleration, check your connection and reload.",
    );
  }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  if (paused || !started || !limiter.ready(now, fps)) return;
  let dt = clamp((now - last) / 1000, 0, 0.2);
  last = now;
  if (counters) {
    frames++;
    if (now - since >= 500) {
      const gl = v.renderer.getContext();
      readout.textContent =
        ((frames * 1000) / (now - since)).toFixed(1) +
        " FPS   " +
        (gl?.drawingBufferWidth ?? canvas.width) +
        " × " +
        (gl?.drawingBufferHeight ?? canvas.height);
      readout.hidden = false;
      since = now;
      frames = 0;
    }
  }
  acc += dt;
  while (acc >= step) {
    g.tick(step);
    acc -= step;
  }
  try {
    v.shake = shake;
    v.flash = flash;
    v.draw(g, acc / step, dt);
    sound.tick(g);
    display(g, v, guide, flash, debug);
  } catch (e) {
    console.error(e);
    failure("Rendering interrupted. Reload to restore your checkpoint.");
    return;
  }
  if (g.failed) {
    suspend();
    modal(
      g.cruise ? "Drive ended" : "Mission failed",
      "<p>" + g.failed + "</p>",
      [
        [
          g.cruise
            ? g.cruise.running
              ? "Restart night run"
              : "Reset free drive"
            : "Retry checkpoint",
          retry,
        ],
        ["Main menu", home],
      ],
    );
  } else if (g.stage === "COMPLETE") finish();
  else if (g.panel && !dialog.open) puzzle();
}
requestAnimationFrame(frame);
el("new-game").onclick = () => {
  void start(false, true);
};
el("start").onclick = () => start();
el("drive").onclick = () => start(true);
el("options").onclick = options;
el("keys").onclick = controls;
dialog.oncancel = (e) => {
  e.preventDefault();
  if (fatal) return;
  if (!started) close();
  else if (!paused && g.panel) pause();
  else if (!g.failed && g.stage !== "COMPLETE") active();
};
addEventListener("keydown", (e) => {
  if (fatal || e.ctrlKey || e.metaKey || e.altKey) return;
  if (
    started &&
    !dialog.open &&
    ["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
      e.code,
    )
  )
    e.preventDefault();
  if (e.repeat || loading) return;
  if (import.meta.env.DEV && started && e.code === "F8") {
    suspend();
    modal(
      "Practice • no saves",
      "",
      checks.slice(0, -1).map((check) => [check, () => jump(check)]),
    );
    return;
  }
  if (import.meta.env.DEV && e.code === "F9") debug = !debug;
  if (import.meta.env.DEV && started && e.code === "F10") {
    g.debug = false;
    g.start(state.save);
    active();
    return;
  }
  if (started && e.code === "KeyM" && !g.failed && g.stage !== "COMPLETE") {
    if (el("atlas")) active();
    else districtMap();
    return;
  }
  if (started && e.code === "KeyH" && !g.failed && g.stage !== "COMPLETE") {
    if (paused && dialog.querySelector("h2")?.textContent === "Mission help")
      active();
    else help();
    return;
  }
  if (dialog.open) {
    if (
      e.target instanceof HTMLSelectElement ||
      (e.target instanceof HTMLInputElement &&
        e.target.type === "range" &&
        e.key.startsWith("Arrow"))
    )
      return;
    if (g?.failed && e.code === "KeyR") {
      retry();
      return;
    }
    if (!paused && g?.panel && ["1", "2", "3"].includes(e.key))
      dialog.querySelectorAll("button")[+e.key - 1]?.click();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cycle(dialog, e.key === "ArrowDown" ? 1 : -1);
    } else if (
      e.code === "KeyP" &&
      started &&
      !g.failed &&
      g.stage !== "COMPLETE"
    )
      paused ? active() : pause();
    return;
  }
  if (!started) {
    if (e.key === "Enter" && document.activeElement === document.body)
      void start();
    if (e.key === "ArrowDown" || e.key === "ArrowUp")
      cycle(menu, e.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    pause();
    return;
  }
  if (paused || g.panel) return;
  g.keys.add(e.code);
  if (e.code === "KeyE") {
    g.interact();
    if (g.panel) puzzle();
  }
  if (e.code === "KeyR") retry();
  if (e.code === "Space" && !g.car) {
    e.preventDefault();
    if (g.lines.length) g.skip();
    else if (g.exitTime) g.exitTime = 0.01;
  }
});
function jump(check: Check) {
  if (import.meta.env.DEV) {
    g.debug = true;
    g.start({ ...fresh(), check });
    active();
  }
}
function cycle(scope: HTMLElement, dir: number) {
  const b = [...scope.querySelectorAll("button")].filter((b) => !b.hidden);
  b[
    (b.indexOf(document.activeElement as HTMLButtonElement) + dir + b.length) %
      b.length
  ]?.focus();
}
addEventListener("keyup", (e) => g?.keys.delete(e.code));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused) pause();
});
addEventListener("blur", () => {
  if (!paused) pause();
});
addEventListener("resize", () => v?.resize());
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onmousedown = (e) => {
  if (!paused) {
    drag = true;
    if (e.button === 0) g.keys.add("Mouse");
  }
};
addEventListener("mouseup", () => {
  drag = false;
  g?.keys.delete("Mouse");
});
document.onpointerlockchange = () => {
  if (document.pointerLockElement === canvas) {
    if (paused || g?.panel) document.exitPointerLock?.();
    else locked = true;
  } else if (locked && !paused) {
    locked = false;
    pause();
  }
};
document.onpointerlockerror = () => (locked = false);
addEventListener("mousemove", (e) => {
  if (!g || paused || g.panel || (!locked && !drag)) return;
  g.yaw += clamp(e.movementX, -180, 180) * 0.003;
  g.pitch = clamp(g.pitch + e.movementY * 0.002, -0.14, 0.65);
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  failure("WebGL context lost. Reload to recover your last checkpoint.");
});
if (import.meta.env.DEV)
  Object.assign(window, { inspectGame: () => ({ g, v, sound }), jump });
