import { Lens } from "./lens";
import { pose, doorOpen } from "./pose";
import { bindCrowd } from "./crowd-mesh";
import { bufferSize, type Resolution } from "./graphics";
import { Software } from "./software";
import { surface } from "./rain";
import * as T from "three";
import type { Game } from "./game";
import { build, patch, soft, type Kit } from "./scenery";
import {
  pt,
  dist,
  ray,
  offset,
  clamp,
  angle,
  type Point,
  type Zone,
} from "./map";
function person(a: Kit, i: number, gpu: boolean) {
  let body = (i < 0 ? a.hero : a.rae).clone(),
    parts: Record<string, T.Object3D> = {};
  body.traverse((child) => {
    parts[child.name] = child;
    if (child instanceof T.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
    if (child instanceof T.Mesh && i >= 0) {
      let m = child.material.name;
      if (m === "coat" || m === "skin" || m === "jean") {
        child.material = child.material.clone();
        child.material.color.set(
          m === "skin"
            ? [0xa65b3b, 0x723b27, 0xe9ad77][i % 3]
            : m === "coat"
              ? [
                  0x493932, 0x902c3b, 0x32426a, 0xf0cf99, 0x19575b, 0x703d56,
                  0x1d2c47,
                ][i % 7]
              : i % 4
                ? 0x212034
                : 0x5d575b,
        );
      }
    }
  });
  if (i >= 0) {
    parts.bun.visible = i % 3 === 1;
    body.scale.set(0.92 + (i % 4) * 0.074, 0.94 + (i % 5) * 0.032, 1);
  }
  const outfit = i >= 0 && gpu ? bindCrowd(body) : undefined;
  const contact = patch(body, 0, 0, 1.19, 1.02, 0, 0.87);
  return { body, parts, outfit, contact };
}
export class View {
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(58, 1, 0.07, 250);
  renderer: T.WebGLRenderer | Software;
  sets = new Map<Zone, ReturnType<typeof build>>();
  actors: ReturnType<typeof person>[] = [];
  autos: T.Object3D[] = [];
  key = new T.DirectionalLight(0xffd4ae, 1.8);
  light = new T.PointLight(0xff1675, 130, 16);
  fill = new T.PointLight(0x45eaff, 80, 18);
  hemi = new T.HemisphereLight(0xbdeaff, 0xfbb6b4, 1.32);
  drops: number[] = [];
  rain = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: 0xade4ff,
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
    }),
  );
  rim = new T.PointLight(0x3cc6ff, 42, 12);
  pulse = new T.Mesh(
    new T.CylinderGeometry(0.02, 0.02, 1, 7),
    new T.MeshBasicMaterial({ color: 0x78ffef }),
  );
  mirror: ReturnType<typeof surface>;
  lastCount = 0;
  previousQuality?: boolean;
  previousZone?: Zone;
  private lens = new Lens();
  private arm = 0;
  blend = 0;
  resolution: Resolution = "auto";
  low = false;
  shake = true;
  flash = true;
  constructor(
    public a: Kit,
    canvas: HTMLCanvasElement,
  ) {
    const context = canvas.getContext("webgl2", {
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer = context
      ? new T.WebGLRenderer({ canvas, context })
      : new Software(canvas);
    this.mirror = surface(a.floor);
    this.scene.add(this.mirror);
    this.scene.environment = a.env;
    this.scene.environmentIntensity = 0.58;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    Object.assign(this.key.shadow.camera, {
      left: -12,
      right: 12,
      top: 12,
      bottom: -12,
      near: 0.5,
      far: 52,
    });
    this.key.shadow.normalBias = 0.025;
    this.scene.add(this.key.target);
    this.scene.add(this.key, this.light, this.fill, this.hemi);
    let drops = this.drops;
    for (let i = 0; i < 2600; i++) {
      let x = Math.random() * 36 - 18,
        y = Math.random() * 27,
        z = Math.random() * 36 - 18;
      drops.push(x, y, z, x + 0.036, y + 0.21, z);
    }
    this.rain.geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(drops, 3),
    );
    this.scene.add(this.rain, this.rim, this.pulse);
    this.key.position.set(4, 6, -6);
    for (let i = 0; i < 3; i++) {
      const c = a.car.clone();
      if (i)
        c.traverse((m) => {
          if (m instanceof T.Mesh && m.material.name === "paint") {
            m.material = m.material.clone();
            m.material.color.set(i === 1 ? 0x119fa0 : 0x111426);
          }
        });
      patch(c, 0, 0, 4.7, 7, 0, 1);
      for (let x of [-0.6, 0.6]) {
        patch(c, x, 2.4, 1.55, 3, 0xff1324, 0.55);
        patch(c, x, -4, 2.7, 6, 0xffce9a, 0.4);
      }
      for (let j of [-1, 1]) {
        const lamp = new T.Sprite(
          new T.SpriteMaterial({
            map: soft,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            color: 0xff0835,
            opacity: 0.7,
          }),
        );
        lamp.position.set(0.61 * j, 0.736, 2.34);
        lamp.scale.set(1.88, 0.9, 1);
        c.add(lamp);
      }
      c.traverse((child) => {
        if (child instanceof T.Mesh && !child.material.transparent) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.scene.add(c);
      this.autos.push(c);
    }
    this.resize();
  }
  resize() {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
    const [width, height] = bufferSize(
      this.low ? "low" : this.resolution,
      innerWidth,
      innerHeight,
      devicePixelRatio,
    );
    this.renderer.setSize(width, height, false);
  }
  screen(p: Point, h: number) {
    let v = new T.Vector3(p.x, h, p.z).project(this.cam);
    return { x: 50 + v.x * 50, y: 50 - v.y * 50, behind: v.z > 1 || v.z < -1 };
  }
  draw(g: Game, mix: number, dt: number) {
    let { zone, time, yaw } = g,
      port = zone === "port";
    if (!this.sets.has(zone)) {
      let set = build(zone, this.a, this.renderer instanceof Software);
      this.sets.set(zone, set);
      this.scene.add(set.s);
    }
    this.sets.forEach(({ s }, z) => (s.visible = z === zone));
    let set = this.sets.get(zone)!;
    set.door.children.forEach(
      (m, i) => (m.position.z = 1 + (i ? 1 : -1) * (0.75 + g.door * 1.4)),
    );
    const p = pt(
      T.MathUtils.lerp(g.prev.x, g.p.x, mix),
      T.MathUtils.lerp(g.prev.z, g.p.z, mix),
    );
    this.renderer.shadowMap.enabled = !this.low;
    this.mirror.visible = port && !this.low;
    if (this.mirror.visible)
      (this.mirror.material as T.ShaderMaterial).uniforms.seconds.value = time;
    this.key.position.set(p.x + 9, 14, p.z - 12);
    this.key.target.position.set(p.x, 0, p.z);
    this.scene.background = new T.Color(port ? 0x1e2344 : 0x0a1028);
    this.scene.backgroundIntensity = 0.4;
    this.scene.environment = this.low ? null : this.a.env;
    this.scene.environmentIntensity = !g.power ? 0.08 : port ? 0.38 : 0.135;
    this.scene.fog = new T.FogExp2(
      port ? 0x22293f : 0x0a1028,
      port ? 0.014 : 0.027,
    );
    this.light.position.set(port ? -6 : -3, 2.9, port ? 1 : 0);
    this.light.intensity = port ? 56 + g.door * 65 : 90;
    this.fill.position.set(port ? 6 : 3, 3, port ? -84 : -3);
    if (port && g.car) {
      const ahead = offset(p, 4, g.car.yaw);
      this.fill.position.set(ahead.x, 1.52, ahead.z);
    }
    const lab = zone === "lab",
      dark = lab && !g.power,
      club = zone === "club",
      party = club && g.party > 0;
    this.hemi.intensity = dark ? 0.22 : club ? 0.71 : port ? 0.49 : 1.35;
    this.key.intensity = dark ? 0.24 : club ? 0.66 : port ? 0.81 : 1.38;
    this.key.color.set(port ? 0xffd4ae : lab ? 0x82eaff : 0xff88bf);
    const edge = offset(p, 3.6, yaw);
    this.rim.position.set(
      edge.x + 2 * Math.cos(yaw),
      3,
      edge.z + 2 * Math.sin(yaw),
    );
    this.rim.color.set(dark ? 0xff3515 : club ? 0xb445fa : 0x47caff);
    this.rim.intensity = dark ? 23 : port ? 44 : 56;
    this.light.color.set(
      dark ? 0xff240b : lab ? 0x50dafe : club || port ? 0xff1661 : 0xffc876,
    );
    this.fill.color.set(dark ? 0xff2b13 : port && g.car ? 0xffe6c3 : 0x36efff);
    this.fill.intensity = dark ? 35 : port && g.car ? 24 : 100;
    if (dark) this.fill.position.set(-8, 3, -9);
    if (party) {
      this.light.intensity = 165;
      this.fill.intensity = 145;
      this.fill.position.x = Math.sin(time * 2) * 6;
    }
    set.tubes.forEach((m, i) => {
      (m.material as T.MeshBasicMaterial).color.set(
        dark
          ? 0xff2b11
          : party
            ? i % 2
              ? 0xffd737
              : 0x40fff4
            : lab || i % 2
              ? 0x46efff
              : 0xff2475,
      );
    });
    this.rain.visible = port;
    // Pin rainfall to the neighborhood instead of moving the whole storm with the camera.
    if (port) {
      this.rain.position.set(p.x, 0, p.z);
      const pos = this.rain.geometry.getAttribute("position");
      const mod = (a: number, b: number) => a - b * Math.floor(a / b);
      for (let i = 0; i < (this.low ? 1700 : pos.count); i += 2) {
        const x = mod(this.drops[i * 3] - p.x - time * 1.3 + 18, 36) - 18;
        const z = mod(this.drops[i * 3 + 2] - p.z + 18, 36) - 18;
        const y = mod(this.drops[i * 3 + 1] - time * 12, 15);
        pos.setXYZ(i, x, y, z);
        pos.setXYZ(i + 1, x + 0.023, y + 0.19, z);
      }
      pos.needsUpdate = true;
    }
    this.rain.geometry.setDrawRange(0, this.low ? 1700 : 5200);
    this.pulse.visible = false;
    const hit = g.people[g.selected];
    if (g.effect > 0 && hit && this.flash) {
      let dir = new T.Vector3(hit.x - p.x, 0, hit.z - p.z);
      this.pulse.position.set((hit.x + p.x) / 2, 1.13, (hit.z + p.z) / 2);
      this.pulse.scale.y = dir.length();
      this.pulse.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      );
      this.pulse.visible = true;
    }
    this.blend += (clamp(g.pace / 3) - this.blend) * Math.min(dt * 12, 1);
    while (this.actors.length < g.people.length + 1) {
      let m = person(
        this.a,
        this.actors.length - 1,
        !(this.renderer instanceof Software),
      );
      this.scene.add(m.body);
      this.actors.push(m);
    }
    this.actors.forEach(({ parts, body, outfit, contact }, i) => {
      const n = g.people[i - 1],
        q = i ? n : p;
      if (n && body.userData.guard !== n.guard) {
        body.userData.guard = n.guard;
        if (outfit) outfit(n.guard);
        else
          body.traverse((m) => {
            if (m instanceof T.Mesh && m.material.name === "coat") {
              if (!m.userData.base) m.userData.base = m.material.color.getHex();
              m.material.color.set(n.guard ? 0x15253c : m.userData.base);
            }
          });
      }
      body.visible =
        !!q &&
        (i
          ? n.hp > 0 && (n.guard || dist(q, p) < (this.low ? 17 : 33))
          : !g.car || g.exchange > 0);
      if (!body.visible) return;
      pose(g, i, q, body, parts, this.blend, dt, mix);
      contact.position.y = 0.026 - body.position.y;
    });
    this.autos.forEach((m, i) => {
      let car = i === 2 && g.stage === "ESCAPE" ? g.tail : g.cars[i];
      m.visible = port && !!car;
      if (m.visible) {
        let q = i === g.seat ? p : car;
        m.position.set(q.x, 0, q.z);
        m.rotation.y =
          i === g.seat && !g.exchange
            ? -T.MathUtils.lerp(car.previousYaw, car.yaw, mix)
            : -car.yaw;
        m.rotation.z =
          i === g.seat
            ? (+g.keys.has("KeyD") - +g.keys.has("KeyA")) *
              0.033 *
              clamp(car.speed / 8)
            : 0;
        for (let side of [-1, 1]) {
          let open = i === g.lastCar && side === g.side ? doorOpen(g) : 0;
          m.getObjectByName("door" + side)!.rotation.y = side * open * 1.13;
        }
        for (let wheel of m.children)
          if (wheel.name.startsWith("wheel"))
            wheel.rotation.x -= (car.speed * dt) / 0.36;
      }
    });
    // Follow the handoff between the walking and driving cameras. Shorten
    // immediately on contact, but ease out again after passing a pillar.
    const lerp = T.MathUtils.lerp;
    const phase = T.MathUtils.smoothstep(g.exchange / g.exchangeDuration, 0, 1);
    const seated = g.car ? 1 - phase : phase;
    const from = g.car ? g.exchangePoint : g.cars[g.lastCar];
    const focus = pt(lerp(p.x, from.x, phase), lerp(p.z, from.z, phase));
    const boom = lerp(port ? 3.37 : 3.04, 6.55, seated);
    const end = offset(focus, -boom, yaw);
    const limit = Math.max(0.08, boom * ray(focus, end, zone, 0.16) - 0.09);
    this.arm =
      this.previousZone !== zone || !dt
        ? limit
        : Math.min(limit, lerp(this.arm, limit, 1 - Math.exp(-dt * 7)));
    let eye = offset(focus, -this.arm, yaw),
      at = offset(focus, 2, yaw);
    const shoulder = 0.55 * (1 - seated);
    if (shoulder > 0) {
      const side = offset(eye, shoulder, yaw + Math.PI / 2);
      if (ray(focus, side, zone, 0.14) === 1) {
        eye = side;
        at = offset(at, shoulder, yaw + Math.PI / 2);
      }
      if (this.arm < 0.74) this.actors[0].body.visible = false;
    }
    if (this.shake && (g.hurt > 0.24 || (g.car && g.car.impact > 0.28)))
      eye.x += Math.sin(time * 58) * 0.058;
    this.cam.fov = lerp(56, 62 + Math.abs(g.car?.speed ?? 0) * 0.23, seated);
    this.cam.updateProjectionMatrix();
    this.cam.position.set(
      eye.x,
      1.55 +
        this.arm * lerp(g.pitch, 0.32, seated) +
        seated * Math.max(0, 3 - this.arm) * 0.52,
      eye.z,
    );
    this.cam.lookAt(at.x, lerp(1.55 - g.pitch * 3.34, 0.57, seated), at.z);
    if (
      this.low !== this.previousQuality ||
      this.previousZone !== zone ||
      this.actors.length !== this.lastCount
    ) {
      this.lastCount = this.actors.length;
      this.scene.traverse((obj) => {
        if (
          !(obj instanceof T.Mesh) ||
          !(
            obj.material instanceof T.MeshStandardMaterial ||
            obj.userData.expensive
          )
        )
          return;
        if (!this.low && !obj.userData.expensive) return;
        if (!obj.userData.expensive) {
          const m = obj.material;
          obj.userData.expensive = m;
          obj.userData.cheap = new T.MeshLambertMaterial({
            color: m.color,
            map: m.map,
            emissive: m.emissive,
            vertexColors: m.vertexColors,
            side: m.side,
            transparent: m.transparent,
            opacity: m.opacity,
            alphaTest: m.alphaTest,
          });
          obj.userData.cheap.color = m.color;
          obj.userData.cheap.name = m.name;
        }
        obj.material = this.low ? obj.userData.cheap : obj.userData.expensive;
      });
      this.previousQuality = this.low;
      this.previousZone = zone;
    }
    this.renderer.render(this.scene, this.cam);
    if (!this.low && this.renderer instanceof T.WebGLRenderer)
      this.lens.draw(this.renderer);
    else this.lens.release();
  }
}
