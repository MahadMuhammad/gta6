import { streetColliders } from "./street-layout.ts";
export type Point = { x: number; z: number };
export type Wall = Point & { w: number; d: number; h: number };
export type Zone = "port" | "laundry" | "lab" | "club";
export const pt = (x: number, z: number) => ({ x, z });
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (n: number, l = 0, h = 1) => Math.max(l, Math.min(n, h));
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const toward = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z);
export const offset = (a: Point, r: number, yaw: number) =>
  pt(a.x + r * Math.sin(yaw), a.z - r * Math.cos(yaw));
export const wall = (x: number, z: number, w: number, d: number, h = 6) => ({
  x,
  z,
  w,
  d,
  h,
});
const bounds = (x: number, z: number) => [
  wall(0, -z - 0.5, x * 2, 1),
  wall(0, z + 0.5, x * 2, 1),
  wall(x + 0.5, 0, 1, z * 2),
  wall(-x - 0.5, 0, 1, z * 2),
];
export const walls: Record<Zone, Wall[]> = {
  port: [
    wall(-10, -60.5, 4, 145, 22),
    wall(62, 32.5, 4, 331, 2),
    wall(26, -133, 76, 4, 9),
    wall(-4, 198, 132, 4, 12),
    wall(26, -51.5, 36, 127, 16),
    wall(58, -46, 4, 2, 1.5),
    ...streetColliders,
    wall(-70, 104, 4, 188, 12),
    wall(-38, 10, 60, 4, 12),
    wall(-30, 60, 44, 64, 12),
    wall(26, 60, 36, 64, 9),
    wall(-30, 144, 44, 72, 8),
    wall(26, 144, 36, 72, 12),
  ],
  laundry: [...bounds(9, 8), wall(0, -6, 5, 2, 2.5), wall(0, 0, 3, 4, 1.2)],
  lab: [
    ...bounds(12, 14),
    wall(0, 4, 3, 1.6, 1.45),
    wall(-10, -10, 2, 3, 2),
    ...[-1, 1].flatMap((s) => [
      wall(s * 5, -4, 2, 6, 3),
      wall(s * 6, 6, 3, 2, 1.6),
      wall(s * 9, 1, 2, 3, 3),
    ]),
  ],
  club: [
    ...bounds(12, 14),
    wall(0, -11, 8, 2, 1.4),
    wall(-9, 2, 3, 6, 1.5),
    wall(8, -4, 3, 5, 1.8),
    wall(2, 3, 4, 2, 1.55),
    wall(-4, -4, 3, 2, 1.5),
  ],
};
export const places = {
  club: pt(-7, 1),
  laundry: pt(7, -84),
  badge: pt(-4, -6),
  loading: pt(5, -6),
  desk: pt(0, 6),
  power: pt(-8, -10),
  party: pt(-7, 4),
  cash: pt(0, -9),
  miles: pt(0, 6),
};
export const route = [
  pt(0, -122),
  pt(52, -122),
  pt(52, -54),
  pt(52, 20),
  pt(0, 20),
  places.club,
];
export const southRoute = [
  ...route.slice(0, 4),
  pt(52, 188),
  pt(-60, 188),
  pt(-60, 60),
  pt(-60, 20),
  ...route.slice(4),
];
export function clear(p: Point, zone: Zone, r = 0.34) {
  return !walls[zone].some(
    (b) =>
      Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.d / 2 + r,
  );
}
// Segment against expanded rectangles, also used for camera boom shortening.
export function ray(a: Point, b: Point, zone: Zone, r = 0) {
  let hit = 1;

  const dx = b.x - a.x,
    dz = b.z - a.z;
  for (const o of walls[zone]) {
    const halfX = o.w * 0.5 + r,
      halfZ = o.d * 0.5 + r,
      x = o.x - a.x,
      z = o.z - a.z;
    if (
      Math.abs(x) > halfX + Math.abs(dx) * hit ||
      Math.abs(z) > halfZ + Math.abs(dz) * hit
    )
      continue;
    let lo = 0,
      hi = hit;
    if (dx) {
      const t = x / dx,
        d = halfX / Math.abs(dx);
      lo = Math.max(lo, t - d);
      hi = Math.min(hi, t + d);
      if (lo > hi) continue;
    }
    if (dz) {
      const t = z / dz,
        d = halfZ / Math.abs(dz);
      lo = Math.max(lo, t - d);
      hi = Math.min(hi, t + d);
    }
    if (lo <= hi) hit = lo;
  }
  return hit;
}
