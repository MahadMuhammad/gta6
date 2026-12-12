import type { Game } from "./game";
import { walls, type Point, pt } from "./map";
import { markers } from "./guidance";
import { landmarks, streets, navigate } from "./district";

const map = document.createElement("canvas");
map.id = "radar";
map.hidden = true;
map.setAttribute(
  "aria-label",
  "North up. White arrow is Rae, mint diamond is the objective, red dots are security. M opens the map.",
);
document.querySelector("#hud")!.after(map);
let next = 0,
  last = "";
const mint = "#59ffe1",
  gold = "#ffd180",
  red = "#ff526b";
export function radar(g: Game, guide: boolean) {
  const key = g.stage + g.zone + g.gate + g.power + g.extended;
  map.hidden =
    !guide || !!g.panel || g.stage === "REVEAL" || g.stage === "REWARD";
  if (map.hidden) {
    next = 0;
    return;
  }
  const now = performance.now();
  if (now < next && last === key) return;
  next = now + 66;
  last = key;
  drawMap(map, g, false);
}
export function drawMap(
  canvas: HTMLCanvasElement,
  g: Game,
  big = true,
  preview?: Point,
) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const port = g.zone === "port";
  const w = big ? 476 : 184,
    h = big ? 540 : 164;
  if (canvas.width !== w * 2 || canvas.height !== h * 2) {
    canvas.width = w * 2;
    canvas.height = h * 2;
  }
  const center = port ? (big ? pt(-4, 32.5) : g.p) : pt(0, 0);
  const scale = port ? (big ? 1.49 : g.car ? 1.49 : 2.27) : big ? 15 : 5.24;
  const X = (x: number) => w / 2 + (x - center.x) * scale,
    Y = (z: number) => h / 2 + (z - center.z) * scale;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.fillStyle = "#081221";
  c.fillRect(0, 0, w, h);
  function path(points: Point[], color: string, width: number) {
    c!.beginPath();
    for (const p of points) c!.lineTo(X(p.x), Y(p.z));
    c!.lineJoin = "round";
    c!.lineWidth = width;
    c!.strokeStyle = color;
    c!.stroke();
  }
  function rect(x: number, z: number, b: number, d: number, color: string) {
    c!.fillStyle = color;
    c!.fillRect(X(x), Y(z), b * scale, d * scale);
  }
  if (port) {
    rect(60, -280, 380, 600, "#0c3445");
    for (let i = -500; i < 650; i += 17) {
      c.strokeStyle = "#6599b01b";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(X(60), i);
      c.lineTo(w, i - 120);
      c.stroke();
    }
    rect(-8, -131, 68, 144, "#354c5f");
    rect(-68, 12, 128, 184, "#354c5f");
    for (const [x, z, u, v] of streets) {
      path([pt(x, z), pt(u, v)], "#536778", 10 * scale);
      c.setLineDash([4, 6]);
      path([pt(x, z), pt(u, v)], "#e5fcff59", 1);
      c.setLineDash([]);
    }
  } else {
    const dx = g.zone === "laundry" ? 9 : 12,
      dz = g.zone === "laundry" ? 8 : 14;
    rect(-dx, -dz, dx * 2, dz * 2, "#41596c");
  }
  for (const b of walls[g.zone]) {
    if (port && (b.w < 1 || b.x > 60)) continue;
    rect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d, "#101e30");
    if (big && b.w > 3 && b.d > 3)
      rect(
        b.x - b.w / 2 + 1.5,
        b.z - b.d / 2 + 1.5,
        b.w - 3,
        b.d - 3,
        "#172a3d",
      );
  }
  const { goal: destination, extra, trail } = markers(g);
  const goal = preview ?? destination;
  const dot = (
    p: Point,
    col: string,
    size: number,
    diamond = false,
    edge = false,
  ) => {
    let x = X(p.x),
      y = Y(p.z);
    if (edge) {
      const factor = Math.max(
        1,
        Math.abs(x - w / 2) / (w / 2 - 10),
        Math.abs(y - h / 2) / (h / 2 - 10),
      );
      x = w / 2 + (x - w / 2) / factor;
      y = h / 2 + (y - h / 2) / factor;
    }
    c.save();
    c.translate(x, y);
    c.fillStyle = col;
    c.strokeStyle = "#031123";
    c.lineWidth = 1.5;
    c.beginPath();
    if (diamond) {
      c.rotate(Math.PI / 4);
      c.rect(-size, -size, size * 2, size * 2);
    } else c.arc(0, 0, size, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  };
  if (port) {
    if (goal) {
      const points = [g.p, ...navigate(g.p, goal), ...(trail?.slice(1) ?? [])];
      if (big && g.stage === "ESCAPE" && !trail && g.gate < g.gateCount) {
        const turn = g.getaway[g.gate];
        points.push(...navigate(goal, turn), ...g.getaway.slice(g.gate + 1));
      }
      path(points, "#052c36", 6);
      path(points, mint, 3.5);
      for (const p of points.slice(2)) dot(p, mint, 3);
    }
    const hits: { i: number; left: number; right: number; y: number }[] = [];
    for (const [i, l] of landmarks.entries()) {
      if (big) {
        const a = i === 0 || i === 1 || i === 3,
          dx = a ? -1 : 1;
        const x = X(l.x),
          y = Y(l.z);
        c.font = "600 14px monospace";
        c.textAlign = a ? "right" : "left";
        const label = l.name.toUpperCase();
        const width = c.measureText(label).width;
        hits.push({
          i,
          left: a ? x - width - 27 : x - 8,
          right: a ? x + 8 : x + width + 27,
          y,
        });
        c.fillStyle = "#071322eb";
        c.fillRect(x + dx * 17 - (a ? width + 8 : 0), y - 11, width + 8, 22);
        c.fillStyle = goal === l ? mint : "#f6dfbd";
        c.fillText(label, x + dx * 21, y + 5);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + dx * 16, y);
        c.strokeStyle = gold;
        c.lineWidth = 1;
        c.stroke();
      }
      dot(l, gold, 3.6, true);
    }
    if (big && g.cruise) {
      const find = (e: MouseEvent) => {
        const x = (e.offsetX * w) / canvas.clientWidth,
          y = (e.offsetY * h) / canvas.clientHeight;
        return hits.find(
          (h) => x >= h.left && x <= h.right && Math.abs(y - h.y) < 12,
        );
      };
      canvas.onmousemove = (e) => {
        canvas.style.cursor = find(e) ? "pointer" : "default";
      };
      canvas.onclick = (e) => {
        const hit = find(e);
        if (hit)
          canvas
            .closest("dialog")
            ?.querySelectorAll("button")
            [hit.i + 1]?.click();
      };
    }
    g.cars.forEach((car, i) => {
      if (i !== g.seat && car.health) dot(car, "#badfff", 4, true);
    });
    if (g.stage === "ESCAPE" && g.memory) dot(g.tail, red, 4);
  }
  if (extra) dot(extra, gold, big ? 7 : 4.5, true);
  if (goal) dot(goal, mint, big ? 7 : 5, true, true);
  for (const n of g.enemies) dot(n, red, big ? 7 : 4.6);
  c.save();
  c.translate(X(g.p.x), Y(g.p.z));
  c.rotate(g.yaw);
  if (big) c.scale(1.45, 1.45);
  c.fillStyle = "white";
  c.strokeStyle = "#031522";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, -9);
  c.lineTo(6, 7);
  c.lineTo(0, 4);
  c.lineTo(-6, 7);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
  c.textAlign = "center";
  c.fillStyle = "#091522ce";
  c.fillRect(w - 26, 4, 22, 22);
  c.fillStyle = mint;
  c.font = "bold 14px monospace";
  c.fillText("N", w - 15, 20);
  if (!big) {
    c.fillStyle = "#091522e6";
    c.fillRect(3, h - 21, 48, 18);
    c.fillStyle = "#ddf3ff";
    c.font = "bold 11px monospace";
    c.fillText("M MAP", 27, h - 8);
  }
}
