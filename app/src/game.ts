import { Cruise, landmarks } from "./district.ts";
import { fresh, reward, type Save, type Check } from "./save.ts";
import { actor, perceive, walk, type Person } from "./people.ts";
import { route, southRoute, ray, toward } from "./map.ts";
import { tune } from "./data.ts";

import {
  pt,
  dist,
  places as P,
  offset,
  clear,
  angle,
  clamp,
  type Zone,
  type Point,
} from "./map.ts";
import { Motion, vehicle, drive, fits, steer, occupied } from "./physics.ts";
import { crowd, bump, copy } from "./people.ts";
import { jobs, stages, manifest, type Line, type Stage } from "./data.ts";
export class Game {
  zone: Zone = "port";
  motion = new Motion(this.zone);
  stage: Stage = "BOOT";
  cruise: Cruise | null = null;
  private startedDriving = false;
  private offeredRoute = false;
  private noteOnceForTurn() {
    if (this.offeredRoute) return;
    this.offeredRoute = true;
    this.note("Missed the turn? Press M for the South Quay route");
  }
  startDrive(run = false) {
    const best = this.cruise?.best ?? 0;
    // Keep the saved heist checkpoint isolated from the practice drive.
    this.cruise = null;
    this.start(fresh());
    this.cruise = new Cruise();
    this.cruise.best = best;
    if (run) this.cruise.leg = 0;
    this.lines = [];
    this.stageTo("APPROACH");
    this.cars = [vehicle(-60, 60, Math.PI), vehicle(3, -91)];
    this.seat = this.lastCar = 0;
    this.p = copy(this.cars[0]);
    this.prev = copy(this.p);
    this.yaw = this.heading = Math.PI;
    this.note(
      run
        ? "Night run  •  Pass all seven stops"
        : "M  District map  •  Choose a destination or start a night run",
    );
  }
  p = pt(-3, 7);
  prev = copy(this.p);
  yaw = 0;
  heading = 0;
  pitch = 0.18;
  stride = 0;
  pace = 0;
  cars = [vehicle(-3, 0), vehicle(3, -91)];
  seat = -1;
  get car() {
    return this.cars[this.seat];
  }
  people = crowd(this.zone);
  time = 0;
  age = 0;
  hp = 100;
  failed = "";
  keys = new Set<string>();
  lines: Line[] = [];
  left = 0;
  toast = "";
  ttl = 0;
  log: string[] = [];
  sound = (id: string) => {};
  get door() {
    return this.zone === "port"
      ? clamp(2.7 - Math.abs((this.time % 13) - 3))
      : 0;
  }
  say(trigger: string) {
    if (!this.lines.length) this.left = manifest[trigger][0].duration;
    this.lines.push(...manifest[trigger]);
  }
  skip() {
    this.lines.shift();
    this.left = this.lines[0]?.duration ?? 0;
  }
  note(msg: string) {
    this.toast = msg;
    this.ttl = 2.6;
  }
  stageTo(stage: Stage) {
    this.stage = stage;
    this.age = 0;
    this.log.unshift(stage);
    this.log.length = Math.min(this.log.length, 20);
  }
  moveTo(zone: Zone, p: Point, yaw = 0) {
    if (zone !== this.zone) {
      this.motion.world.free();
      this.motion = new Motion(zone);
    }
    this.zone = zone;
    this.people = crowd(zone);
    this.p = copy(p);
    this.prev = copy(p);
    this.heading = this.yaw = yaw;
    this.pitch = 0.18;
    this.seat = -1;
    this.exchange = 0;
    this.ttl = 0;
    this.pace = 0;
    this.noise = null;
    this.keys.clear();
  }
  save: Save = fresh();
  store = (s: Save) => {};
  debug = false;
  panel = "";
  answer = 0;
  error = "";
  progress = 0;
  power = true;
  outage = false;
  wave = 0;
  cool = 0;
  effect = 0;
  hurt = 0;
  party = 0;
  used = false;
  gate = 0;
  private south = false;
  get getaway() {
    return this.south ? southRoute : route;
  }
  get gateCount() {
    return this.getaway.length - 1;
  }
  get extended() {
    return this.south;
  }
  toggleRoute() {
    if (this.stage !== "ESCAPE" || this.gate >= this.gateCount) return;
    this.south = !this.south;
    this.gate = Math.min(4, this.gate);
    this.note(
      this.south
        ? "South Quay  •  Free repair at Mercer Auto"
        : "Pier Avenue  •  Direct return",
    );
  }
  tail = vehicle(-3, -69);
  memory = 0;
  track = pt(0, -90);
  alert = 0;
  alarm = false;
  noise: Point | null = null;
  action = 0;
  selected = -1;
  exitTime = 0;
  lastStep = 0;
  readonly exchangeDuration = 0.66;
  exchange = 0;
  earned = 0;
  side = 1;
  lastCar = 0;
  exchangePoint = pt(0, 0);
  chasing = false;
  audible = 0;
  get combat() {
    return this.stage === "TRANSFER" || this.stage === "CLUB_ENCOUNTER";
  }
  get enemies() {
    return this.people.filter((n) => n.guard && n.hp > 0);
  }
  // The pursuer is solid only while it is present in this district.
  private get traffic() {
    return this.stage === "ESCAPE" ? [...this.cars, this.tail] : this.cars;
  }
  private get needSpare() {
    return (
      this.zone === "port" &&
      !this.car &&
      !this.cars[this.lastCar].health &&
      this.stage === "ESCAPE" &&
      this.gate < this.gateCount
    );
  }
  get goal(): Point {
    const p = this.p;
    if (this.cruise) return this.cruise.destination ?? p;
    switch (this.stage) {
      case "ENTRY":
        return this.zone === "lab" ? P.desk : P.badge;
      case "TRANSFER":
        return this.power ? P.desk : P.power;
      case "ESCAPE":
        return (this.gate === 0 || this.needSpare) && !this.car
          ? (this.cars
              .filter((c) => c.health)
              .sort((a, b) => dist(p, a) - dist(p, b))[0] ?? route[0])
          : (this.getaway[this.gate] ?? P.club);
      case "HANDOFF":
        return P.miles;
      case "CLUB_ENCOUNTER":
        return P.cash;
      default:
        return !this.startedDriving &&
          this.seat < 0 &&
          this.cars[0].health &&
          dist(p, this.cars[0]) < 12
          ? this.cars[0]
          : P.laundry;
    }
  }
  get job() {
    if (this.car && !this.car.health)
      return this.exitSpot
        ? "Car disabled • E to leave or R to retry"
        : "Blocked exit • R to retry";
    if (this.cruise && !this.car && this.cruise.running)
      return "Enter a car to continue the night run";
    if (this.cruise) return this.cruise.objective;
    if (this.needSpare) return "Take the other car or R to retry";
    if (
      this.stage === "BRIEFING" ||
      (this.stage === "APPROACH" && this.goal === this.cars[0])
    )
      return this.car ? "Reach Clean Data" : "Get to the red coupe";
    if (this.car && Math.abs(this.car.speed) < 3 && !this.exitSpot)
      return "Door blocked • move the car into open space";
    if (this.stage === "APPROACH" && this.car && dist(this.p, P.laundry) < 18)
      return "Brake near Clean Data • exit with E";
    if (this.stage === "APPROACH" && !this.car && dist(this.p, P.laundry) < 10)
      return "Walk to the Clean Data entrance • E";
    if (this.stage === "REVEAL")
      return this.lines.length
        ? "Hear the team out • Space to advance"
        : "Answer Ishan • E";
    if (this.stage === "REWARD")
      return this.lines.length
        ? "Listen to Ishan • Space to advance"
        : "Finish the mission • E";
    if (this.stage === "ENTRY")
      return this.zone === "lab"
        ? "Verify at the APEX console"
        : "Staff badge on left or loading door on right";
    if (this.stage === "TRANSFER")
      return !this.power
        ? this.alert > 0.9
          ? "Restore power • far left"
          : "Signal lost"
        : this.progress >= 1
          ? "Tag remaining security • red dots"
          : "Defend the transfer";
    if (this.stage === "ESCAPE" && this.gate === 0 && !this.car)
      return "Take the coupe or the teal spare";
    if (this.stage === "ESCAPE" && this.gate === this.gateCount && this.memory)
      return "Break line of sight to enter the club";
    if (this.stage === "ESCAPE" && this.gate === this.gateCount)
      return this.car
        ? "Brake at Meridian • E to get out"
        : "Enter Meridian on foot • E";
    if (this.stage === "ESCAPE" && this.south && this.gate >= 4)
      return [
        "Stay on the coast past the ferry terminal",
        "Turn right at the harbor wall",
        "Head north to Mercer Auto for repairs",
        "Continue north to Pier Avenue",
        "Turn right toward the club",
      ][this.gate - 4];
    if (this.stage === "ESCAPE")
      return [
        "Take a car north to the service bend",
        "Turn right to the waterfront",
        "Stay straight past construction",
        "Follow the waterfront south",
        "Right to the club • M for garage route",
        "Return to the Meridian Club",
      ][this.gate];
    if (this.stage === "CLUB_ENCOUNTER")
      return this.enemies.length
        ? "Cross the club • tag security"
        : "Collect the case at the DJ booth";
    return jobs[stages.indexOf(this.stage)];
  }
  private get nearestVehicle() {
    let seat = -1,
      distance = 3.5;
    this.cars.forEach((car, i) => {
      const d = dist(this.p, car);
      if (car.health && d < distance && ray(this.p, car, "port") === 1) {
        distance = d;
        seat = i;
      }
    });
    return seat;
  }
  private get exitSpot() {
    const car = this.car;
    if (!car) return;
    const leftFirst = this.stage === "ESCAPE" && this.gate === this.gateCount;
    for (const direction of leftFirst ? [-1, 1, 0, 2] : [1, -1, 0, 2]) {
      const p = offset(
        car,
        direction % 2 ? 1.8 : 3,
        car.yaw + (direction * Math.PI) / 2,
      );
      if (
        clear(p, "port", 0.36) &&
        !this.traffic.some((c) => occupied(p, c, 0.36))
      ) {
        return { p, side: direction === -1 ? -1 : 1 };
      }
    }
  }
  get prompt() {
    let near = (q: Point, d = 2.5) => dist(this.p, q) < d;
    if (this.failed || this.panel || this.exchange > 0) return "";
    if (this.stage === "REVEAL")
      return !this.lines.length ? "Talk to Ishan" : "";
    if (this.stage === "REWARD")
      return !this.lines.length ? "Finish mission" : "";
    if (this.zone === "laundry")
      return near(P.badge)
        ? "Use employee badge"
        : near(P.loading)
          ? "Force loading door"
          : "";
    if (this.zone === "lab")
      return this.stage === "ENTRY" && near(P.desk)
        ? "Use APEX terminal"
        : !this.power && near(P.power)
          ? "Restore power"
          : "";
    if (this.zone === "club") {
      if (
        this.stage === "HANDOFF" &&
        !this.exitTime &&
        !this.lines.length &&
        near(P.miles)
      )
        return "Confront Miles";
      if (!this.combat) return "";
      if (near(P.party) && !this.used) return "Activate PARTY MODE";
      if (near(P.cash) && !this.enemies.length)
        return "Take cash & release backup";
      return "";
    }
    if (
      this.cruise &&
      this.car &&
      this.car.health < 100 &&
      near(landmarks[0], 8) &&
      Math.abs(this.car.speed) < 3
    )
      return "Repair at Mercer Auto";
    if (this.cruise && !this.car)
      return this.nearestVehicle >= 0 ? "Enter car" : "";
    if (this.car)
      return Math.abs(this.car.speed) < 3 && this.exitSpot
        ? "Exit vehicle"
        : "";
    if (
      this.stage === "ESCAPE" &&
      this.gate === this.gateCount &&
      this.memory === 0 &&
      near(P.club, 3)
    )
      return "Enter Meridian";
    if (this.stage === "APPROACH" && near(P.laundry, 2.9))
      return "Enter Clean Data";
    if (
      !this.save.helped &&
      this.stage !== "ESCAPE" &&
      near(this.people[1], 1.45)
    )
      return "Help Jo with delivery";
    return this.nearestVehicle >= 0 ? "Enter car" : "";
  }
  checkpoint(check: Check) {
    this.save.check = check;
    if (!this.debug && !this.cruise) this.store(this.save);
  }
  start(s = fresh()) {
    this.cruise = null;
    this.save = { ...s };
    this.restore();
  }
  restore() {
    if (this.cruise) {
      this.startDrive(this.cruise.running);
      return;
    }
    const { save, store, debug, sound, log } = this;
    this.motion.world.free();
    Object.assign(this, new Game(), { save, store, debug, sound, log });
    this.stageTo(save.check);
    switch (save.check) {
      case "BRIEFING":
        this.say("offer");
        break;
      case "ENTRY":
        this.enterLaundry();
        break;
      case "TRANSFER":
        this.moveTo("lab", P.desk);
        this.beginTransfer();
        break;
      case "ESCAPE":
        this.escape();
        break;
      case "CLUB_ENCOUNTER":
        this.moveTo("club", pt(0, 7));
        this.club();
        break;
    }
  }
  enterLaundry() {
    this.lines = [];
    this.stageTo("ENTRY");
    this.checkpoint("ENTRY");
    this.moveTo("laundry", pt(0, 6));
    this.say("laundry");
  }
  hall(quiet: boolean) {
    this.save.quiet = quiet && !this.alarm;
    this.moveTo("lab", pt(0, 11));
    this.say(this.save.quiet ? "quiet" : "loud");
    this.say("hall");
    this.sound("door");
  }
  beginTransfer() {
    this.stageTo("TRANSFER");
    this.checkpoint("TRANSFER");
    this.say("transfer");
    this.sound("success");
  }
  spawn() {
    const club = this.zone === "club";
    const positions = club
      ? [
          [-6, -8],
          [6, 0],
          [2, -7],
        ]
      : this.wave === 0
        ? [
            [-7, -9],
            [6, -10],
            [0, -11],
          ]
        : [
            [9, 11],
            [-9, 10],
            [4, -10],
          ];
    positions.forEach(([x, z], i) => {
      const n = actor(
        "Security " + (this.wave * 3 + i + 1),
        x,
        z,
        "patrol",
        this.people.length,
      );
      n.yaw = toward(n, club ? P.miles : P.desk);
      n.cd = 1.3 + i * 0.45;
      n.last = copy(club ? P.miles : this.wave ? P.power : P.desk);
      n.memory = 14;
      n.belief = "report";
      this.people.push(n);
    });
    this.wave++;
  }
  escape() {
    this.stageTo("ESCAPE");
    this.checkpoint("ESCAPE");
    this.moveTo("port", pt(4.5, -84));
    this.cars = [vehicle(2, -85), vehicle(-4, -90)];
    this.hp = 100;
    this.memory = 5;
    this.say("escape");
  }
  club() {
    this.stageTo("CLUB_ENCOUNTER");
    this.checkpoint("CLUB_ENCOUNTER");
    this.people = this.people.filter((n) => n.id !== "Miles");
    this.people.forEach((n, i) => (n.index = i));
    this.wave = 0;
    this.hp = 100;
    this.spawn();
    this.say("club");
    this.sound("door");
    if (this.save.helped)
      this.note("Jo • Thanks for the hand earlier. Party switch by the bar!");
  }
  choose(i: number) {
    this.error = "";
    if (this.panel === "badge") {
      if (i === [0, 2, 1][this.answer]) this.answer++;
      else {
        this.answer = 0;
        this.error = "Shift mismatch. Start with blue.";
      }
      if (this.answer === 3) {
        this.panel = "";
        this.hall(true);
      }
    } else if (this.panel === "verify") {
      if (i !== [1, 0, 2][this.answer])
        this.error = "That tile is synthetic. Try the matching symbol.";
      else if (++this.answer === 3) this.panel = "files";
    } else if (this.panel === "files") {
      if (i === 2) {
        this.panel = "";
        this.beginTransfer();
      } else
        this.error = i
          ? "Seventy slides. Still no product."
          : "Beautiful demo. It only knows one question.";
    } else if (this.panel === "trust") {
      this.panel = "";
      this.save.forgive = i === 0;
      this.say(i === 0 ? "kind" : "cold");
      this.escape();
    }
  }
  interact() {
    let prompt = this.prompt;
    if (!prompt) return;
    this.action = 0.5;
    this.error = "";
    this.sound("click");
    if (this.stage === "REVEAL") {
      this.panel = "trust";
      return;
    }
    if (this.stage === "REWARD") {
      if (!this.debug) {
        this.earned = reward(this.save);
        this.store(this.save);
      }
      this.stageTo("COMPLETE");
      this.sound("success");
      return;
    }
    if (this.zone === "laundry") {
      if (dist(this.p, P.badge) < 2.5) {
        this.panel = "badge";
        this.answer = 0;
      } else this.hall(false);
      return;
    }
    if (this.zone === "lab") {
      if (!this.power) {
        this.power = true;
        this.say("restored");
        this.sound("success");
      } else {
        this.panel = "verify";
        this.answer = 0;
        this.say("verify");
      }
      return;
    }
    if (this.zone === "club") {
      if (this.stage === "HANDOFF") {
        this.say("handoff");
        this.exitTime = -1;
      } else if (prompt.includes("PARTY")) {
        this.party = tune.stun;
        this.used = true;
        this.sound("party");
      } else {
        this.stageTo("REWARD");
        this.say("reward");
        this.say(this.save.forgive ? "trust" : "distance");
      }
      return;
    }
    if (prompt === "Repair at Mercer Auto" && this.car) {
      this.car.health = 100;
      this.note("Mercer Auto • Back on the road");
      this.sound("success");
      return;
    }
    if (this.car) {
      const spot = this.exitSpot;
      if (!spot) return;
      this.exchange = this.car.health ? this.exchangeDuration : 0;
      this.lastCar = this.seat;
      this.side = spot.side;
      this.car.speed = 0;
      this.heading = this.car.yaw;
      this.seat = -1;
      this.p = spot.p;
      this.prev = copy(this.p);
      this.pace = 0;
      this.ttl = 0;
      return;
    }
    if (prompt === "Enter Clean Data") {
      this.enterLaundry();
      return;
    }
    if (prompt === "Enter Meridian") {
      this.lines = [];
      this.stageTo("HANDOFF");
      this.moveTo("club", pt(0, 11));
      return;
    }
    if (prompt.startsWith("Help")) {
      this.save.helped = true;
      this.note("Jo • Thanks, Rae. I’ll be at the bar tonight.");
      return;
    }
    this.seat = this.nearestVehicle;
    if (this.seat >= 0) {
      this.startedDriving = true;
      this.exchangePoint = copy(this.p);
      this.lastCar = this.seat;
      const c = this.cars[this.seat];
      this.side = Math.sin(toward(c, this.p) - c.yaw) > 0 ? 1 : -1;
      const door = offset(c, 1.8, c.yaw + (this.side * Math.PI) / 2);
      if (
        !clear(door, "port", 0.36) ||
        this.traffic.some((other) => occupied(door, other))
      )
        this.side = this.exitSpot?.side ?? this.side;
      this.p = copy(this.cars[this.seat]);
      this.prev = this.p;
      this.heading = this.yaw = c.yaw;
      this.pace = 0;
      this.sound("motor");
      this.exchange = this.exchangeDuration;
    }
  }
  updateMission(dt: number) {
    if (this.cruise) {
      const event = this.cruise.advance(this.p, !!this.car?.health, dt);
      if (event) {
        this.note(event);
        this.sound("success");
      }
    }
    if (this.stage === "TRANSFER") {
      if (this.power) {
        this.progress = clamp(this.progress + dt / tune.transfer);
        if (!this.outage && this.progress >= 0.5) {
          this.progress = 0.5;
          this.power = false;
          this.outage = true;
          this.sound("outage");
          this.say("outage");
        }
      } else this.alert += dt;
      if (
        (!this.wave && this.age > (this.save.quiet ? 9 : 2)) ||
        (this.wave === 1 && this.outage && this.power && !this.enemies.length)
      )
        this.spawn();
      if (this.progress === 1 && this.wave === 2 && !this.enemies.length) {
        this.stageTo("REVEAL");
        this.say("reveal");
        this.sound("success");
      }
    }
    if (this.stage === "HANDOFF" && this.exitTime && !this.lines.length) {
      if (this.exitTime < 0) this.exitTime = 2.7;
      const miles = this.people[0];
      miles.moving = true;
      miles.yaw = -Math.PI / 2;
      miles.x -= dt * 4;
      if ((this.exitTime -= dt) <= 0) this.club();
    }
    if (this.stage === "ESCAPE") {
      const c = this.tail;
      if (this.car || this.age > 10) this.chasing = true;
      if (this.chasing && this.memory > 0) {
        if (dist(c, this.p) < 24 && ray(c, this.p, "port") === 1) {
          this.memory = 4;
          this.track = copy(this.p);
          if (dist(c, this.p) < (this.car ? 4.95 : 4) && this.hurt <= 0) {
            if (this.car) this.car.health = Math.max(0, this.car.health - 12);
            else this.hp -= 7;
            this.hurt = 1;
            this.sound("impact");
          }
        } else this.memory = Math.max(0, this.memory - dt);
        const yaw = c.yaw + angle(toward(c, this.track) - c.yaw) * dt * 3;

        c.speed = Math.min(dist(c, this.track) * 1.5, 10.5);
        steer(c, yaw, this.cars);
        const next = offset(c, c.speed * dt, c.yaw);
        if (fits(next, c.yaw, this.cars)) Object.assign(c, next);
        else c.speed = 0;
      }
      if (!this.memory) c.speed = 0;
      if (!this.south && this.gate === 4 && this.p.x > 44 && this.p.z > 38)
        this.noteOnceForTurn();
      // Rectangular checkpoints cover the full road even when the driver
      // cuts the inside corner instead of crossing the waypoint centre.
      const checkpoint = this.getaway[this.gate];
      if (
        this.gate < this.gateCount &&
        Math.abs(this.p.x - checkpoint.x) < 11 &&
        Math.abs(this.p.z - checkpoint.z) < 11
      ) {
        this.gate++;
        this.sound("click");
        if (this.south && this.gate === 7 && this.car && this.car.health > 0) {
          this.car.health = 100;
          this.note("Mercer Auto  •  Car repaired");
          this.sound("success");
        }
        if (this.gate === 2) this.say("wrong");
        if (this.gate === 3) this.say(this.save.forgive ? "friend" : "tense");
      }
    }
    if (this.car && !this.car.health) {
      this.car.speed = 0;
      this.exchange = 0;

      if (this.cars.every((c) => !c.health)) this.failed = "Both cars disabled";
    }
    if (this.hp <= 0) this.failed = "Rae went down";
  }
  updatePeople(dt: number) {
    const p = this.p,
      zone = this.zone;
    this.cool -= dt;
    this.hurt -= dt;
    this.action -= dt;
    this.exchange = Math.max(0, this.exchange - dt);
    this.audible -= dt;
    this.effect -= dt;
    this.party -= dt;
    if (!this.car && this.pace > 1 && this.stride > this.lastStep + 3.14) {
      this.sound("step");
      this.lastStep = this.stride;
    }
    if (
      this.combat &&
      this.cool <= 0 &&
      (this.keys.has("KeyF") || this.keys.has("Mouse"))
    ) {
      this.cool = 0.32;
      this.noise = copy(p);
      this.audible = 0.16;
      this.effect = 0.16;
      this.sound("pulse");
      const n = this.target;
      if (n) {
        n.hp--;
        n.cd = Math.max(n.cd, 0.43);
        this.selected = n.index;
        if (!n.hp) this.note("Security offline");
      } else this.note("Move into view • face security");
    }
    for (const n of this.people) {
      if (!n.hp || n.id === "Miles") continue;
      let d = dist(p, n);
      if (d > 40) continue;
      n.cd -= dt;
      n.think -= dt;
      if (n.think <= 0) perceive(n, p, zone, this.noise, 0.14);
      if (n.guard) {
        if (this.party > 0) {
          n.state = "dazed";
          n.cd = 0.8;
          n.moving = false;
          n.think = 0.14;
          continue;
        }
        if (n.seen && ray(n, p, zone) === 1) {
          n.notice += dt;
          n.yaw = toward(n, p);
          n.state = n.notice < 0.65 ? "suspicious" : "engaging";
          if (d < 13 && n.cd <= 0 && n.notice > 0.8) {
            this.hp -= 6;
            n.cd = 2.7 + n.temper * 0.44;
            this.hurt = 0.35;
            this.sound("impact");
          }
        } else {
          n.state = n.last ? "searching" : "patrol";
          n.notice = 0;
        }
        if (n.last && (!n.seen || d > 5))
          walk(n, n.last, this.people, zone, dt, 2.2);
        else if (!n.last) {
          walk(n, n.home, this.people, zone, dt, 1.55);
          if (!n.moving) n.yaw += dt;
        } else n.moving = false;
      } else {
        if (zone === "club" && this.combat) {
          n.state = "evacuating";
          let exit = pt(-2 + n.index * 0.65, 13);
          walk(n, exit, this.people, zone, dt, 3 + n.pace);
          if (dist(n, exit) < 1 || (this.age > 14 && n.stuck > 0.6)) n.hp = 0;
        } else {
          let msg = this.car ? undefined : bump(n, d);
          if (msg) this.note(n.id + " • " + msg);
          if (zone === "laundry" && p.z < -3 && n.seen && !this.alarm) {
            n.notice += dt;
            n.state = "suspicious";
            if (n.notice > 2.8) {
              this.alarm = true;
              this.note(n.id + " • Calling security!");
            }
          } else if (n.cd <= 0) {
            n.state = n.task;
            n.notice = 0;
          }
          if (n.belief === "sound" && !n.seen && n.memory > 1)
            n.state = "startled";
          if (
            (this.car && n.seen && d < 6) ||
            (n.cd > 0 && n.bumps > 1) ||
            (n.state === "startled" && n.temper === 1)
          ) {
            const escape = offset(n, 1.2, toward(n.last ?? p, n));
            if (clear(escape, zone))
              walk(n, escape, this.people, zone, dt, 2.9);
          } else if (n.task === "strolling" && n.cd <= 0)
            walk(
              n,
              pt(n.home.x, n.home.z + Math.sin(this.time * 0.26 + n.index) * 4),
              this.people,
              zone,
              dt,
              n.pace,
            );
          else {
            n.moving = false;
            if (n.seen || n.cd > 0) n.yaw = toward(n, p);
            else if (n.belief === "sound" && n.last) n.yaw = toward(n, n.last);
            else
              n.yaw =
                n.task === "delivery"
                  ? Math.PI
                  : n.task === "sorting"
                    ? -0.8
                    : n.task === "folding"
                      ? 0.9
                      : 0;
          }
        }
      }
      if (n.think <= 0) n.think = 0.14;
    }
    if (this.audible <= 0) this.noise = null;
  }
  get target() {
    let score = (n: Person) =>
      Math.abs(angle(toward(this.p, n) - this.yaw)) + 0.01 * dist(this.p, n);
    return this.enemies
      .filter(
        (n) =>
          ray(this.p, n, this.zone) === 1 &&
          (score(n) < 1.26 || dist(this.p, n) < 3),
      )
      .sort((a, b) => score(a) - score(b))[0];
  }
  tick(dt: number) {
    if (this.failed || this.stage === "COMPLETE") return;
    if (this.panel) {
      if (this.lines.length && (this.left -= dt) <= 0) this.skip();
      return;
    }
    this.time += dt;
    this.age += dt;
    this.ttl -= dt;
    if (this.lines.length && (this.left -= dt) <= 0) this.skip();
    if (this.stage === "BRIEFING" && this.age > 2) this.stageTo("APPROACH");
    let key = (s: string) => +this.keys.has(s),
      x = key("KeyD") - key("KeyA"),
      f = key("KeyW") - key("KeyS");
    this.yaw += (key("ArrowRight") - key("ArrowLeft")) * dt * 2.5;
    this.prev = copy(this.p);
    if (this.car) {
      const ready = this.exchange === 0 && this.car.health > 0;
      drive(
        this.car,
        dt,
        ready ? f : 0,
        ready ? x : 0,
        !ready || !!key("Space"),
        this.traffic,
      );
      if (this.car.impact > 0.49) {
        this.sound("impact");
        this.noise = copy(this.p);
        this.audible = 0.16;
      }
      this.p = copy(this.car);
      this.yaw += angle(this.car.yaw - this.yaw) * dt * 6;
    } else {
      let speed = key("ShiftLeft") ? 7 : 4,
        dir = this.yaw + Math.atan2(x, f);
      if ((x || f) && this.exchange <= this.exchangeDuration / 2) {
        this.heading += angle(dir - this.heading) * dt * 16;
        let q = offset(pt(0, 0), dt * speed, dir);
        const next = this.motion.walk(this.p, q.x, q.z);
        const blocked = (p: Point) =>
          this.zone === "port" && this.traffic.some((c) => occupied(p, c));
        if (!blocked(next) || blocked(this.p)) this.p = next;
        else if (!blocked(pt(next.x, this.p.z))) this.p.x = next.x;
        else if (!blocked(pt(this.p.x, next.z))) this.p.z = next.z;
      }
      this.pace = dist(this.p, this.prev) / dt;
      this.stride += this.pace * dt * (speed > 5 ? 2.48 : 3.05);
    }
    this.updatePeople(dt);
    this.updateMission(dt);
  }
}
