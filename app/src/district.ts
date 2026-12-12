import { dist, pt, ray, type Point } from "./map.ts";

export const landmarks = [
  { name: "Mercer Auto", ...pt(-56, 60) },
  { name: "Night Market", ...pt(-30, 104) },
  { name: "Ferry Terminal", ...pt(48, 153) },
  { name: "Meridian Club", ...pt(-4, 1) },
  { name: "Clean Data", ...pt(4, -84) },
  { name: "Pier 04", ...pt(26, -122) },
];
export const circuit = [
  { name: "South Bend", ...pt(-60, 188) },
  { name: "Harbor Wall", ...pt(52, 188) },
  landmarks[2],
  landmarks[5],
  landmarks[3],
  landmarks[1],
  landmarks[0],
];
export function clock(seconds: number) {
  const n = Math.floor(seconds * 10);
  return (
    Math.floor(n / 600) +
    ":" +
    String(Math.floor(n / 10) % 60).padStart(2, "0") +
    "." +
    (n % 10)
  );
}

// Roads meet at these points. Candidate legs must be in a shared street
// corridor and clear of buildings, so the route never cuts across a block.
export const streets = [
  [0, -122, 52, -122],
  [0, -122, 0, 188],
  [52, -122, 52, 188],
  [-60, 20, -60, 188],
  ...[20, 100, 188].map((z) => [-60, z, 52, z]),
];
const junctions = [
  pt(0, -122),
  pt(52, -122),
  // Exit the narrow pocket between the barrier and the seawall.
  pt(52, -52),
  pt(52, -41),
  ...[20, 100, 188].flatMap((z) => [-60, 0, 52].map((x) => pt(x, z))),
];
function link(a: Point, b: Point) {
  const same = streets.some(
    ([x, z, u, v]) =>
      a.x >= x - 8 &&
      a.x <= u + 8 &&
      a.z >= z - 9 &&
      a.z <= v + 8 &&
      b.x >= x - 8 &&
      b.x <= u + 8 &&
      b.z >= z - 9 &&
      b.z <= v + 8,
  );
  return same && ray(a, b, "port") === 1 ? dist(a, b) : Infinity;
}
const weights = junctions.map((a) => junctions.map((b) => link(a, b)));
export function navigate(from: Point, to: Point): Point[] {
  if (Number.isFinite(link(from, to))) return [to];
  const cost = junctions.map((j) => link(from, j)),
    via = cost.map(() => -1),
    seen = new Set<number>();
  let end = -1,
    best = Infinity;
  while (seen.size < cost.length) {
    let i = -1;
    for (let k = 0; k < cost.length; k++)
      if (!seen.has(k) && cost[k] < (i < 0 ? best : cost[i])) i = k;
    if (i === -1) break;
    seen.add(i);
    const candidate = cost[i] + link(junctions[i], to);
    if (candidate < best) {
      best = candidate;
      end = i;
    }
    weights[i].forEach((d, k) => {
      if (cost[i] + d < cost[k]) {
        cost[k] = cost[i] + d;
        via[k] = i;
      }
    });
  }
  const path = [to];
  while (end !== -1) {
    if (dist(junctions[end], path[0]) > 0.1) path.unshift(junctions[end]);
    end = via[end];
  }
  return path;
}

export class Cruise {
  pin: number | null = null;
  leg = -1;
  time = 0;
  best = 0;
  get running() {
    return this.leg >= 0;
  }
  get destination() {
    return this.running
      ? circuit[this.leg]
      : this.pin === null
        ? undefined
        : landmarks[this.pin];
  }
  get objective() {
    return this.running
      ? "Night run  " +
          (this.leg + 1) +
          " / " +
          circuit.length +
          "  •  " +
          this.destination!.name
      : this.destination
        ? "Drive to " + this.destination.name
        : "Explore the district  •  M to set a route";
  }
  setRoute(i: number | null) {
    this.leg = -1;
    this.pin = i;
    this.time = 0;
  }
  advance(p: Point, driving: boolean, dt: number) {
    if (this.running) this.time += dt;
    const target = this.destination;
    if (
      !target ||
      (!driving && this.running) ||
      dist(p, target) > (driving ? 8 : 3)
    )
      return;
    if (!this.running) {
      this.pin = null;
      return target.name;
    }
    if (++this.leg < circuit.length)
      return target.name + "  •  Next up, " + this.destination!.name;
    this.leg = -1;
    const record = !this.best || this.time < this.best;
    if (record) this.best = this.time;
    return (record ? "New best  •  " : "Night run  •  ") + clock(this.time);
  }
}
