import { Group, Mesh, type Object3D } from "three";
import type { Game } from "./game.ts";
import { angle, clamp, type Point } from "./map.ts";

const tau = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const upper = Math.hypot(0.39, 0.013),
  lower = 0.405,
  offset = Math.atan2(0.013, 0.39);
type Parts = Record<string, Object3D>;

// The exported boot is a set of rigid meshes under the shin. Give them an
// independent ankle pivot once, before low-quality material substitution.
function attachAnkles(parts: Parts) {
  for (const side of [-1, 1]) {
    const shin = parts["calf" + side],
      boot = new Group();
    boot.position.y = -lower;
    for (const mesh of [...shin.children]) {
      if (!(mesh instanceof Mesh)) continue;
      const mat = mesh.userData.expensive ?? mesh.material;
      if (mat.name === "jean") continue;
      mesh.position.y += lower;
      boot.add(mesh);
    }
    shin.add(boot);
    parts["boot" + side] = boot;
  }
}

export function legAngles(fore: number, down: number) {
  const bend = Math.acos(
    clamp(
      (fore * fore + down * down - upper * upper - lower * lower) /
        (2 * upper * lower),
      -0.999,
      0.9999,
    ),
  );
  const thigh =
    Math.atan2(fore, down) +
    Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend)) -
    offset;
  return { thigh, shin: offset - bend };
}

// One normalized stride. Contact speed matches the distance accumulator in
// Game.tick. A Hermite swing leaves and meets the pavement at that same speed.
export function stepTarget(u: number, run: number, amount: number) {
  const cycle = tau / lerp(3.05, 2.48, run),
    stance = lerp(0.365, 0.285, run);
  const reach = cycle * stance * 0.5;
  const v = clamp((u - stance) / (1 - stance));
  const fore =
    u < stance
      ? reach - cycle * u
      : reach * (2 * smooth(0, 1, v) - 1) -
        cycle * (1 - stance) * v * (1 - v) * (1 - 2 * v);
  const lift = Math.sin(v * Math.PI) ** 2 * (1 + 0.36 * Math.cos(Math.PI * v));
  const pitch =
    amount *
    (0.09 * (1 - smooth(0, 0.1, u)) -
      0.48 * smooth(stance - 0.13, stance + 0.075, u) +
      0.57 * smooth(0.68, 0.95, u));
  // Heel and toe rotations raise the ankle about the contacting end of the sole.
  const y =
    0.086 * Math.cos(pitch) +
    Math.sin(Math.abs(pitch)) * (pitch < 0 ? 0.162 : 0.061) +
    amount * lift * lerp(0.178, 0.296, run);
  return { fore: fore * amount, y, pitch };
}

function progress(g: Game) {
  const f = clamp(g.exchange / g.exchangeDuration);
  return g.car ? 1 - f : f;
}

export function doorOpen(g: Game) {
  const u = progress(g);
  return smooth(0.08, 0.41, u) * (1 - smooth(0.73, 1, u));
}

// Move around the nearest end of the car on approach. Keep the hips behind
// the swinging panel until the door opens, then dip under the roof.
function exchange(g: Game, q: Point, body: Object3D, parts: Parts) {
  const c = g.cars[g.lastCar],
    s = g.side,
    u = progress(g),
    cos = Math.cos(c.yaw),
    sin = Math.sin(c.yaw);
  const from = g.car ? g.exchangePoint : q;
  const dx = from.x - c.x,
    dz = from.z - c.z;
  const x = (dx * cos + dz * sin) * s,
    z = dz * cos - dx * sin;
  const around = Math.abs(z) > 2.2 && x < 1.26;
  const over = smooth(0, around ? 0.24 : 0.43, u),
    along = smooth(around ? 0.2 : 0, 0.44, u);
  const sit = smooth(0.42, 0.835, u),
    duck = smooth(0.3, 0.61, u);
  const lateral = s * lerp(lerp(x, 1.43, over), 0.4, sit);
  const back = lerp(lerp(z, 0.36, along), 0.056, sit);
  body.position.set(
    c.x + lateral * cos - back * sin,
    -0.02 - 0.493 * sit - 0.065 * duck,
    c.z + lateral * sin + back * cos,
  );
  body.rotation.set(0, -c.yaw + s * 0.85 * Math.sin(u * Math.PI), 0);
  body.visible = u < 0.765;
  parts.torso.rotation.set(-0.035 - 0.78 * duck, 0, s * duck * 0.4);
  parts.head.rotation.set(-0.16 * duck, s * 0.31 * Math.sin(u * Math.PI), 0);
  const approach = clamp(u / 0.44);
  const stretch = clamp(Math.hypot(x - 1.43, z - 0.36) / 1.6);
  for (const j of [-1, 1]) {
    const step = smooth(j === s ? 0.44 : 0.335, 0.77, u);
    const swing = Math.sin(approach * tau) * j * s * stretch;
    // Stagger crossing the sill. Solve relative to the moving pelvis so
    // lowering into the seat does not drag the boots through the road.
    const ankle =
      0.086 +
      0.12 * Math.max(0, swing) +
      0.19 * Math.sin(Math.PI * step) +
      0.044 * step;
    const walk = legAngles(
      lerp(0.25 * swing, 0.49, step),
      body.position.y + 0.88 - ankle,
    );
    parts["leg" + j].rotation.set(walk.thigh, 0, 0);
    parts["calf" + j].rotation.x = walk.shin;
    parts["boot" + j].rotation.x = -walk.thigh - walk.shin;
    parts["arm" + j].rotation.set(
      0.16 + 0.79 * smooth(0.05, 0.41, u) - swing * 0.5,
      0,
      j * (j === s ? 0.12 : 0.26),
    );
    parts["hand" + j].rotation.x = 0.41 + 0.25 * sit;
  }
}

