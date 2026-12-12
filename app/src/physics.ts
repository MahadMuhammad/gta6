import R from "@dimforge/rapier3d-compat";
import { walls, type Zone, type Point, pt, offset, clamp } from "./map.ts";
export class Motion {
  world = new R.World({ x: 0, y: 0, z: 0 });
  controller = this.world.createCharacterController(0.015);
  body = this.world.createCollider(R.ColliderDesc.capsule(0.48, 0.34));
  constructor(zone: Zone) {
    for (const b of walls[zone])
      this.world.createCollider(
        R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setTranslation(
          b.x,
          b.h / 2,
          b.z,
        ),
      );
    this.world.step();
  }
  walk(p: Point, x: number, z: number) {
    this.body.setTranslation({ x: p.x, y: 0.85, z: p.z });
    this.controller.computeColliderMovement(this.body, { x, y: 0, z });
    const v = this.controller.computedMovement();
    return pt(p.x + v.x, p.z + v.z);
  }
}
export const vehicle = (x: number, z: number, yaw = 0) => ({
  x,
  z,
  yaw,
  previousYaw: yaw,
  speed: 0,
  steering: 0,
  health: 100,
  impact: 0,
});
export type Vehicle = ReturnType<typeof vehicle>;
// Test player, parked car and curb clearance against the same coupe footprint.
const halfWidth = 1.02,
  halfLength = 2.37;
export function occupied(p: Point, car: Vehicle, margin = 0.24) {
  const x = p.x - car.x,
    z = p.z - car.z;
  const co = Math.cos(car.yaw),
    si = Math.sin(car.yaw);
  return (
    Math.abs(x * co + z * si) < halfWidth + margin &&
    Math.abs(x * si - z * co) < halfLength + margin
  );
}

// Separating axes of two oriented rectangles. Return the shallowest contact
// normal, allowing a glancing impact to slide instead of locking both axes.
function contact(p: Point, yaw: number, obstacles: Vehicle[], self?: Point) {
  const co = Math.cos(yaw),
    si = Math.sin(yaw);
  function against(other: Point, w: number, d: number, angle: number) {
    const dx = p.x - other.x,
      dz = p.z - other.z;
    // Walls are axis aligned. Avoid testing every long facade on each wheel turn.
    if (
      Math.abs(dx) > (angle ? w + d : w) + 3 ||
      Math.abs(dz) > (angle ? w + d : d) + 3
    )
      return;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    let depth = Infinity,
      normal;
    for (const [x, z] of [
      [co, si],
      [-si, co],
      [c, s],
      [-s, c],
    ]) {
      const projection = dx * x + dz * z;
      const overlap =
        halfWidth * Math.abs(co * x + si * z) +
        halfLength * Math.abs(co * z - si * x) +
        w * Math.abs(c * x + s * z) +
        d * Math.abs(c * z - s * x) -
        Math.abs(projection);
      if (overlap <= 0) return;
      if (overlap < depth) {
        depth = overlap;
        normal = {
          x: projection < 0 ? -x : x,
          z: projection < 0 ? -z : z,
          depth,
        };
      }
    }
    return normal;
  }
  for (const wall of walls.port) {
    const n = against(wall, wall.w / 2, wall.d / 2, 0);
    if (n) return n;
  }
  for (const car of obstacles) {
    if (car === self) continue;
    const n = against(car, halfWidth, halfLength, car.yaw);
    if (n) return n;
  }
}
export function fits(p: Point, yaw: number, obstacles: Vehicle[] = []) {
  return !contact(p, yaw, obstacles, p);
}
// Rotating about the centre would swing the bumper through a close wall.
// When steering away, pivot about that bumper instead. Never grant movement
// through another obstacle or slide an already embedded vehicle across one.
export function steer(c: Vehicle, yaw: number, obstacles: Vehicle[]) {
  const hit = contact(c, yaw, obstacles, c);
  if (hit) {
    const outward = c.speed * (Math.sin(yaw) * hit.x - Math.cos(yaw) * hit.z);
    if (outward <= 0 || hit.depth > 0.1 || !fits(c, c.yaw, obstacles)) return;
    const correction = hit.depth + 0.0001;
    const centre = pt(c.x + hit.x * correction, c.z + hit.z * correction);
    if (
      contact(centre, yaw, obstacles, c) ||
      contact(centre, c.yaw, obstacles, c)
    )
      return;
    Object.assign(c, centre);
  }
  c.yaw = yaw;
}
export function drive(
  c: Vehicle,
  dt: number,
  gas: number,
  turn: number,
  brake: boolean,
  obstacles: Vehicle[] = [],
) {
  c.previousYaw = c.yaw;
  // The service brake takes priority even if the throttle is still held.
  const drag = brake ? 30 : gas * c.speed < 0 ? 17.5 : gas ? 0 : 4;
  c.speed = clamp(
    c.speed +
      (brake ? 0 : gas * dt * 12.5) -
      Math.sign(c.speed) * Math.min(Math.abs(c.speed), drag * dt),
    -8,
    24,
  );
  // Ramp keyboard taps to full lock over 120 ms. Centre as soon as the
  // key is released so brief lane adjustments do not keep pulling sideways.
  if (!turn || !c.speed || c.steering * turn < 0) c.steering = 0;
  if (turn && c.speed) {
    c.steering = clamp(c.steering + (turn * dt) / 0.12, -1, 1);
    const yaw =
      c.yaw +
      c.steering *
        dt *
        clamp(c.speed / 3, -1, 1) *
        (2.15 - 0.028 * Math.abs(c.speed));
    steer(c, yaw, obstacles);
  }
  const p = offset(c, c.speed * dt, c.yaw);
  c.impact = Math.max(0, c.impact - dt);
  const normal = contact(p, c.yaw, obstacles, c);
  if (!normal) {
    Object.assign(c, p);
    return;
  }
  const inward = (p.x - c.x) * normal.x + (p.z - c.z) * normal.z;
  const impact = Math.abs(inward) / dt;
  if (impact > 6 && !c.impact) {
    c.health = Math.max(0, c.health - Math.round(impact * 1.65));
    c.impact = 0.5;
  }
  const slide = pt(p.x - normal.x * inward, p.z - normal.z * inward);
  if (
    impact < Math.abs(c.speed) * 0.6 &&
    !contact(slide, c.yaw, obstacles, c)
  ) {
    Object.assign(c, slide);
    // Scale scrub by the share of speed lost into the wall. A shallow
    // scrape should retain momentum; a sharper angle still slows the car.
    c.speed -= Math.sign(c.speed) * impact * 5 * dt;
  } else {
    c.speed = impact > 2 ? c.speed * -0.16 : 0;
  }
}
