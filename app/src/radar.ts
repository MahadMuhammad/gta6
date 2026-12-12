import type { Game } from "./game";
import { walls, type Point, places } from "./map";
import { markers } from "./guidance";

const map = document.createElement("canvas");
map.id = "radar";
map.hidden = true;
map.setAttribute(
  "aria-label",
  "North up. White arrow is Rae, mint diamond is the objective, red dots are security.",
);
document.querySelector("#hud")!.after(map);
const ctx = map.getContext("2d");
let next = 0,
  last = "";
export function radar(g: Game, guide: boolean) {
  const port = g.zone === "port",
    key = g.stage + g.zone + g.gate + g.power;
  map.hidden =
    !guide ||
    !!g.panel ||
    !ctx ||
    g.stage === "REVEAL" ||
    g.stage === "REWARD" ||
    (port && !g.car && g.stage !== "ESCAPE" && g.p.z > 1);
  if (map.hidden || !ctx) {
    next = 0;
    return;
  }
  const now = performance.now();
  if (now < next && last === key) return;
  next = now + 70;
  last = key;
  const w = port ? 98 : 150,
    h = 164;
  if (map.width !== w * 2 || map.height !== h * 2) {
    map.width = w * 2;
    map.height = h * 2;
  }
  const c = ctx,
    s = port ? 0.9 : 5.32;
  c.setTransform(2, 0, 0, 2, w, h);
  c.clearRect(-w / 2, -h / 2, w, h);
  if (port) c.translate(-26 * s, 51.5 * s);
  c.fillStyle = "#395262";
  if (port) c.fillRect(-8 * s, -131 * s, 68 * s, 159 * s);
  else c.fillRect(-12 * s, -14 * s, 24 * s, 28 * s);
  c.fillStyle = "#081322";
  for (const b of walls[g.zone]) {
    if (port && b.w < 1) continue;
    c.fillRect((b.x - b.w / 2) * s, (b.z - b.d / 2) * s, b.w * s, b.d * s);
  }
  function dot(q: Point, color: string, r: number, diamond = false) {
    c.save();
    c.translate(q.x * s, q.z * s);
    c.fillStyle = color;
    c.strokeStyle = "#061121";
    c.lineWidth = 1.2;
    c.beginPath();
    if (diamond) {
      c.rotate(Math.PI / 4);
      c.rect(-r, -r, r * 2, r * 2);
    } else c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
  const mint = "#65ffe7",
    { goal, extra, trail } = markers(g);
  if (trail) {
    c.strokeStyle = mint;
    c.lineWidth = 2;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(g.p.x * s, g.p.z * s);
    for (const p of trail) c.lineTo(p.x * s, p.z * s);
    c.stroke();
    for (const p of trail) dot(p, mint, 2.6);
  } else if (port && g.stage === "APPROACH") dot(places.laundry, mint, 3);
  if (port) {
    g.cars.forEach((car, i) => {
      if (i !== g.seat && car.health) dot(car, "#e1eeff", 2.8, true);
    });
    if (g.stage === "ESCAPE" && g.memory) dot(g.tail, "#ff4962", 3.2);
  }
  if (goal) dot(goal, mint, 4.1, true);
  if (extra) dot(extra, "#ffcb69", 3.8, true);
  for (const enemy of g.enemies) dot(enemy, "#ff4962", 4);
  c.save();
  c.translate(g.p.x * s, g.p.z * s);
  c.rotate(g.yaw);
  c.fillStyle = "white";
  c.strokeStyle = "#081323";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0, -8);
  c.lineTo(5, 6);
  c.lineTo(0, 4);
  c.lineTo(-5, 6);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}