export function pose(
  g: Game,
  i: number,
  q: Point,
  body: Object3D,
  parts: Parts,
  blend: number,
  dt: number,
  mix: number,
) {
  const n = g.people[i - 1],
    time = g.time;
  if (!i && !parts.boot1) attachAnkles(parts);
  if (!i && g.exchange > 0) {
    exchange(g, q, body, parts);
    return;
  }
  const speed = i ? (n.moving ? clamp(n.pace * 0.51, 0.55, 0.85) : 0) : blend;
  const run = i ? 0 : smooth(4.1, 6.8, g.pace);
  const phase = i
    ? time * (5.4 + n.pace) + i
    : g.stride - (((1 - mix) * g.pace) / 60) * lerp(3.05, 2.48, run);
  const cycle = phase / tau - Math.floor(phase / tau);
  const left = stepTarget((cycle + 0.5) % 1, run, speed);
  const right = stepTarget(cycle, run, speed);
  const pulse = Math.sin(time * 2.37 + i * 2.3),
    sway = Math.sin(phase + 0.37) * speed;
  const dancing = i && n.state === "dancing",
    beat = Math.sin(time * 5 + i);
  const yaw = i ? n.yaw : g.heading;
  const support =
    (1 - speed) * Math.sin(time * 0.92 + i) * 0.008 + sway * 0.018;
  const ceiling = (t: typeof left) =>
    t.y + Math.sqrt((upper + lower - 0.003) ** 2 - t.fore * t.fore) - 0.88;
  const hip = Math.min(
    -0.012 - speed * (0.034 + 0.048 * (0.5 + 0.5 * Math.cos(2 * phase - 0.2))),
    ceiling(left),
    ceiling(right),
  );
  body.position.set(
    q.x + support * Math.cos(yaw),
    hip + (dancing ? 0.11 * Math.abs(beat) : 0),
    q.z + support * Math.sin(yaw),
  );
  body.rotation.set(0, -yaw, 0);
  const aim = !i && g.effect > 0,
    reach = !i && g.action > 0 ? Math.sin(Math.PI * clamp(g.action / 0.5)) : 0;
  const lean =
    speed * (0.115 + 0.12 * run) +
    reach * 0.18 +
    (i && n.task === "folding" ? 0.19 + 0.126 * pulse : 0);
  parts.torso.rotation.set(
    -lean + 0.013 * pulse,
    0.14 * sway + (dancing ? 0.18 * beat : 0),
    0.023 * sway + 0.016 * pulse,
  );
  parts.head.rotation.set(
    0.68 * lean - 0.012 * pulse,
    i
      ? 0.24 * Math.sin(time + i)
      : clamp(angle(g.heading - g.yaw), -0.58, 0.58) - 0.12 * sway,
    -0.015 * sway,
  );
  for (const j of [-1, 1]) {
    const target = j === 1 ? right : left;
    const { thigh, shin } = legAngles(target.fore, 0.88 + hip - target.y);
    parts["leg" + j].rotation.set(thigh, 0, 0);
    parts["calf" + j].rotation.x = shin;
    if (!i) parts["boot" + j].rotation.x = target.pitch - thigh - shin;
    const swing = -j * speed * Math.cos(phase - 1.09);
    let arm = -0.055 + 0.62 * swing - 0.12 * speed,
      elbow = 0.24 + speed * (0.625 + 0.44 * run) + 0.19 * swing;
    if (
      i &&
      (dancing ||
        n.state === "dazed" ||
        n.state === "engaging" ||
        n.task === "delivery" ||
        n.task === "folding")
    ) {
      arm = dancing ? 2.32 + 0.48 * pulse : 1 + 0.1 * pulse;
      elbow = 0.54;
    }
    if (!i && j === 1) {
      const a = aim ? 1 : reach;
      arm = lerp(arm, 1.52, a);
      elbow = lerp(elbow, 0.24, a);
    }
    const shoulder = parts["arm" + j];
    shoulder.rotation.set(
      lerp(shoulder.rotation.x, arm, 1 - Math.exp(-28 * dt)),
      0,
      j * (0.08 + 0.043 * speed + 0.015 * pulse),
    );
    parts["hand" + j].rotation.x = elbow;
  }
}
