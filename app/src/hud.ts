import type { Game } from "./game";
import type { View } from "./view";
import { angle, dist, toward, clamp, places, ray, type Point } from "./map";
import { clock, navigate } from "./district";
import { radar } from "./radar";
import { markers } from "./guidance";
import { stages } from "./data";
const hud = document.querySelector<HTMLElement>("#hud")!;
let lastMarkup = "";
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
    const symbol = x >= 95 ? "❯" : x <= 5 ? "❮" : "◇";
    return `<div class="pin ${css}" style="left:${clamp(x, 6, 94).toFixed(1)}%;top:${clamp(y, 25, 65).toFixed(1)}%">${label}<b>${symbol}</b></div>`;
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
  if (g.stage === "ESCAPE" && !g.chasing && !car)
    hint = "E  Enter a car    •    Reach the pier before the tail closes in";
  radar(g, guide);
  const { goal: destination, extra } = markers(g);
  const goal =
    destination && guide && g.zone === "port"
      ? navigate(g.p, destination)[0]
      : destination;
  const district =
    g.zone === "port" && g.p.z > 12
      ? "South Quay"
      : {
          port: "Port Meridian",
          laundry: "Clean Data",
          lab: "Server hall",
          club: "Meridian Club",
        }[g.zone];
  let out = `<div class="mission"><small>${g.cruise ? "FREE DRIVE" : "NEON DEBT  /  " + String(stages.indexOf(g.stage)).padStart(2, "0")} • ${district}<b class="help-hint">H HELP</b></small><span>${g.job}</span></div>
 <div class="health"><small>Rae Mercer  + ${Math.max(0, g.hp)}</small>${bar(g.hp / 100)}</div>
 <div class="guide">${hint}</div>`;
  if (g.cruise?.running)
    out +=
      '<div class="progress">NIGHT RUN • ' + clock(g.cruise.time) + "</div>";
  if (guide && goal)
    out += pin(
      goal,
      (goal !== destination
        ? "TURN • "
        : entry
          ? "BADGE • "
          : lab
            ? "POWER • "
            : chase && g.gate < g.gateCount && g.car
              ? g.gate + 1 + "/" + g.gateCount + " • "
              : "") +
        Math.ceil(dist(g.p, goal)) +
        " m",
      entry ? 1.65 : 2.26,
    );
  if (guide && extra)
    out += pin(extra, entry ? "LOADING" : "PARTY MODE", entry ? 1.65 : 2.26);
  const prompt = g.prompt;
  if (prompt) out += '<div class="prompt"><kbd>E</kbd>' + prompt + "</div>";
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
  const aim = g.combat ? g.target : null;
  for (let n of g.people) {
    if (!n.hp || ray(g.p, n, g.zone) < 1) continue;
    if (n.guard) {
      let target = n === aim;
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
  if (lastMarkup !== out) hud.innerHTML = lastMarkup = out;
}
