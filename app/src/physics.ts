import R from "@dimforge/rapier3d-compat";
import {
  walls,
  type Zone,
  type Point,
  pt,
  clear,
  offset,
  clamp,
} from "./map.ts";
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
  speed: 0,
  health: 100,
  impact: 0,
});
export type Vehicle = ReturnType<typeof vehicle>;
export function fits(p: Point, yaw: number) {
  return [-1.28, 0, 1.28].every((d) => clear(offset(p, d, yaw), "port", 1.06));
}
export function drive(
  c: Vehicle,
  dt: number,
  gas: number,
  turn: number,
  brake: boolean,
) {
  const drag = brake ? 28 : gas * c.speed < 0 ? 18 : gas ? 0 : 4;
  c.speed = clamp(
    c.speed +
      gas * dt * 9 -
      Math.sign(c.speed) * Math.min(Math.abs(c.speed), drag * dt),
    -8,
    21,
  );
  const yaw =
    c.yaw +
    turn * dt * clamp(c.speed / 3, -1, 1) * (2.15 - 0.028 * Math.abs(c.speed));
  if (fits(c, yaw)) c.yaw = yaw;
  const p = offset(c, c.speed * dt, c.yaw);
  c.impact = Math.max(0, c.impact - dt);
  if (fits(p, c.yaw)) Object.assign(c, p);
  else {
    if (Math.abs(c.speed) > 6 && !c.impact) {
      c.health = Math.max(0, c.health - Math.round(Math.abs(c.speed) * 1.65));
      c.impact = 0.5;
    }
    c.speed *= -0.22;
  }
}
