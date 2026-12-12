export const stages = [
  "BOOT",
  "BRIEFING",
  "APPROACH",
  "ENTRY",
  "TRANSFER",
  "REVEAL",
  "ESCAPE",
  "HANDOFF",
  "CLUB_ENCOUNTER",
  "REWARD",
  "COMPLETE",
] as const;
export type Stage = (typeof stages)[number];
export const jobs = [
  "",
  "Answer Miles’ call",
  "Reach Clean Data",
  "Get inside the server hall",
  "Copy APEX",
  "Read the provenance record",
  "Lose the tail on the waterfront",
  "Meet Miles inside Meridian",
  "Reach the DJ booth",
  "Release APEX",
  "Mission passed",
];
export const tune = { transfer: 45, stun: 7 };
export type Line = {
  speaker: string;
  subtitle: string;
  id: string;
  duration: number;
  trigger: string;
  audio: null;
  interrupt: string;
};
const script: Record<string, string[]> = {
  offer: [
    "Miles|I need you to steal some weights.",
    "Rae|There’s a gym across the street.",
    "Miles|Model weights. A million dollars.",
    "Rae|Should’ve led with the second part.",
    "Miles|APEX. Stolen from Definitely Human AI. Clean Data’s got it.",
    "Rae|That buys our garage back from the bank.",
    "Ishan|The laundry is a front. Some friends of mine lost everything to that lab.",
  ],
  laundry: [
    "Ishan|Night shift runs blue, white, gold. Or try the loading door.",
    "Rae|What kind of laundry has a loading door that thick?",
  ],
  quiet: ["Ishan|You’re on the night roster. That bought us a few seconds."],
  loud: [
    "Pat|That door’s staff only! Hey, stop!",
    "Ishan|They heard that. Expect company.",
  ],
  hall: ["Rae|That’s a lot of hardware for one spin cycle."],
  verify: [
    "Terminal|Please confirm you are not an AI agent.",
    "Rae|I’m barely qualified for this job.",
  ],
  transfer: ["Ishan|Copy started. Use the cabinets for cover."],
  outage: [
    "Ishan|The fans stopped. Restore power at the far left panel.",
    "Rae|The money better still be good.",
    "Ishan|Forget the money, Rae. Those records are people’s lives.",
  ],
  restored: ["Rae|There. Try a surge protector next time."],
  reveal: [
    "Terminal|APEX • Weights, provenance and signed release authorization copied.",
    "Professor K|Miles revoked our access. Tomorrow he sells our work as his own.",
    "Rae|Ishan, why does your name keep coming up?",
    "Ishan|I built this lab with them. I thought you’d walk if you knew.",
    "Professor K|He didn’t build the model.",
    "Rae|Then what did he build?",
    "Ishan|The story investors paid for.",
    "Professor K|The team signed the release. You have our permission to publish APEX.",
  ],
  kind: ["Rae|Next time, start with the truth. I’d still have driven."],
  cold: ["Rae|We finish this job. Then we talk about what you owe me."],
  escape: [
    "VICE-PILOT|Take the service road straight ahead. Turn right for the waterfront.",
    "Ishan|Black coupe behind us. Break their line of sight at the bend.",
  ],
  wrong: [
    "VICE-PILOT|Turn left. Ninety-eight percent confidence.",
    "Rae|That’s a construction site.",
    "VICE-PILOT|Updating my definition of a road.",
  ],
  friend: ["Ishan|I owe you one.", "Rae|You owe me several. Keep counting."],
  tense: ["Ishan|Still mad?", "Rae|Ask the construction site."],
  handoff: [
    "Miles|One million, as agreed. And a seat on our advisory board.",
    "Rae|I saw who signed the release, Miles. The team gets APEX.",
    "Miles|The advisory role comes with exposure.",
    "Rae|I’ve had enough exposure tonight.",
    "Miles|Take the drive. I’m leaving.",
  ],
  club: ["Ishan|Party mode by the bar. Use it to get across to the cash."],
  reward: [
    "Rae|He left the money. Good thing I kept a backup.",
    "Professor K|Authorization confirmed. Release it.",
    "Rae|APEX is out. Garage is ours. That office above the club, too.",
  ],
  trust: [
    "Ishan|Room for an engineer upstairs?",
    "Rae|Yes. First rule at Meridian Intelligence? No more secrets.",
  ],
  distance: [
    "Ishan|I should have told you at the garage.",
    "Rae|Meet me there at six. We start over with the truth.",
  ],
};
export const manifest = Object.fromEntries(
  Object.entries(script).map(([trigger, lines]) => [
    trigger,
    lines.map((line, i): Line => {
      const [speaker, subtitle] = line.split("|");
      return {
        speaker,
        subtitle,
        id: trigger + i,
        duration: Math.max(2, subtitle.length / 16 + 0.55),
        trigger,
        audio: null,
        interrupt: "queue / Space skips / retry clears",
      };
    }),
  ]),
);
