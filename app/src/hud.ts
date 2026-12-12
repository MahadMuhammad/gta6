import type { Game } from "./game";
import type { View } from "./view";
import { angle, dist, toward, clamp, places, ray, type Point } from "./map";
import { stages } from "./data";
const hud = document.querySelector<HTMLElement>("#hud")!;
const bar = (v: number) =>
  `<div class="bar"><b style="width:${clamp(v) * 100}%"></b></div>`;
export function display(
  g: Game,
  v: View,
  guide: boolean,
  flash: boolean,
  debug: boolean,
) {
  const pin = (q: Point, label: string, h = 2, css = "") => {
    let { x, y, behind } = v.screen(q, h);
    let a = angle(toward(g.p, q) - g.yaw),
      right = a > 0;
    if (behind) {
      x = right ? 95 : 5;
      y = 54;
    }
    const symbol = x > 96 ? "❯" : x < 4 ? "❮" : "◇";
    return `<div class="pin ${css}" style="left:${clamp(x, 6, 94)}%;top:${clamp(y, 25, 65)}%">${label}<b>${symbol}</b></div>`;
  };
  const line = g.lines[0],
    car = g.car,
    lab = g.stage === "TRANSFER",
    chase = g.stage === "ESCAPE",
    entry = g.zone === "laundry";
  let hint = car
    ? "W S  Accelerate / reverse    A D  Steer    SPACE  Brake    E  Exit when slow"
    : g.combat
      ? "Hold F or click to tag • Face security • Use cover"
      : g.stage === "BRIEFING" || g.stage === "APPROACH"
        ? "WASD  Move    SHIFT  Sprint    E  Interact    P  Pause"
        : "";
  if (g.failed || g.car?.health === 0) hint = "R  Retry checkpoint";
  if (g.stage === "HANDOFF" && g.exitTime) hint = "SPACE  Skip";
  if (g.lines.length && g.zone !== "port" && !g.combat)
    hint = "SPACE  Next line";
  if (g.stage === "ESCAPE" && !g.chasing)
    hint = "E  Enter a car    •    Reach the pier before the tail closes in";
  let goal = g.goal;
  let out = `<div class="mission"><small>NEON DEBT  /  ${String(stages.indexOf(g.stage)).padStart(2, "0")} • ${{ port: "Port Meridian", laundry: "Clean Data", lab: "Server hall", club: "Meridian Club" }[g.zone]}</small><span>${g.job}</span></div>
 <div class="health"><small>Rae Mercer  + ${Math.max(0, g.hp)}</small>${bar(g.hp / 100)}</div>
 <div class="guide">${hint}</div>`;
  if (
    guide &&
    (!lab || g.alert > 0.9) &&
    !g.panel &&
    !["REVEAL", "REWARD"].includes(g.stage) &&
    !(lab && g.power) &&
    !g.exitTime
  ) {
    out += pin(
      goal,
      (entry ? "BADGE • " : "") + Math.ceil(dist(g.p, goal)) + " m",
      entry ? 1.65 : 2.26,
    );
    if (entry) out += pin(places.loading, "LOADING", 1.65);
    if (g.stage === "CLUB_ENCOUNTER" && !g.used)
      out += pin(places.party, "PARTY MODE");
  }

  if (g.prompt) out += '<div class="prompt"><kbd>E</kbd>' + g.prompt + "</div>";
  if (g.ttl > 0) out += '<div class="toast">' + g.toast + "</div>";
  if (line)
    out +=
      '<div class="caption"><b>' +
      line.speaker +
      "</b>" +
      line.subtitle +
      "</div>";
  if (car)
    out += `<div class="speed"><b>${Math.round(Math.abs(car.speed) * 3.6)}</b> KM/H${bar(car.health / 100)}<small>Body ${car.health}%</small></div>`;
  if (g.combat || chase)
    out +=
      '<div class="progress">' +
      (chase
        ? (g.memory
            ? dist(g.tail, g.p) > 24 || ray(g.tail, g.p, "port") < 1
              ? "Searching"
              : "In sight"
            : "Tail lost") + " • APEX on hand"
        : (lab
            ? "APEX " +
              Math.floor(g.progress * 100) +
              "% " +
              (g.power ? "" : " • PAUSED") +
              bar(g.progress)
            : g.party > 0
              ? "Party mode " + Math.ceil(g.party) + "s • "
              : "") +
          g.enemies.length +
          " active") +
      "</div>";
  for (let n of g.people) {
    if (!n.hp || ray(g.p, n, g.zone) < 1) continue;
    if (n.guard) {
      let target = n === g.target;
      out += pin(
        n,
        (n.state === "dazed"
          ? "DAZED"
          : n.state === "engaging"
            ? "!"
            : n.state === "searching"
              ? "?"
              : "SEC") +
          " " +
          "▰".repeat(n.hp),
        2.25,
        "enemy" + (target ? " active" : ""),
      );
    } else if (n.state === "suspicious") out += pin(n, "Staff only! ?", 2);
  }
  if (
    g.zone === "port" &&
    g.stage !== "ESCAPE" &&
    g.time < 6 &&
    dist(g.p, g.people[0]) < 9
  )
    out += pin(
      g.people[g.time < 3 ? 0 : 1],
      g.time < 3 ? "No vans here!" : "It’s your ice!",
      2.08,
    );
  if (flash && g.hurt > 0) out += '<div class="flash"></div>';
  if (import.meta.env.DEV && debug)
    out +=
      '<div id="debug">' +
      g.log.join(" ← ") +
      "\n" +
      g.people
        .map(
          (n) =>
            n.id + " " + n.state + " " + n.belief + " " + n.memory.toFixed(1),
        )
        .join("\n") +
      "</div>";
  hud.innerHTML = out;
}
