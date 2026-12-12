import {
  type Point,
  type Zone,
  pt,
  dist,
  clear,
  ray,
  toward,
  offset,
} from "./map.ts";
export function actor(
  id: string,
  x: number,
  z: number,
  task: string,
  index: number,
) {
  return {
    id,
    x,
    z,
    task,
    home: pt(x, z),
    index,
    yaw: 0,
    state: task,
    temper: index % 3,
    belief: "none",
    memory: 0,
    last: null as null | Point,
    notice: 0,
    bumps: 0,
    touch: false,
    pace: 1 + (index % 4) * 0.11,
    think: index * 0.014,
    cd: 0,
    moving: false,
    target: pt(x, z),
    hp: 3,
    guard: task === "patrol",
    seen: false,
    stuck: 0,
  };
}
export type Person = ReturnType<typeof actor>;
export function crowd(zone: Zone) {
  const data: Record<Zone, [string, number, number, string][]> = {
    port: [
      ["Valet", -5.6, 2.8, "working"],
      ["Jo", -5, 1.6, "delivery"],
      ["Ishan", -6.6, -2, "waiting"],
      ["Mia", 5, -7, "strolling"],
      ["Sol", 5, 6, "strolling"],
      ["Jules", -6, -13, "strolling"],
      ["Kai", -5, -34, "strolling"],
      ["Hana", 5, -80, "working"],
      ["Lee", -5, -93, "strolling"],
      ["Oli", 4, -61, "strolling"],
      ["Fran", -54, 55, "working"],
      ["Ash", -65, 68, "strolling"],
      ["Wren", -24, 105, "delivery"],
      ["Cam", -22, 105, "waiting"],
      ["Dan", -6, 133, "strolling"],
      ["Ali", 46, 150, "working"],
      ["Toni", 57, 156, "strolling"],
      ["Gil", 55, 64, "strolling"],
    ],
    laundry: [
      ["Dani", -6, 0, "folding"],
      ["Pat", 6, -3, "sorting"],
    ],
    lab: [],
    club: [
      ["Miles", 0, 5, "waiting"],
      ["Jai", 5, 1, "dancing"],
      ["Bo", 6, 2, "dancing"],
      ["Mel", -2, -1, "dancing"],
      ["Jo", -6, 7, "working"],
      ["Alex", -5, -1, "dancing"],
    ],
  };
  return data[zone].map(([id, x, z, task], i) => actor(id, x, z, task, i));
}
export const copy = (p: Point) => pt(p.x, p.z);
export function perceive(
  n: Person,
  p: Point,
  zone: Zone,
  noise: Point | null,
  dt: number,
) {
  const d = dist(p, n);
  n.memory = Math.max(0, n.memory - dt);
  n.seen =
    d < (n.guard ? 21 : 9) &&
    ray(n, p, zone) === 1 &&
    (d < 3 || Math.cos(toward(n, p) - n.yaw) > (n.guard ? -0.26 : -0.05));
  if (n.seen) {
    n.belief = "seen";
    n.last = copy(p);
    n.memory = n.guard ? 5 : 3;
  } else if (noise && dist(n, noise) < (ray(n, noise, zone) < 1 ? 4 : 14)) {
    n.last = copy(noise);
    n.belief = "sound";
    n.memory = 2.5;
  } else if (!n.memory) {
    n.last = null;
    n.belief = "none";
  } else if (n.belief === "seen") n.belief = "lost";
}
export function bump(n: Person, d: number) {
  if (d > 0.99) n.touch = false;
  if (d > 0.7 || n.touch) return;
  n.touch = true;
  n.bumps++;
  n.state =
    n.bumps === 1 ? "noticing" : n.temper === 1 ? "reporting" : "avoiding";
  n.cd = 2.2;
  return n.bumps === 1
    ? ["Hey, easy.", "Watch the parcel!", "Bit close, Rae."][n.temper]
    : n.temper === 1
      ? "Calling the manager."
      : "Okay, I’m moving!";
}
// Visibility graph around cover. Use a small finite search, retry a blocked goal later.
export function waypoint(a: Point, b: Point, zone: Zone) {
  if (ray(a, b, zone, 0.29) === 1) return b;
  if (!clear(b, zone, 0.26)) return a;
  const nodes: Point[] = [a, b];
  for (let w of walls[zone].slice(4)) {
    // Street walkers only make short trips. Distant lamp posts and palms
    // cannot change the route around the next obstacle.
    if (
      zone === "port" &&
      (Math.abs(w.x - (a.x + b.x) * 0.5) >
        (Math.abs(a.x - b.x) + w.w) * 0.5 + 2 ||
        Math.abs(w.z - (a.z + b.z) * 0.5) >
          (Math.abs(a.z - b.z) + w.d) * 0.5 + 2)
    )
      continue;
    for (let dx of [-1, 1])
      for (let dz of [-1, 1]) {
        const p = pt(w.x + dx * (w.w / 2 + 0.52), w.z + dz * (w.d / 2 + 0.52));
        if (clear(p, zone, 0.31)) nodes.push(p);
      }
  }
  const seen = new Set<number>(),
    cost = nodes.map(() => Infinity),
    first = nodes.map(() => -1);
  cost[0] = 0;
  while (seen.size < nodes.length) {
    let u = -1,
      min = Infinity;
    cost.forEach((c, i) => {
      if (!seen.has(i) && c < min) {
        min = c;
        u = i;
      }
    });
    if (u < 0) return a;
    if (u === 1) return nodes[first[u]];
    seen.add(u);
    nodes.forEach((p, i) => {
      let next = min + dist(nodes[u], p);
      if (
        !seen.has(i) &&
        next < cost[i] &&
        ray(nodes[u], p, zone, 0.26) === 1
      ) {
        cost[i] = next;
        first[i] = u ? first[u] : i;
      }
    });
  }
  return a;
}
import { walls, angle, clamp } from "./map.ts";
export function walk(
  n: Person,
  goal: Point,
  others: Person[],
  zone: Zone,
  dt: number,
  speed: number,
) {
  if (dist(n, goal) < 0.27) {
    n.moving = false;
    return;
  }
  if (n.think <= 0 || (!n.stuck && dist(n, n.target) < 0.12))
    n.target = copy(waypoint(n, goal, zone));
  let dest = offset(n, speed * dt, toward(n, n.target));
  for (let other of others) {
    if (other === n || !other.hp) continue;
    let gap = dist(n, other);
    if (gap < 0.67)
      dest = offset(dest, dt * (0.67 - gap) * 4, toward(other, n) + 0.32);
  }
  if (dist(n, n.target) < 0.01 || !clear(dest, zone, 0.24)) {
    n.stuck += dt;
    n.moving = false;
    if (n.stuck > 1) {
      n.target = copy(n.home);
      n.stuck = 0;
      n.memory = 0;
      n.last = null;
    }
    return;
  }
  n.moving = true;
  n.stuck = 0;
  n.yaw += angle(toward(n, dest) - n.yaw) * clamp(dt * 9);
  Object.assign(n, dest);
}
