import type { Game } from "./game.ts";
import { dist, places, type Point } from "./map.ts";

// Derive hints from the same state as interactions. Reading help can't change progress.
export function hintFor(g: Game) {
  if (g.panel === "badge")
    return "Choose Blue, White, then Gold. A mismatch resets the sequence.";
  if (g.panel === "verify")
    return "Match the sample at the top. The tiles change position each round. Press 1, 2 or 3 to pick a tile.";
  if (g.panel === "files")
    return "Choose ACTUAL_MODEL_WEIGHTS. The other two files are decoys.";
  if (g.panel === "trust")
    return "Choose either reply to Ishan to leave the lab. He’ll remember it.";
  if (g.car && !g.car.health)
    return "The car is disabled. Press E to get out and find the other car, or retry this checkpoint.";
  if (g.exchange > 0)
    return "Wait for the car door to close before moving or pressing E again.";
  if (g.cruise)
    return g.cruise.running
      ? "Drive through each mint diamond. The clock pauses with the map. R restarts the run. Select another destination on the map to leave the challenge."
      : "Explore at your own pace. Press M to choose a destination or start a timed night run. Stop by Mercer Auto and press E to repair a damaged car. R resets you at the garage. Your story save is separate.";
  const advance = "Press Space to advance each line of dialogue.";
  switch (g.stage) {
    case "BRIEFING":
    case "APPROACH":
      if (g.p.z > 12 || g.p.x > 9)
        return "Follow the mint line on the map back to the club street. The laundry entrance is on its east side.";
      if (g.car)
        return "Head north on the main street. Clean Data is on your right. Hold Space to brake, then press E to get out. Walk to the entrance and press E again.";
      if (dist(g.p, places.laundry) < 12)
        return "Walk to the Clean Data doorway on the east sidewalk and press E when Enter Clean Data appears.";
      return "Approach the red coupe and press E to drive. You can also walk north to the laundry. Shift makes Rae sprint.";
    case "ENTRY":
      return g.zone === "laundry"
        ? "Go around the central counter and press E by either door. The badge reader is on the left. The loading door on the right gives you less time to prepare."
        : "Walk up to the APEX console near the entrance and press E. Match each sample, then select the model package.";
    case "TRANSFER":
      if (!g.power)
        return "The copy is paused at 50%. Go around the server racks to the northwest switch. Press E beside it to restore power. You keep the first half.";
      return (
        (g.progress >= 1
          ? "Copy complete. Clear the remaining security."
          : "The copy runs while power is on. You can leave the console.") +
        " There are two waves of three. Red dots mark security, even behind cover. Get a clear view, turn toward them and hold F until each marker disappears."
      );
    case "REVEAL":
      return (
        (g.lines.length ? advance + " " : "") +
        "Press E to answer Ishan. Either reply starts the getaway."
      );
    case "ESCAPE":
      if (g.gate === g.gateCount)
        return g.memory
          ? "Get more than 24 m ahead of the tail or put a building between you for four seconds. Then return to the club."
          : "Brake and exit the car. Walk to the club on the west sidewalk and press E to enter.";
      if (!g.car && g.goal !== g.getaway[g.gate])
        return "Press E beside a working car. The drive stays with Rae if you switch cars. You can retry if the spare is out of reach.";
      return (
        "Waterfront " +
        (g.gate + 1) +
        " / " +
        g.gateCount +
        ". " +
        g.job +
        ". Follow the mint route. Press M to switch between the pier shortcut and South Quay. Ignore the navigation call at the construction barrier."
      );
    case "HANDOFF":
      return g.exitTime
        ? advance + " Space can also skip Miles’ exit."
        : "Approach Miles just inside the club and press E to confront him.";
    case "CLUB_ENCOUNTER":
      return g.enemies.length
        ? (g.used
            ? ""
            : "The gold switch by the west bar briefly distracts security. Press E there. ") +
            "Find the red dots, face each guard with a clear view and hold F. Clear all three to unlock the case."
        : "Cross the dance floor to the DJ booth at the north end. Press E beside the case.";
    case "REWARD":
      return (
        (g.lines.length ? advance + " " : "") +
        "Press E to finish the mission and save your result."
      );
    default:
      return g.job;
  }
}
export function markers(g: Game): {
  goal?: Point;
  extra?: Point;
  trail?: Point[];
} {
  if (
    g.panel ||
    g.exitTime ||
    ["REVEAL", "REWARD", "COMPLETE"].includes(g.stage)
  )
    return {};
  if (g.stage === "TRANSFER" && (g.power || g.alert <= 0.9)) return {};
  if (g.stage === "CLUB_ENCOUNTER" && g.enemies.length)
    return { extra: g.used ? undefined : places.party };
  if (g.cruise) return { goal: g.cruise.destination };
  const goal = g.goal;
  if (
    g.stage === "ESCAPE" &&
    g.gate < g.gateCount &&
    goal === g.getaway[g.gate]
  )
    return { goal, trail: g.getaway.slice(g.gate) };
  return { goal, extra: g.zone === "laundry" ? places.loading : undefined };
}
