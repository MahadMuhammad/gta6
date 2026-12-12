import R from "@dimforge/rapier3d-compat";
import { Game } from "../src/game.ts";
await R.init();
export function run(quiet = true) {
  return route(new Game(), quiet);
}
export function route(g, quiet = true, paid = false, south = false) {
  g.start({ ...g.save, check: "BRIEFING", paid });
  function go(s, n) {
    g.keys = new Set(s.split(" ").map((c) => "Key" + c));
    while (n--) g.tick(1 / 60);
  }
  go("A W", 46);
  go("W", 33);
  go("D", 18);
  g.interact();
  go("W", 283);
  go("S", 48);
  g.interact();
  go("D", 103);
  g.interact();
  go(quiet ? "A" : "D", quiet ? 60 : 75);
  go("W", 165);
  g.interact();
  if (quiet) [0, 2, 1].forEach((i) => g.choose(i));
  go("W", 66);
  g.interact();
  [1, 0, 2, 2].forEach((i) => g.choose(i));
  function fight(seconds) {
    for (let i = 0; i < 60 * seconds; i++) {
      g.keys = new Set(["KeyF"]);
      if (!g.target) g.yaw += 0.033;
      g.tick(1 / 60);
    }
  }
  fight(26);
  if (g.power || g.progress !== 0.5)
    throw Error(g.stage + " " + g.panel + " " + JSON.stringify(g.p));
  g.yaw = 0;
  go("A", 54);
  go("W", 248);
  go("A", 61);
  g.interact();
  fight(30);
  if (g.stage !== "REVEAL")
    throw Error(JSON.stringify([g.p, g.hp, g.progress, g.power, g.enemies]));
  function skip() {
    while (g.lines.length) g.skip();
  }
  skip();
  g.interact();
  g.choose(quiet ? 0 : 1);
  if (g.stage !== "ESCAPE") throw Error(g.stage);
  g.interact();
  if (south) g.toggleRoute();
  const driveTo = (x, z) => driveToward(g, x, z);
  driveTo(1, -122);
  driveTo(51, -122);
  driveTo(52, -54);
  driveTo(52, 20);
  if (south) {
    driveTo(52, 188);
    driveTo(-60, 188);
    driveTo(-60, 60);
    driveTo(-60, 20);
  }
  driveTo(0, 20);
  driveTo(-4, 1);
  g.keys = new Set(["Space"]);
  for (let i = 0; i < 34; i++) g.tick(1 / 60);
  g.interact();
  if (g.gate !== g.gateCount) throw Error("gate " + g.gate);
  for (let i = 0; i < 120 && g.prompt !== "Enter Meridian"; i++) {
    g.yaw = Math.atan2(-7 - g.p.x, g.p.z - 1);
    go("W", 1);
  }
  g.interact();
  go("W", 65);
  skip();
  g.interact();
  skip();
  go("", 169);
  if (g.stage !== "CLUB_ENCOUNTER")
    throw Error(g.stage + " " + g.prompt + " " + JSON.stringify(g.p));
  go("A", 96);
  go("W", 31);
  g.interact();
  if (!g.used) throw Error("party " + JSON.stringify(g.p));
  fight(35);
  if (g.enemies.length)
    throw Error("club " + JSON.stringify([g.hp, g.enemies]));
  g.yaw = 0;
  go("D", 78);
  go("W", 194);
  go("D", 18);
  g.interact();
  skip();
  g.interact();
  if (g.stage !== "COMPLETE")
    throw Error("end " + JSON.stringify([g.stage, g.p, g.hp, g.prompt]));
  return g;
}

export function driveToward(g, x, z) {
  let last = Infinity;
  for (let i = 0; i < 1700; i++) {
    let car = g.car,
      dir = Math.atan2(x - car.x, car.z - z) - car.yaw;
    let d = Math.hypot(car.x - x, car.z - z);
    let diff = Math.atan2(Math.sin(dir), Math.cos(dir));
    g.keys = new Set();
    if (Math.abs(diff) > 0.018) g.keys.add(diff > 0 ? "KeyD" : "KeyA");
    if (car.speed > Math.min(15, d * 1.6)) g.keys.add("Space");
    else g.keys.add("KeyW");
    g.tick(1 / 60);
    if (d < 2 || (d > last && d < 5)) return;
    last = d;
  }
  throw Error("Stuck " + JSON.stringify(g.car));
}
