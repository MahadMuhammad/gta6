import assert from "node:assert/strict";
import test from "node:test";
import { run } from "./run.mjs";
import { Game } from "../src/game.ts";
import { fresh, decode, reward } from "../src/save.ts";
import { actor, bump, perceive, waypoint } from "../src/people.ts";
import { pt } from "../src/map.ts";
import { stages } from "../src/data.ts";
for (let quiet of [true, false])
  test(
    "drive, " +
      (quiet ? "badge" : "loading") +
      ", two fights, pursuit, release",
    () => {
      const g = run(quiet);
      assert.deepEqual(g.log.reverse(), stages.slice(1));
      assert.equal(g.save.quiet, quiet);
      assert.equal(g.save.forgive, quiet);
      assert.equal(g.earned, 1000000);
      assert.equal(reward(decode(JSON.stringify(g.save))), 0);
    },
  );
test("checkpoints replace actors, dialogue and transient state", () => {
  for (let check of ["ENTRY", "TRANSFER", "ESCAPE", "CLUB_ENCOUNTER"]) {
    const g = new Game();
    g.start({ ...fresh(), check });
    const ids = g.people.map((n) => n.id),
      lines = g.lines.map((l) => l.id);
    for (let i = 0; i < 2; i++) {
      g.failed = "test";
      g.restore();
      assert.deepEqual(
        g.people.map((n) => n.id),
        ids,
      );
      assert.deepEqual(
        g.lines.map((l) => l.id),
        lines,
      );
      assert.equal(g.failed, "");
    }
  }
});
test("power gates progress, death holds state, no completion with guards", () => {
  const g = new Game();
  g.start({ ...fresh(), check: "TRANSFER" });
  g.interact();
  assert.equal(g.progress, 0);
  for (let i = 0; i < 1800; i++) g.updateMission(1 / 60);
  assert.equal(g.progress, 0.5);
  g.interact();
  assert.equal(g.power, false);
  g.power = true;
  for (let i = 0; i < 1800; i++) g.updateMission(1 / 60);
  assert.equal(g.progress, 1);
  assert.equal(g.stage, "TRANSFER");
  g.hp = 0;
  g.tick(0.016);
  let age = g.age;
  g.tick(0.016);
  assert.equal(g.age, age);
});
test("visibility, noise, forgetting, repeated contact and blocked routes", () => {
  let n = actor("a", -5, 1, "patrol", 0);
  perceive(n, pt(-5, 0), "lab", null, 0.1);
  assert.equal(n.seen, true);
  perceive(n, pt(-5, -9), "lab", null, 0.1);
  assert.equal(n.seen, false);
  assert.deepEqual(n.last, pt(-5, 0));
  perceive(n, pt(-5, -9), "lab", pt(-5, -9), 6);
  assert.equal(n.last, null);
  perceive(n, pt(-5, -9), "lab", pt(-5, 2), 0.1);
  assert.equal(n.belief, "sound");
  bump(n, 0.3);
  assert.equal(n.state, "noticing");
  bump(n, 2);
  bump(n, 0.4);
  assert.equal(n.state, "avoiding");
  assert.deepEqual(waypoint(n, pt(-5, -4), "lab"), n);
});
test("bad saves rejected and absent save initializes", () => {
  for (let s of [
    "bad",
    "{}",
    JSON.stringify({ ...fresh(), v: 2 }),
    JSON.stringify({ ...fresh(), check: "COMPLETE" }),
  ])
    assert.throws(() => decode(s));
  assert.deepEqual(decode(null), fresh());
});
test("abandoned car, replacement, damage and recovery", () => {
  const g = new Game();
  g.start({ ...fresh(), check: "ESCAPE" });
  g.interact();
  assert.equal(g.seat, 0);
  g.car.health = 0;
  g.tick(0.017);
  assert.equal(g.prompt, "Exit vehicle");
  g.interact();
  assert.equal(g.seat, -1);
  g.p = pt(-2, -90);
  g.interact();
  assert.equal(g.seat, 1);
  g.car.z = -128.5;
  g.car.speed = 21;
  g.keys.add("KeyW");
  g.tick(1 / 60);
  assert.ok(g.car.health < 100);
  g.car.health = 0;
  g.tick(0.017);
  assert.ok(g.failed);
  g.restore();
  assert.equal(g.cars[0].health, 100);
  assert.equal(g.cars[1].health, 100);
});
test("bad terminal choices, missing audio and optional help", () => {
  const g = new Game();
  g.start();
  assert.ok(g.lines[0].subtitle);
  assert.equal(g.lines[0].audio, null);
  g.p = pt(-5, 1.6);
  g.interact();
  assert.equal(g.save.helped, true);
  g.enterLaundry();
  g.p = pt(-4, -5);
  g.interact();
  g.choose(2);
  assert.equal(g.panel, "badge");
  assert.equal(g.answer, 0);
  for (let i of [0, 2, 1]) g.choose(i);
  g.p = pt(0, 6);
  g.interact();
  g.choose(0);
  assert.equal(g.answer, 0);
  for (let i of [1, 0, 2, 0, 1]) g.choose(i);
  assert.equal(g.panel, "files");
  assert.equal(g.stage, "ENTRY");
});
test("debug path cannot deposit a reward", () => {
  let g = new Game();
  g.debug = true;
  let writes = 0;
  g.store = () => writes++;
  g.stageTo("REWARD");
  g.interact();
  assert.equal(writes, 0);
  assert.equal(g.save.paid, false);
});
