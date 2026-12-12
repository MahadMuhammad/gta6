import { southDistrict } from "./south";
import { dress } from "./interiors";
import { streetLamps, palms, storefrontZ } from "./street-layout";
import {
  windows,
  palmCrown,
  StreetSigns,
  boulevardBatches,
  streetPools,
  lanePaint,
} from "./street";
import * as T from "three";
import { walls, type Zone } from "./map";
import type { assets } from "./assets";
export type Kit = Awaited<ReturnType<typeof assets>>;
export function texture(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export const soft = texture(96, 96, (c) => {
  let g = c.createRadialGradient(48, 48, 1, 48, 48, 48);
  g.addColorStop(0, "white");
  g.addColorStop(0.24, "#ffffff99");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
});
export function patch(
  parent: T.Object3D,
  x: number,
  z: number,
  w: number,
  d: number,
  color: number,
  opacity = 0.83,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: soft,
      transparent: true,
      color,
      opacity,
      depthWrite: false,
      blending: color ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  m.position.set(x, 0.024, z);
  m.rotation.x = -Math.PI / 2;
  parent.add(m);
  return m;
}
export function build(zone: Zone, a: Kit, software = false) {
  const s = new T.Group(),
    port = zone === "port",
    lab = zone === "lab",
    club = zone === "club";
  const geo = new T.BoxGeometry(),
    batches = new Map<number, T.Matrix4[]>();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    lit = false,
    rot = 0,
    tilt = 0,
  ) {
    let key = lit ? col + 0x1000000 : col;
    if (!batches.has(key)) batches.set(key, []);
    let mat = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(0, rot, tilt, "YXZ"))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batches.get(key)!.push(mat);
  }
  const storeSigns = new StreetSigns();
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: string,
    rot = 0,
  ) {
    let map = texture(768, 192, (c) => {
      c.font =
        text === "M E R I D I A N"
          ? "112px Anton"
          : text === "THE   PELICAN"
            ? "italic 117px Georgia"
            : '700 126px "Barlow Condensed"';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowBlur = 23;
      c.fillStyle = c.shadowColor = color;
      c.fillText(text, 384, 93, 730);
      c.fillStyle =
        port && text.length > 1 && !text.includes("MERIDIAN")
          ? color === "#24edff"
            ? "#d7feff"
            : "#ffe7bc"
          : "#fff4ef";
      c.shadowBlur = 9;
      c.fillText(text, 384, 93, 730);
    });
    if (port) {
      storeSigns.add(map.image, x, y, z, w, h, rot);
      return;
    }
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    m.position.set(x, y, z);
    m.rotation.y = rot;
    s.add(m);
  }
  const pink = 0xff2074,
    ice = 0x42efff,
    ink = 0x11142b,
    slate = 0x32354c;
  let ground = new T.Mesh(
    new T.PlaneGeometry(port ? 128 : 24, port ? 327 : 28),
    port ? a.floor : a.concrete,
  );
  ground.receiveShadow = true;
  ground.rotation.x = -Math.PI / 2;
  if (port) ground.position.set(-4, 0, 32.5);
  s.add(ground);
  const door = new T.Group();
  s.add(door);
  walls[zone].forEach(({ x, z, w, d, h }, i) => {
    if (port && (i === 1 || i >= 5)) return;
    if (port) h = [8, 1, 6, 10, 9, 1.5][i];
    box(x, h / 2, z, w, h, d, i < 4 ? (club ? 0x201638 : slate) : ink);
  });
  const bright = 0xffca82,
    teal = 0x0d6a78,
    navy = 0x090f20;
  const tubes: T.Mesh[] = [];
  let seed = 54738;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function strip(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    let m = new T.Mesh(geo, new T.MeshBasicMaterial({ color }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    s.add(m);
    tubes.push(m);
  }
  function rod(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    r: number,
    color: number,
  ) {
    const dir = new T.Vector3(dx, dy, dz);
    const mat = new T.Matrix4()
      .makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          dir.clone().normalize(),
        ),
      )
      .scale(new T.Vector3(r, dir.length(), r))
      .setPosition(x + dx / 2, y + dy / 2, z + dz / 2);
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color)!.push(mat);
  }
  function glow(
    x: number,
    y: number,
    z: number,
    col: number,
    w: number,
    opacity = 0.45,
  ) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: col,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity,
      }),
    );
    sp.scale.set(w, w, 1);
    sp.position.set(x, y, z);
    s.add(sp);
  }
  if (port) {
    s.add(lanePaint(texture));
    const facade = texture(768, 1024, (c) => {
      c.fillStyle = "#121628";
      c.fillRect(0, 0, 768, 1024);
      for (let j = 0; j < 21; j++) {
        c.fillStyle = "#292a43";
        c.fillRect(0, j * 49, 768, 3);
        for (let k = 0; k < 16; k++) {
          c.fillStyle =
            rand() < 0.27
              ? ["#95b9e4", "#eabc90", "#f5996e", "#a08abb"][
                  Math.floor(rand() * 4)
                ]
              : "#182036";
          c.fillRect(k * 48 + 3, j * 49 + 8, 41, 32);
          c.fillStyle = "#070d2388";
          c.fillRect(k * 48 + 3, j * 49 + 8, 41, rand() * 30);
          c.fillRect(k * 48 + 22, j * 49 + 8, 3, 32);
        }
      }
    });
    const buildings = new T.MeshBasicMaterial({ map: facade });
    const towers = new T.InstancedMesh(geo, buildings, 63);
    s.add(towers);
    for (let i = 0; i < 63; i++) {
      let h = 12 + rand() * 53,
        x = i < 40 ? 92 + rand() * 34 : i % 2 ? -35 : rand() * 82,
        z = i < 40 ? rand() * 220 - 150 : -158 + rand() * 9;
      towers.setMatrixAt(
        i,
        new T.Matrix4()
          .makeScale(8 + rand() * 8, h, 10 + rand() * 8)
          .setPosition(x, h / 2, z),
      );
      box(x, h, z, 7, 0.14, 6, i % 3 ? pink : ice, true);
    }
    const sea = new T.Mesh(
      new T.PlaneGeometry(166, 365),
      new T.MeshStandardMaterial({
        color: 0x1b516a,
        roughness: 0.24,
        metalness: 0.38,
        normalMap: a.floor.normalMap,
      }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(143, -0.6, 31);
    s.add(sea);
    for (let z = -124; z <= 196; z += 4) {
      box(59.98, 0.5, z, 0.15, 1.1, 0.16, slate);
      box(60, 0.9, z, 0.12, 0.12, 4, slate);
      if (z % 12 === 0 && z <= 12) {
        box(51, 0.02, z, 0.16, 0.015, 4, bright);
        box(59.96, 1.09, z, 0.29, 0.12, 0.28, ice, true);
      }
    }
    box(58, 0.79, -46, 4, 1.58, 2, 0xbf5125);
    box(58, 1.89, -46.94, 3.84, 0.67, 0.13, ink);
    for (const x of [56.55, 59.45]) {
      box(x, 2.1, -46.91, 0.09, 0.63, 0.09, slate);
      box(x, 2.45, -46.91, 0.19, 0.17, 0.19, 0xff8e26, true);
      glow(x, 2.48, -47.05, bright, 1.6, 0.68);
    }
    for (let i = 0; i < 6; i++)
      box(
        56.15 + i * 0.65,
        0.78,
        -47.04,
        0.31,
        1.34,
        0.08,
        bright,
        true,
        0,
        -0.44,
      );
    sign("ROAD CLOSED", 58, 1.9, -47.06, 3.4, 0.84, "orange", Math.PI);
    const shops = windows(s, texture, rand);
    shops.pane(-1, 1, 7.47, 1, 3.08);
    // Keep the tree mesh independent of the block and window seed.
    let palmSeed = 19462;
    const crown = new T.InstancedMesh(
      palmCrown(() => {
        palmSeed = (palmSeed * 16807) % 2147483647;
        return palmSeed / 2147483647;
      }),
      new T.MeshLambertMaterial({ color: 0x26483e, side: T.DoubleSide }),
      palms.length,
    );
    let palmIndex = 0;
    s.add(crown);
    const palm = (x: number, z: number, h: number) => {
      let shift = rand() * 0.96 - 0.48;
      rod(x, 0, z, shift, h, 0, 0.195, 0x362a31);
      for (let i = 0; i < 7; i++)
        rod(
          x + shift * (1 - (i * 0.13) / h),
          h - i * 0.13,
          z,
          0,
          0.09,
          0,
          0.38 - i * 0.023,
          0x362a31,
        );
      crown.setMatrixAt(
        palmIndex++,
        new T.Matrix4()
          .makeRotationY(rand() * 6.28)
          .setPosition(x + shift, h, z),
      );
    };
    for (const { x, z } of palms) {
      palm(x, z, 5 + rand() * 3.9);
      box(x, 0.027, z, 0.72, 0.035, 0.72, 0x232734);
      for (const n of [-1, 1])
        box(x + 0.325 * n, 0.05, z, 0.031, 0.045, 0.72, slate);
    }
    for (const { x: px, z: lz } of streetLamps) {
      const dir = Math.sign(px);
      box(px, 2.83, lz, 0.104, 5.66, 0.104, slate);
      box(px, 0.44, lz, 0.22, 0.88, 0.217, navy);
      box(px - dir * 0.66, 5.65, lz, 1.48, 0.082, 0.15, slate);
      rod(px, 5.04, lz, -dir * 0.68, 0.61, 0, 0.047, slate);
      box(dir * 4.1, 5.61, lz, 0.81, 0.16, 0.41, ink);
      box(dir * 4.1, 5.5, lz, 0.65, 0.072, 0.33, bright, true);
      glow(dir * 4.1, 5.41, lz, bright, 3, 0.72);
      if (lz > -25) glow(dir * 4.1, 5.26, lz, bright, 6, 0.18);
      patch(s, dir * 3.94, lz, 7, 10, 0xff9d54, 0.28);
      patch(s, dir * 4.18, lz, 2.5, 4.5, 0xffddb3, 0.13);
    }
    // Pavement cut into slabs, with a shallow curb and storm drains.
    const walk = a.concrete.clone();
    for (const key of ["map", "roughnessMap", "normalMap"] as const) {
      const t = walk[key]!.clone();
      t.repeat.set(0.91, 39);
      walk[key] = t;
    }
    const slabs = new T.PlaneGeometry(2.75, 126);
    for (let side of [-1, 1]) {
      const x = (distance: number) => side * distance,
        axis = (-side * Math.PI) / 2;
      const pavement = new T.Mesh(slabs, walk);
      pavement.position.set(x(6.65), 0.019, -51);
      pavement.rotation.x = -Math.PI / 2;
      pavement.receiveShadow = true;
      s.add(pavement);
      box(x(5.28), 0.024, -51, 0.15, 0.05, 126, 0x83736a);
      for (let z = 11; z > -115; z -= 1.8) {
        box(x(6.65), 0.021, z, 2.74, 0.005, 0.024, ink);
      }
      for (let z = 6; z > -115; z -= 14) {
        box(x(5), 0.025, z, 0.35, 0.015, 0.74, navy);
        for (let k = 0; k < 7; k++)
          box(x(5), 0.036, z + 0.1 * k - 0.3, 0.32, 0.012, 0.036, slate);
      }
      const beam = 0xf5c07b,
        bronze = 0x986441;
      const signage =
        side === 1
          ? [
              "MARINA   TIRE",
              "THE   PELICAN",
              "OCEAN   PHARMACY",
              "MAKO",
              "PARKING",
              "HOTEL   ARCO",
              "BAIT & ICE",
              "PIER COFFEE",
              "CLEAN DATA",
              "POLAR",
              "AIR • WATER",
            ]
          : [
              "M E R I D I A N",
              "LUNA   MOTEL",
              "NIGHT   SWIM",
              "ARCADE",
              "CASA   AZUL",
              "WAVE   FM",
              "PARKING",
              "ORCA",
              "HARBOR   BANK",
              "MAYA",
              "CAFE",
              "PORT   FERRY",
            ];
      for (let i = 0; i < (side < 0 ? 12 : 11); i++) {
        const z = storefrontZ(i),
          h = 6 + Math.floor(rand() * 5) * 3;
        const clubFront = side < 0 && !i,
          laundry = side === 1 && i === 8;
        const shutter = i === 6 || i === 4 || i === 11;
        const col = clubFront
          ? pink
          : laundry
            ? ice
            : [0xe3a564, 0x84bbd8, 0xcd8262, 0xffd8a1, 0xaf9e8c][
                (i + (side === 1 ? 2 : 0)) % 5
              ];
        const palette = [0x534456, 0x434458, 0x414545, 0x706054, 0x383750];
        box(x(8.65), h / 2, z, 1.6, h, 10.56, palette[(i + 1 + side) % 5]);
        for (let y = 5; y < h; y += 3) {
          for (let k = -2; k <= 2; k++) {
            const light = rand() < 0.32,
              zc = z + k * 1.96;
            box(x(7.8), y + 0.8, zc, 0.16, 1.69, 1.56, navy);
            box(
              x(7.7),
              y + 0.8,
              zc,
              0.06,
              1.56,
              1.44,
              light ? (rand() < 0.55 ? 0xc38c61 : 0x668194) : 0x182131,
              light,
            );
            box(x(7.65), y + 0.8, zc, 0.06, 1.62, 0.065, ink);
            if (light)
              box(
                x(7.64),
                y + 1.41,
                zc,
                0.07,
                0.35 + rand() * 0.6,
                1.48,
                slate,
              );
          }
          box(x(7.48), y - 0.28, z, 1, 0.19, 10.45, slate);
          if (i % 2) {
            box(x(7.04), y + 0.49, z, 0.08, 0.07, 10.4, ink);
            for (let j = 0; j < 23; j++)
              box(x(7.04), y + 0.06, z + 5 - j * 0.45, 0.04, 0.91, 0.047, ink);
          }
        }
        box(x(7.78), 1.97, z, 0.16, 3.94, 10.55, navy);
        const pattern = clubFront
          ? 0
          : laundry
            ? 7
            : shutter
              ? 6
              : i === 0
                ? 2
                : [3, 4, 5][(i + (side > 0 ? 2 : 0)) % 3];
        for (let k of [-1, 1]) {
          shops.pane(side, pattern, 7.65, z + 3.36 * k, 3.44);
          for (let offset of [1.62, 5.1])
            box(
              x(7.47),
              1.36,
              z + k * offset,
              0.47,
              2.72,
              0.19,
              clubFront ? bronze : slate,
            );
          if (pattern !== 2 && pattern !== 6) {
            box(x(7.52), 2.14, z + 3.35 * k, 0.23, 0.077, 3.43, navy);
            for (let n of [2.75, 3.96])
              box(x(7.52), 1.33, z + k * n, 0.2, 2.57, 0.059, navy);
          }
          box(x(7.47), 0.1, z + k * 3.35, 0.47, 0.2, 3.54, slate);
          if (clubFront) {
            box(x(7.1), 1.39, z + 1.64 * k, 0.53, 2.82, 0.24, ink);
            box(x(6.81), 1.64, z + 1.64 * k, 0.04, 1.42, 0.038, beam, true);
            glow(x(6.75), 1.68, z + 1.64 * k, bright, 1.08, 0.56);
          }
        }
        if (!clubFront) {
          shops.pane(side, laundry ? 7 : 5, 7.66, z, 3.21);
          for (let k of [-1, 1]) {
            box(x(7.59), 1.26, z + 0.042 * k, 0.08, 2.5, 0.075, navy);
            box(x(7.49), 1.19, z + 0.177 * k, 0.064, 0.46, 0.045, bronze);
            for (const y of [1.03, 1.36])
              box(x(7.58), y, z + 0.177 * k, 0.19, 0.028, 0.03, bronze);
          }
        }
        const canopy = clubFront
          ? 2.5
          : i % 3 === 0
            ? 1.5
            : i % 3 === 1
              ? 0.61
              : 0.4;
        const face = 7.82 - canopy,
          width = clubFront ? 10.08 : i % 3 === 1 ? 9.16 : 8.1;
        box(
          x(7.81 - canopy / 2),
          3.27,
          z,
          canopy,
          1.29,
          10.49,
          i % 2 ? slate : ink,
        );
        box(x(face - 0.01), 3.26, z, 0.057, 1.12, width, navy);
        if (!shutter) {
          sign(
            signage[i],
            x(face - 0.063),
            3.25,
            z,
            clubFront ? 8.9 : laundry ? 8.4 : i % 3 ? 5.41 : 6.91,
            clubFront ? 1.42 : 1.09,
            "#" + col.toString(16),
            axis,
          );
          if (i % 3 === 0 || laundry)
            box(x(face - 0.06), 2.69, z, 0.052, 0.037, width, col, true);
        }
        if (clubFront) {
          for (let r = 0; r < 3; r++) {
            box(
              x(face + 0.25),
              3.92 + r * 0.125,
              z,
              0.88 - r * 0.19,
              0.082,
              10.59 - r * 0.26,
              bronze,
            );
            box(
              x(face - 0.19 + r * 0.1),
              3.94 + r * 0.125,
              z,
              0.027,
              0.032,
              10.31 - r * 0.26,
              pink,
              true,
            );
          }
          for (let j = 0; j < 40; j++) {
            box(
              x(face - 0.065),
              3.79,
              z - 4.82 + j * 0.247,
              0.06,
              0.049,
              0.052,
              beam,
              true,
            );
            box(
              x(face + 0.2),
              2.61,
              z - 4.82 + j * 0.247,
              0.068,
              0.047,
              0.07,
              beam,
              true,
            );
          }
          for (let k of [-1, 1]) {
            box(x(6.56), 3.24, z + 5.25 * k, 2.42, 1.14, 0.1, navy);
            for (let y of [2.69, 3.88])
              box(x(6.56), y, z + 5.32 * k, 2.48, 0.035, 0.049, pink, true);
            sign(
              "VIP",
              -6.51,
              3.26,
              z + 5.33 * k,
              1.38,
              1,
              "#fa215c",
              k > 0 ? 0 : Math.PI,
            );
          }
        }
        if (
          (i === 1 && side === -1) ||
          (i === 2 && side === 1) ||
          (i === 6 && side === 1)
        ) {
          const words = i === 1 ? "MOTEL" : i === 2 ? "RX" : "ICE",
            height = words.length * 0.8 + 0.46;
          const h = i === 1 ? 2.73 : 3.28,
            bz = i === 1 ? z - 2.8 : z + 0.4;
          box(x(5.57), h + height / 2, bz, 1.46, height, 0.34, ink);
          const neon = i === 2 ? 0x57e7cb : i === 1 ? 0xff586d : 0x92b8ef;
          for (let k of [-1, 1]) {
            box(
              x(5.57 + 0.68 * k),
              h + height / 2,
              bz,
              0.048,
              height,
              0.4,
              neon,
              true,
            );
            box(
              x(6.99),
              h + height / 2 + k * 0.34 * height,
              bz,
              1.81,
              0.12,
              0.15,
              slate,
            );
          }
          for (let j = 0; j < words.length; j++)
            sign(
              words[j],
              x(5.57),
              h + height - 0.64 - 0.8 * j,
              bz + 0.2,
              4.52,
              1.03,
              "#" + neon.toString(16),
            );
          glow(x(5.57), h + height / 2, bz + 0.32, neon, 3, 0.27);
          patch(s, x(4.75), bz, 6, 6, neon, 0.25);
        }
        if (side === 1 && (i === 1 || i === 5)) {
          for (let j of [2.68, 3.78])
            box(x(face - 0.083), j, z, 0.068, 0.041, 9.2, ice, true);
          for (let j of [-1, 1]) {
            box(x(7.37), 1.32, z + 5.1 * j, 0.083, 2.44, 0.037, ice, true);
            glow(x(7.2), 1.6, z + 5.1 * j, ice, 1.8, 0.42);
          }
          patch(s, x(5.8), z, 8, 10, 0x31afef, 0.34);
        }
        if (!shutter) patch(s, x(5.7), z, 6, 11, col, clubFront ? 0.44 : 0.17);
      }
    }
    southDistrict({
      s,
      box,
      sign,
      rod,
      glow,
      texture,
      buildings,
      software,
      rand,
      concrete: a.concrete,
      spill: (x, z, w, d, col, a) => patch(s, x, z, w, d, col, a),
    });
    shops.finish();
    // Utility lines sag between buildings over the first junction. Festoon
    // lights pick out the pedestrian crossing at the end of the avenue.
    for (const [z, y] of [
      [-13, 6.5],
      [-39, 7.1],
      [-72, 6.7],
      [-106, 6.2],
    ]) {
      const fall = (n: number) => y - 0.95 * Math.sin((n * Math.PI) / 16);
      for (let k = 0; k < 16; k++) {
        rod(k - 8, fall(k), z, 1, fall(k + 1) - fall(k), 0.0, 0.028, ink);
        if (k && z !== -39) {
          box(k - 8, fall(k) - 0.082, z, 0.046, 0.163, 0.046, ink);
          box(k - 8, fall(k) - 0.189, z, 0.071, 0.094, 0.071, bright, true);
          if (z === -13 && k % 3 === 0)
            glow(k - 8, fall(k) - 0.2, z, bright, 0.97, 0.37);
        }
      }
    }
    // A return at the final intersection closes the exposed back of the sheds.
    box(7.86, 2.1, -112.64, 0.29, 4.2, 4.44, slate);
    sign("PIER  04", 7.67, 2.68, -112.64, 4.21, 1.16, "#ffa031", -Math.PI / 2);

    for (let i = 0; i < 5; i++) {
      let x = 12 + i * 7;
      box(x, 1.9, -115.1, 6.6, 3.8, 0.3, slate);
      for (let j = 0; j < 11; j++)
        box(x, 0.3 + j * 0.3, -115.29, 6.45, 0.05, 0.13, ink);
      box(x, 3.74, -115.35, 4, 0.073, 0.13, ice, true);
    }
    for (let i = 0; i < 12; i++) {
      let z = 5 - i * 10;
      box(44.06, 3.25, z, 0.2, 6.5, 9.94, slate);
      for (let j = 0; j < 7; j++)
        box(
          44.19,
          4,
          z - 3.76 + j * 1.23,
          0.1,
          2.7,
          1.14,
          i % 2 ? teal : 0x813846,
        );
      box(44.27, 5.5, z, 0.23, 0.23, 9.97, navy);
      box(44.41, 5.44, z, 0.09, 0.063, 3.2, i % 4 === 0 ? ice : bright, true);
      if (i % 3 === 0) {
        sign(
          "BERTH   0" + (1 + i / 3),
          44.31,
          3.66,
          z,
          6.1,
          1.46,
          "#c56b31",
          Math.PI / 2,
        );
        glow(44.84, 5.38, z, bright, 3, 0.56);
      }
      patch(s, 45.93, z, 5.36, 7.1, i % 4 === 0 ? ice : bright, 0.19);
    }
    for (let z of [9, -109])
      for (let i = 0; i < 13; i++)
        box(-5.45 + i * 0.9, 0.015, z, 0.43, 0.014, 2.1, 0xbab2a2);

    // Weathered corrugated loading doors opposite the escape bend.
    for (let i = 0; i < 8; i++) {
      let x = -3 + i * 8.4;
      box(x, 2.48, -130.95, 7.93, 4.96, 0.19, ink);
      box(x - 3.83, 2.5, -130.74, 0.33, 5, 0.34, slate);
      for (let y = 0.8; y < 5; y += 0.57)
        box(x, y, -130.82, 7.38, 0.046, 0.17, slate);
      box(x, 5.14, -130.71, 8.4, 0.19, 0.64, slate);
      box(x, 5, -130.58, 1.48, 0.096, 0.12, bright, true);
      glow(x, 4.85, -130.28, bright, 2.6, 0.45);
      patch(s, x, -129.41, 6, 6, bright, 0.22);
    }
    box(1, 4, -130.69, 11, 2, 0.3, 0x152434);
    box(1, 3, -130.52, 11, 0.061, 0.1, 0xff9146, true);
    sign("PIER   04     →", 1, 4, -130.5, 11, 2.6, "#00ffff");
    box(-7.63, 1.31, 1, 0.22, 2.62, 3, pink, true);
    // Recess the entrance and give the sliding panels a border and reveal.
    for (const k of [-1, 1]) {
      box(-7.11, 1.33, 1 + k * 1.49, 0.47, 2.65, 0.055, 0x986441);
      box(-6.84, 1.33, 1 + k * 1.47, 0.059, 2.65, 0.028, pink, true);
      for (let j = -2; j <= 2; j++)
        box(
          -6.2 + k * 0.53,
          2.606,
          1 + j * 0.55,
          0.082,
          0.042,
          0.084,
          bright,
          true,
        );
    }
    box(-7.13, 0.054, 1, 0.53, 0.11, 2.94, navy);
    box(-6.87, 0.095, 1, 0.06, 0.04, 2.94, bright, true);
    for (let i of [-1, 1]) {
      let m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x551236 }));
      m.scale.set(0.15, 2.63, 1.49);
      m.position.set(-7.4, 1.32, 1 + i * 0.75);
      door.add(m);
    }
  } else {
    box(0, 5.05, 0, 24, 0.18, 28, ink);
    for (let i = -11; i <= 11; i += 2)
      box(i, 0.007, 0, 0.017, 0.012, 28, slate);
    for (let i = -13; i < 14; i += 2) box(0, 0.007, i, 24, 0.012, 0.017, slate);
    if (zone === "laundry") {
      sign("EMPLOYEE ACCESS", -4, 3, -7.6, 5, 1.2, "#00ffd5");
      sign("LOADING BAY", 5, 3, -7.6, 5, 1.2, "#ffaa34");
      for (let x of [-4, 5]) {
        box(x, 1.25, -7.82, 3, 2.5, 0.22, ink);
        box(x, 1.32, -7.62, 0.65, 0.8, 0.21, x < 0 ? ice : bright, true);
        patch(s, x, -6, 4, 4, x < 0 ? ice : bright, 0.44);
      }
      for (let i = -3; i <= 3; i++)
        for (let k of [-1, 1]) {
          box(8.56 * k, 1.12, i * 1.51, 1, 2.22, 1.45, 0xedebe3);
          if (software)
            for (const h of [0.56, 1.66]) {
              const m = new T.Mesh(
                new T.CylinderGeometry(0.44, 0.44, 0.12, 20),
                new T.MeshStandardMaterial({ color: teal }),
              );
              m.position.set(8 * k, h, i * 1.51);
              m.rotation.z = Math.PI / 2;
              s.add(m);
            }
        }
      for (let i = 0; i < 8; i++)
        box(0, 1.25 + i * 0.064, 0, 1.1, 0.062, 1, i % 2 ? 0xfdb686 : 0xaaddfa);
      for (let x of [-5, 0, 5]) box(x, 4.9, 0, 0.33, 0.1, 13, 0xfffee5, true);
    } else if (lab) {
      sign("CLEAN DATA     /     COMPUTE   07", 0, 3, -13.83, 13, 2, "#05e7ff");
      for (const { x, z, h, w, d } of walls.lab.slice(6)) {
        for (let k of [-1, 1]) {
          for (let j = 0; j < 13; j++) {
            box(
              x + k * (w * 0.5 + 0.025),
              0.2 + j * 0.193,
              z,
              0.064,
              0.126,
              d * 0.96,
              slate,
            );
            for (let b = 0; b < 3; b++)
              box(
                x + k * (w * 0.5 + 0.066),
                0.2 + j * 0.193,
                z + d * (0.31 - b * 0.05),
                0.058,
                0.045,
                0.044,
                b ? ice : bright,
                true,
              );
          }
          box(
            x + k * (w * 0.5 - 0.17),
            h / 2,
            z + d / 2,
            0.065,
            h,
            0.068,
            ice,
            true,
          );
        }
      }
      for (let k of [-1, 1]) {
        for (let i = 0; i < 16; i++) {
          const z = -13 + i * 1.7;
          box(11.88 * k, 2.2, z, 0.22, 4.4, 1.64, ink);
          for (let j = 0; j < 16; j++) {
            box(11.73 * k, 0.31 + j * 0.243, z, 0.12, 0.19, 1.48, slate);
            box(
              11.64 * k,
              0.31 + j * 0.243,
              z + 0.48,
              0.08,
              0.054,
              0.29,
              j % 4 ? ice : bright,
              true,
            );
          }
        }
        for (let x of [1.4, 6, 10]) {
          strip(k * x, 4.8, 0, 0.19, 0.09, 27, ice);
          box(k * x, 0.025, 0, 0.044, 0.01, 27, ice, true);
        }
        for (let i = 0; i < 8; i++)
          rod(1.6 * k + i * 0.2, 4.5, -13, 0, 0, 26, 0.1, slate);
      }
      box(0, 1.65, 4.43, 2.36, 0.91, 0.12, teal);
      if (software) sign("APEX   /   01", 0, 1.68, 4.84, 2.29, 0.65, "#00ffff");
      box(-10, 1.7, -10, 1.38, 2.61, 1.22, 0xe2ab47);
      box(-8.9, 1.37, -10, 0.3, 1.21, 0.9, bright, true);
      sign("POWER", -9, 3.26, -10, 3, 0.83, "#ffaa00");
      patch(s, -8, -10, 5, 6, bright, 0.5);
    } else {
      sign("M E R I D I A N", 0, 3.15, -13.8, 15, 3.6, "#ff168b");
      for (let k of [-1, 1]) {
        for (let i = 0; i < 16; i++) {
          let z = i * 1.7 - 13;
          box(k * 11.78, 2.38, z, 0.48, 4.8, 1.52, i % 2 ? 0x440e34 : 0x261633);
          strip(k * 11.41, 2.43, z, 0.15, 4.8, 0.1, i % 2 ? pink : ice);
        }
        for (let j = 0; j < 5; j++)
          box(0, 1.88 + j * 0.53, -13.92, 22, 0.08, 0.15, pink, true);
      }
      for (let j = 0; j < 13; j++) {
        strip(0, 4.87, -12 + j * 2, 21, 0.09, 0.1, j % 2 ? pink : ice);
        for (let k = 0; k < 7; k++)
          box(
            -5.8 + k * 1.9,
            0.02,
            -6 + j,
            0.034,
            0.02,
            1,
            j % 2 ? pink : ice,
            true,
          );
      }
      for (let j = 0; j < 24; j++)
        box(
          -9,
          1.76,
          -0.3 + rand() * 5,
          0.18,
          0.48,
          0.19,
          j % 2 ? bright : teal,
        );
      box(-7.39, 1.4, 4, 0.35, 1.1, 1, ice, true);
      sign("PARTY MODE", -7.2, 2.19, 4, 4, 1, "#00ffff");
      box(0, 1.65, -10.4, 1.63, 0.51, 0.74, 0x955723);
      for (let j of [-1, 1])
        box(j * 0.49, 1.65, -10.4, 0.1, 0.53, 0.78, bright, true);
      for (let i = 0; i < 7; i++)
        patch(
          s,
          rand() * 14 - 7,
          rand() * 18 - 9,
          6,
          10,
          i % 2 ? pink : ice,
          0.35,
        );
    }
  }
  if (!port && !software) dress(s, zone, texture, box, patch);
  storeSigns.draw(s, texture);
  if (port && !software) {
    boulevardBatches(s, geo, batches);
    streetPools(s, soft);
  } else
    for (let [key, list] of batches) {
      let inst = new T.InstancedMesh(
        geo,
        key >= 0x1000000
          ? new T.MeshBasicMaterial({ color: key - 0x1000000 })
          : new T.MeshStandardMaterial({ color: key }),
        list.length,
      );
      if (key < 0x1000000) {
        inst.castShadow = !port;
        inst.receiveShadow = true;
      }
      list.forEach((m, i) => inst.setMatrixAt(i, m));
      s.add(inst);
    }
  return { s, door, tubes };
}
