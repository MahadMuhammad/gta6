export const checks = [
  "BRIEFING",
  "ENTRY",
  "TRANSFER",
  "ESCAPE",
  "CLUB_ENCOUNTER",
  "COMPLETE",
] as const;
export type Check = (typeof checks)[number];
export type Save = {
  v: 1;
  check: Check;
  quiet: boolean;
  forgive: boolean;
  helped: boolean;
  paid: boolean;
};
export function fresh(paid = false): Save {
  return {
    v: 1,
    check: "BRIEFING",
    quiet: false,
    forgive: false,
    helped: false,
    paid,
  };
}
export function decode(raw: string | null): Save {
  if (!raw) return fresh();
  const x = JSON.parse(raw);
  if (
    !x ||
    x.v !== 1 ||
    !checks.includes(x.check) ||
    ["quiet", "forgive", "helped", "paid"].some(
      (k) => typeof x[k] !== "boolean",
    ) ||
    (x.check === "COMPLETE" && !x.paid)
  )
    throw Error("Invalid checkpoint");
  return {
    v: 1,
    check: x.check,
    quiet: x.quiet,
    forgive: x.forgive,
    helped: x.helped,
    paid: x.paid,
  };
}
export function reward(x: Save) {
  const delta = x.paid ? 0 : 1000000;
  x.paid = true;
  x.check = "COMPLETE";
  return delta;
}
const key = "neon-debt:1";
export function load() {
  try {
    return { save: decode(localStorage.getItem(key)), warning: "" };
  } catch {
    return {
      save: fresh(),
      warning: "Save invalid or unavailable. Using a new session.",
    };
  }
}
export function persist(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
