import { asset } from "./paths";
import type { Game } from "./game";
import { dist, places } from "./map";
export class Sound {
  ctx?: AudioContext;
  master!: GainNode;
  music!: GainNode;
  filter!: BiquadFilterNode;
  pan!: StereoPannerNode;
  motor!: OscillatorNode;
  engine!: GainNode;
  air!: GainNode;
  wind!: BiquadFilterNode;
  drums!: GainNode;
  tracks = false;
  volume = 0.55;
  score = 0.56;
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(c.destination);
    this.pan = c.createStereoPanner();
    this.pan.connect(this.master);
    this.filter = c.createBiquadFilter();
    this.filter.connect(this.pan);
    this.music = c.createGain();
    this.music.connect(this.filter);
    this.drums = c.createGain();
    this.drums.connect(this.music);
    this.music.gain.value = 0;
    this.loadMusic(c).catch(() => {
      this.tracks = false;
    });
    this.motor = c.createOscillator();
    this.motor.type = "triangle";
    this.engine = c.createGain();
    this.engine.gain.value = 0;
    this.motor.connect(this.engine).connect(this.master);
    this.motor.start();
    const noise = c.createBuffer(1, 2 * c.sampleRate, c.sampleRate),
      data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    this.air = c.createGain();
    this.air.gain.value = 0;
    this.wind = c.createBiquadFilter();
    source.connect(this.wind).connect(this.air).connect(this.master);
    source.start();
    void c.resume();
  }
  async loadMusic(c: AudioContext) {
    const stems = await Promise.all(
      ["after-hours", "overdrive"].map(async (id) => {
        const r = await fetch(asset(id + ".ogg"));
        if (!r.ok) throw Error("Missing music");
        return await c.decodeAudioData(await r.arrayBuffer());
      }),
    );
    const at = c.currentTime + 0.1;
    stems.forEach((buffer, i) => {
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(i ? this.drums : this.music);
      src.start(at);
    });
    this.tracks = true;
  }
  pause() {
    void this.ctx?.suspend();
  }
  tone(
    freq: number,
    end: number,
    duration: number,
    amp: number,
    type: OscillatorType = "sine",
    dest = this.master,
  ) {
    if (!this.ctx) return;
    const c = this.ctx,
      t = c.currentTime,
      o = c.createOscillator(),
      gain = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(amp, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(gain).connect(dest);
    o.start(t);
    o.stop(t + duration);
  }
  fx = (s: string) => {
    switch (s) {
      case "step":
        this.tone(110, 42, 0.14, 0.12, "triangle");
        break;
      case "impact":
        this.tone(146, 24, 0.28, 0.35, "sawtooth");
        break;
      case "pulse":
        this.tone(880, 99, 0.2, 0.16, "triangle");
        break;
      case "outage":
        this.tone(246, 21, 1.45, 0.28, "sawtooth");
        break;
      case "party":
        this.tone(92, 950, 1.1, 0.27, "triangle");
        break;
      case "success":
        for (let f of [440, 554, 659]) this.tone(f, f, 0.84, 0.13);
        break;
      case "door":
      case "motor":
        this.tone(52, 147, 0.6, 0.21, "triangle");
        break;
      default:
        this.tone(702, 428, 0.09, 0.09);
    }
  };
  tick(g: Game) {
    if (!this.ctx) return;
    let t = this.ctx.currentTime,
      club = g.zone === "club",
      chase = g.stage === "ESCAPE",
      port = g.zone === "port";
    const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, 0.073);
    set(this.master.gain, this.volume);
    set(this.wind.frequency, port ? 3400 : 370);
    set(
      this.air.gain,
      g.zone === "lab" ? (g.power ? 0.24 : 0) : port ? 0.05 : 0.07,
    );
    set(this.engine.gain, g.car ? 0.17 : 0);
    set(this.motor.frequency, 53 + Math.abs(g.car?.speed ?? 0) * 4);
    const door = g.door,
      near = clampVolume(dist(g.p, places.club));
    set(
      this.filter.frequency,
      club || chase ? 15800 : port ? 430 + door * 10400 : g.power ? 1900 : 220,
    );
    set(this.pan.pan, port && !chase ? -Math.cos(g.yaw) * 0.54 : 0);
    set(
      this.music.gain,
      this.score *
        (g.lines.length ? 0.62 : 1) *
        (club || chase
          ? 1.14
          : port
            ? 0.24 + near * (0.55 + door)
            : g.power
              ? 0.39
              : 0.055),
    );
    set(
      this.drums.gain,
      g.party > 0
        ? 1.45
        : club
          ? 0.96
          : chase
            ? g.memory
              ? 1.23
              : 0.61
            : port
              ? 0.84
              : g.enemies.length
                ? 0.4
                : 0,
    );
  }
}
const clampVolume = (d: number) => Math.min(1, 9 / Math.max(1, d));
