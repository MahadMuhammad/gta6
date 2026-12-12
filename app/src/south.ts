import * as T from "three";
import type { texture } from "./scenery";
type Tools = {
  s: T.Group;
  box: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit?: boolean,
    yaw?: number,
    tilt?: number,
  ) => void;
  rod: (
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    r: number,
    c: number,
  ) => void;
  sign: (
    txt: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: string,
    rot: number,
  ) => void;
  glow: (
    x: number,
    y: number,
    z: number,
    col: number,
    w: number,
    o: number,
  ) => void;
  spill: (
    x: number,
    z: number,
    w: number,
    d: number,
    col: number,
    o: number,
  ) => void;
  texture: typeof texture;
  buildings: T.Material;
  software: boolean;
  rand: () => number;
  concrete: T.MeshStandardMaterial;
};
// A modular frontage is specified in metres along the sill, up, out.
// Positive depth points toward the road, including on east/west faces.
export function southDistrict({
  s,
  box,
  sign,
  rod,
  glow,
  spill,
  texture,
  buildings,
  software,
  rand,
  concrete,
}: Tools) {
  const N = Math.PI,
    E = N / 2,
    S = 0,
    W = -E;
  const graphite = 0x121c31,
    iron = 0x334153,
    apricot = 0xffb064,
    sea = 0x5de7e4,
    scarlet = 0xff4a37,
    lemon = 0xffebaa;
  const tint = [apricot, sea, scarlet, lemon];
  const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");
  // Original glass, grilles, produce displays and garage interiors. Exterior
  // geometry adds parallax and shadows, this atlas provides the fine details.
  const atlas = texture(2048, 1024, (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate((i % 4) * 512, Math.floor(i / 4) * 512);
      c.beginPath();
      c.rect(0, 0, 512, 512);
      c.clip();
      function rect(
        x: number,
        y: number,
        w: number,
        h: number,
        col: string | CanvasGradient,
      ) {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      }
      const gradient = c.createLinearGradient(0, 0, 0, 512);
      gradient.addColorStop(0, "#0e1421");
      gradient.addColorStop(
        0.48,
        [
          "#705356",
          "#544c47",
          "#133944",
          "#563b37",
          "#7f3930",
          "#21374f",
          "#443f43",
          "#131926",
        ][i],
      );
      gradient.addColorStop(1, "#101329");
      rect(0, 0, 512, 512, gradient);
      const lamp = (x: number, y: number, r: number, col: string) => {
        let g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, col + "00");
        c.globalCompositeOperation = "lighter";
        rect(x - r, y - r, r * 2, r * 2, g);
        c.globalCompositeOperation = "source-over";
      };
      if (i === 0 || i === 6) {
        for (let y = 0; y < 512; y += 14) {
          rect(0, y, 512, 4, "#161b28cc");
          rect(0, y + 4, 512, 1, "#d8ddee88");
        }
        c.fillStyle = "#09121fa8";
        c.textAlign = "center";
        c.font = "96px Anton";
        c.fillText(i ? "SOUTH" : "MERCER", 256, 253);
        c.font = '700 34px "Barlow Condensed"';
        c.fillText(i ? "COLD STORAGE" : "•  AUTO REPAIR  •", 256, 306);
        lamp(248, 10, 300, i ? "#195879" : "#c5441a");
      } else if (i === 1) {
        for (let j = 0; j < 2; j++) {
          const x = 82 + j * 292;
          rect(x, 110, 36, 378, "#2c3750");
          rect(x + 9, 134, 6, 291, "#586377");
          rect(x - 48, 47, 124, 6, "#fffede");
          lamp(x, 57, 186, "#9d9775");
        }
        for (let j = 0; j < 7; j++) rect(182, 130 + j * 35, 149, 31, "#9a3936");
        for (let j = 0; j < 4; j++) rect(12, 447 - j * 41, 123, 38, "#16162a");
        rect(288, 343, 165, 136, "#131923");
        rect(278, 338, 179, 11, "#532f29");
        for (let k = 0; k < 11; k++)
          rect(294 + k * 13, 303, 8, 36, k % 3 ? "#be6842" : "#939c8d");
      } else if (i === 3 || i === 4) {
        for (let y of [180, 260, 340]) {
          for (let j = 0; j < 18; j++) {
            rect(
              29 * j,
              y - 65,
              22,
              63,
              ["#8a543c", "#696052", "#625132", "#473537"][
                Math.floor(rand() * 4)
              ],
            );
            rect(29 * j, y - 47, 22, 21, "#ffe1b288");
          }
          rect(0, y, 512, 11, "#230f1a");
        }
        for (let j of [100, 389]) {
          rect(j, 0, 4, 88, "#171324");
          rect(j - 30, 84, 64, 19, "#361328");
          rect(j - 22, 104, 48, 8, "#ffeab4");
          lamp(j, 122, 190, "#fd692a");
        }
        rect(0, 352, 512, 166, "#23131e");
        for (let j = 0; j < 140; j++) {
          c.fillStyle = ["#b45d22", "#ac4721", "#79843b", "#b7953e"][
            Math.floor(rand() * 4)
          ];
          c.beginPath();
          c.arc(rand() * 502, 328 + rand() * 42, 7 + rand() * 7, 0, N * 2);
          c.fill();
        }
        rect(0, 377, 512, 13, "#5a3930");
      } else {
        for (let j = 0; j < 5; j++) {
          const x = 10 + 100 * j;
          rect(x, 0, 3, 512, "#051128");
          rect(x + 16, 78, 66, 9, "#bfd3da");
          lamp(x + 46, 76, 150, i === 7 ? "#7a5531" : "#228ea1");
        }
        for (let j = 0; j < 4; j++) {
          rect(58 + 110 * j, 216, 77, 142, "#111e35");
          rect(69 + 110 * j, 231, 55, 52, "#467188");
          rect(70 + 110 * j, 239, 53, 6, "#b6dddb");
        }
        rect(0, 341, 512, 135, "#131e30");
        rect(0, 339, 512, 6, "#6aa5ab");
      }
      for (let k = 0; k < 1900; k++)
        rect(rand() * 512, rand() * 512, rand() * 2, rand() * 17, "#060d2021");
      if (i === 7) {
        rect(0, 0, 512, 512, gradient);
        for (let j = 0; j < 15; j++) rect(j * 35, 0, 9, 512, "#0b182a");
        lamp(241, 86, 325, "#8b3c43");
        for (let j of [32, 267]) {
          c.strokeStyle = "#d8bd8c";
          c.lineWidth = 4;
          c.strokeRect(j, 27, 212, 455);
          c.beginPath();
          c.arc(j + 106, 180, 77, Math.PI, Math.PI * 2);
          c.lineTo(j + 183, 430);
          c.lineTo(j + 29, 430);
          c.lineTo(j + 29, 180);
          c.stroke();
        }
      } else if (i === 5) {
        rect(0, 0, 512, 512, "#1018367a");
        for (let x = 0; x < 512; x += 48) rect(x, 0, 6, 512, "#050b17ca");
      }
      c.restore();
    }
  });
  atlas.anisotropy = 4;
  const p: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  function wall(x: number, z: number, angle: number) {
    const sn = Math.sin(angle),
      co = Math.cos(angle);
    const X = (u: number, d: number) => x + co * u + sn * d,
      Z = (u: number, d: number) => z - sn * u + co * d;
    function slab(
      u: number,
      y: number,
      d: number,
      w: number,
      h: number,
      b: number,
      color: number,
      lit = false,
    ) {
      box(X(u, d), y, Z(u, d), w, h, b, color, lit, angle);
    }
    function label(
      text: string,
      u: number,
      y: number,
      d: number,
      w: number,
      h: number,
      c: number,
    ) {
      sign(text, X(u, d), y, Z(u, d), w, h, hex(c), angle);
    }
    function pool(u: number, d: number, c: number, opacity: number) {
      spill(X(u, d), Z(u, d), sn ? 7 : 11, sn ? 11 : 7, c, opacity);
    }
    function pane(
      u: number,
      w: number,
      k: number,
      depth = 0.064,
      height = 3.27,
    ) {
      const n = p.length / 3;
      for (let v of [0, 1])
        for (let t of [0, 1]) {
          const a = u + (t - 0.5) * w;
          p.push(X(a, depth), 0.13 + height * v, Z(a, depth));
          uv.push(
            ((k % 4) + 0.01 + 0.98 * t) / 4,
            1 - (Math.floor(k / 4) + 0.99 - 0.98 * v) / 2,
          );
        }
      ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    function row(span: number, count: number, key: number) {
      const w = span / count;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5 - count * 0.5) * w;
        const id = [6, 2, 7, 5, 6, 3, 7, 2][(i + key) % 8];
        // Omit storefront sections behind the three hero bays.
        if (
          (x === -52 && z === 60 && Math.abs(u) < 9.2) ||
          (x === 44 && z === 144 && Math.abs(u + 9) < 9.2) ||
          (x === -30 && z === 108 && Math.abs(u) < 11.5)
        )
          continue;
        slab(u, 1.78, 0.011, w - 0.06, 3.56, 0.057, graphite);
        pane(u, w * 0.93, id);
        slab(u - w * 0.483, 2.1, 0.075, 0.22, 4.2, 0.14, iron);
        slab(u, 3.54, 0.36, w, 0.16, 0.98, iron);
        if (id !== 6) slab(u, 1.7, 0.096, 0.078, 3.34, 0.13, graphite);
        slab(
          u,
          4.56,
          0.075,
          w * 0.953,
          1.68,
          0.17,
          key % 2 ? 0x293a48 : 0x352f39,
        );
        if (i % 4 === 0) {
          slab(u, 4.67, 0.21, w * 0.87, 0.91, 0.22, graphite);
          for (let j = -2; j <= 2; j++)
            slab(u, 4.67 + j * 0.14, 0.346, w * 0.83, 0.032, 0.092, iron);
        } else if (i % 4 === 2) {
          slab(u, 4.42, 0.217, w * 0.8, 0.72, 0.16, 0x141e2a);
          slab(u, 4.44, 0.307, w * 0.75, 0.57, 0.036, 0x80533d, true);
          for (let j = -2; j <= 2; j++)
            slab(u + j * w * 0.146, 4.44, 0.366, 0.054, 0.65, 0.12, graphite);
        }
        if (i % 2 === 1) {
          let col = tint[(i + key) % 4];
          slab(u, 3.43, 0.52, w * 0.55, 0.066, 0.14, col, true);
          if (!software || i % 4 === 1) pool(u, 1.42, col, 0.17);
        }
      }
    }
    function hero(title: string, color: number, pattern: number[]) {
      const n = pattern.length,
        span = n * 4.6;
      slab(0, 2.35, 0.138, span + 0.77, 4.7, 0.27, graphite);
      pattern.forEach((k, i) => {
        const a = 4.6 * (i - (n - 1) * 0.5);
        pane(a, 4.48, k, 0.4, 2.69);
        for (let j of [-1, 1])
          slab(a + j * 2.27, 1.49, 0.34, 0.105, 2.98, 0.38, iron);
        if (k !== 0) slab(a, 1.4, 0.43, 0.078, 2.69, 0.11, graphite);
        slab(a, 2.77, 0.95, 2.23, 0.043, 0.125, color, true);
        slab(a, 0.11, 0.39, 4.57, 0.2, 0.35, graphite);
        if (k === 3 || k === 4) {
          slab(a, 0.64, 0.43, 4.41, 0.119, 0.39, 0x975637);
          for (let j = -3; j <= 3; j++)
            slab(
              a + j * 0.59,
              2.59,
              0.75,
              0.57,
              0.28,
              0.89,
              j % 2 ? 0xd03c35 : 0xe6ad67,
            );
        }
        pool(a, 2.54, color, 0.32);
      });
      slab(0, 2.95, 0.66, span + 0.86, 0.218, 1.35, graphite);
      slab(0, 3.5, 0.58, span + 0.83, 1.09, 0.42, graphite);
      slab(0, 4.13, 0.6, span + 1.17, 0.19, 0.59, iron);
      for (let y of [3.045, 4.01])
        slab(0, y, 0.824, span + 0.71, 0.05, 0.05, color, true);
      label(title, 0, 3.5, 0.875, 8.3, 1.11, color);
      for (let k of [-1, 1]) {
        slab(k * (span / 2 + 0.06), 3.53, 0.7, 0.42, 1.85, 1.19, iron);
        slab(k * (span / 2 - 0.92), 3.51, 0.85, 1.08, 0.09, 0.07, color, true);
      }
      for (let k of [-1, 1]) {
        slab(
          k * (span / 2 + 0.245),
          1.53,
          0.32,
          0.106,
          2.99,
          0.28,
          color,
          true,
        );
        glow(
          X(k * span * 0.42, 1.12),
          3.64,
          Z(k * span * 0.42, 1.12),
          color,
          4,
          0.33,
        );
      }
    }
    return { slab, label, pool, row, hero };
  }
  const roof = new T.InstancedMesh(new T.BoxGeometry(), buildings, 56);
  let id = 0;
  const tower = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base = 0,
  ) => {
    roof.setMatrixAt(
      id++,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, base + h / 2, z),
    );
  };
  for (let i = 0; i < 16; i++) {
    tower(-82 - rand() * 12, 17 + i * 12, 13, 11, 14 + rand() * 30);
    tower(-65 + i * 9, 212 + rand() * 9, 8, 16, 12 + rand() * 28);
  }
  for (let i = 0; i < 8; i++)
    tower(107 + rand() * 18, 40 + i * 20, 14, 14, 24 + rand() * 30);
  for (const [x, z, w, d, h, palette] of [
    [-30, 60, 44, 64, 7, 0],
    [26, 60, 36, 64, 9, 1],
    [-30, 144, 44, 72, 6, 2],
    [26, 144, 36, 72, 7, 3],
  ]) {
    box(
      x,
      h / 2,
      z,
      w,
      h,
      d,
      [0x5e4542, 0x535571, 0x643b45, 0x294858][palette],
    );
    box(x, h + 0.15, z, w + 0.44, 0.3, d + 0.44, iron);
    for (let k of [-1, 1]) {
      wall(x, z + (k * d) / 2, k > 0 ? S : N).row(
        w,
        Math.floor(w / 6),
        palette,
      );
      wall(x + (k * w) / 2, z, k > 0 ? E : W).row(
        d,
        Math.floor(d / 6),
        palette + 2,
      );
      for (let j of [-1, 1]) {
        tower(
          x + k * w * 0.22,
          z + j * d * 0.24,
          w * 0.43,
          d * 0.46,
          11 + Math.round(rand() * (palette === 1 ? 29 : 12)),
          h + 0.28,
        );
      }
    }
  }
  roof.count = id;
  s.add(roof);
  box(-70, 3.1, 104, 4, 6.2, 184, iron);
  box(-38, 3.7, 10, 60, 7.4, 4, graphite);
  wall(-68, 104, E).row(184, 23, 4);
  wall(-38, 12, S).row(60, 9, 7);
  wall(-4, 196, N).row(128, 19, 3);
  wall(26, 12, S).row(36, 6, 6);
  const garage = wall(-52, 60, W);
  garage.hero("MERCER  AUTO", 0xff7442, [0, 1, 2, 0]);
  garage.slab(2.31, 1.64, 0.502, 2.97, 0.87, 0.12, graphite);
  garage.label("SERVICE", 2.31, 1.64, 0.59, 2.9, 0.7, lemon);
  garage.label("TIRES   •   SERVICE   •   TOW", 0, 6.3, 0.31, 10, 0.81, lemon);
  garage.label("OPEN   24 HRS", -13, 4.55, 0.27, 6, 1.05, apricot);
  const market = wall(-30, 108, N);
  market.hero("NIGHT   MARKET", 0xff4f53, [3, 4, 7, 4, 3]);
  market.slab(0, 2.19, 0.54, 3.9, 0.51, 0.13, graphite);
  market.label("OPEN UNTIL 3 AM", 0, 2.19, 0.64, 3.87, 0.54, lemon);
  for (let k = -2; k <= 2; k++) {
    market.slab(
      k * 4.6,
      3.77,
      0.24,
      4.47,
      0.55,
      0.51,
      k % 2 ? scarlet : apricot,
    );
  }
  const ferry = wall(44, 153, E);
  ferry.hero("FERRY   TERMINAL", sea, [7, 2, 5, 7]);
  for (let k of [-1, 1]) {
    ferry.slab(k * 2.3, 1.6, 0.53, 3.28, 0.73, 0.21, graphite);
    ferry.label(
      k < 0 ? "DEPARTURES" : "TICKETS",
      k * 2.3,
      1.61,
      0.67,
      3.17,
      0.66,
      sea,
    );
  }
  ferry.label("ISLANDS    /    DEPARTURES", 0, 6.19, 0.22, 10, 1.02, sea);
  ferry.label("BERTH  04", 16, 4.7, 0.18, 7, 1.2, apricot);
  for (const [x, z, angle, text, color] of [
    [-8, 49, E, "LA ESTRELLA", apricot],
    [8, 39, W, "SOUTH PIER", sea],
    [-8, 133, E, "OASIS", sea],
    [8, 157, W, "HOTEL PACIFIC", scarlet],
    [26, 28, N, "ARCADE  •  24H", scarlet],
    [-30, 28, N, "MOTOR ROW", lemon],
    [26, 108, N, "PORT MERIDIAN", sea],
    [-30, 180, S, "BLUE HOUR", sea],
    [26, 180, S, "SEAFARERS", apricot],
    [-68, 128, E, "BUS DEPOT", scarlet],
    [-68, 33, E, "ROASTERY", lemon],
    [-15, 196, N, "SALTWATER", sea],
    [31, 196, N, "PIER 07", apricot],
    [-38, 12, S, "SOUTH DISTRICT", scarlet],
    [26, 12, S, "NORTH DISTRICT", sea],
    [44, 56, E, "NAUTICA", lemon],
    [-52, 136, W, "COLD STORAGE", apricot],
  ] as const) {
    const front = wall(x, z, angle);
    front.slab(0, 4.65, 0.56, 12.73, 1.77, 0.5, graphite);
    front.slab(0, 5.57, 0.63, 13.14, 0.19, 0.78, iron);
    front.slab(0, 3.85, 0.867, 12.39, 0.043, 0.13, color, true);
    front.label(text, 0, 4.66, 0.87, 9.52, 1.34, color);
    front.pool(0, 1.71, color, 0.32);
  }
  const panes = new T.BufferGeometry();
  panes.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  panes.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  panes.setIndex(ix);
  s.add(new T.Mesh(panes, new T.MeshBasicMaterial({ map: atlas })));
  // Raised lighting fixed to the fascia, well above car roof height.
  for (let z of [35, 82, 118, 173])
    for (const x of [-52, -8, 8, 44]) {
      const k = x === -8 || x === 44 ? 1 : -1;
      box(x + k * 1.36, 5.78, z, 2.86, 0.12, 0.14, iron);
      rod(x, 4.64, z, k * 1.5, 1.14, 0, 0.074, iron);
      box(x + 2.61 * k, 5.65, z, 0.57, 0.16, 0.59, graphite);
      box(x + 2.61 * k, 5.53, z, 0.47, 0.064, 0.36, lemon, true);
      if (!software) glow(x + 2.61 * k, 5.43, z, apricot, 3, 0.62);
      spill(x + 3 * k, z, 8, 11, apricot, 0.21);
    }
  // Four raised strands clear of pedestrians and vehicles.
  for (const x of [-44, -35, -26, -17]) {
    const y = (i: number) => 6.2 - 1.57 * Math.sin((Math.PI * i) / 12);
    for (let i = 0; i < 12; i++) {
      const zz = 92 + (i * 4) / 3;
      rod(x, y(i), zz, 0, y(i + 1) - y(i), 4 / 3, 0.037, graphite);
      if (i > 0) {
        const color = tint[(i + x + 52) % 4];
        box(x, y(i) - 0.18, zz, 0.24, 0.36, 0.23, color, true);
        if (!software && i % 4 === 0)
          glow(x, y(i) - 0.14, zz, color, 1.73, 0.45);
      }
    }
    market.pool(x + 30, 8, scarlet, 0.31);
  }
  // The wharf cranes sit on piers outside the drivable space.
  for (let z of [61, 111, 170]) {
    box(74, 0.1, z, 17, 0.4, 15, graphite);
    for (let k of [-1, 1]) {
      rod(69, 0, z + 5 * k, 4, 21, -4 * k, 0.86, iron);
      rod(79, 0, z + 5 * k, -4, 21, -4 * k, 0.86, iron);
      rod(74, 30, z, 0, -9, 23 * k, 0.085, lemon);
    }
    box(74, 25, z, 1.65, 10, 1.65, iron);
    box(74, 21, z, 2.8, 1.4, 48, 0x9b5731);
    box(74, 30.2, z, 0.48, 0.43, 0.48, scarlet, true);
    box(74, 22, z + 17, 4, 4, 6, iron);
    rod(74, 21, z - 17, 0, -14, 0, 0.093, iron);
    box(74, 6.88, z - 17, 2, 0.5, 3, apricot);
  }
  const slab = concrete.clone();
  for (const name of ["map", "normalMap", "roughnessMap"] as const) {
    slab[name] = slab[name]!.clone();
    slab[name]!.repeat.set(1, 18);
  }
  const walkway = new T.PlaneGeometry(1, 1);
  function curb(x: number, z: number, span: number, alongZ: boolean) {
    const path = new T.Mesh(walkway, slab);
    path.receiveShadow = true;
    path.position.set(x, 0.018, z);
    path.scale.set(2.09, span, 1);
    path.rotation.order = "YXZ";
    path.rotation.set(-E, alongZ ? 0 : E, 0);
    s.add(path);
  }
  for (let x of [-60, 0, 52])
    for (let [z, len] of [
      [60, 64],
      [144, 72],
    ]) {
      for (let k of [-1, 1]) {
        curb(x + k * 6.95, z, len, true);
        box(x + 5.88 * k, 0.031, z, 0.16, 0.06, len, 0x897865);
        box(x + 5.44 * k, 0.014, z, 0.092, 0.018, len, 0xc5c1b2);
      }
      for (let i = -len / 2 + 3; i < len / 2; i += 6)
        box(x, 0.014, z + i, 0.136, 0.018, 2.9, 0xe5bf71);
    }
  for (let z of [20, 100, 188])
    for (let [x, len] of [
      [-30, 44],
      [26, 36],
    ]) {
      for (let k of [-1, 1]) {
        curb(x, z + 6.95 * k, len, false);
        box(x, 0.031, z + 5.88 * k, len, 0.06, 0.16, 0x897865);
        for (let i = -5; i <= 5; i++)
          box(x + i * 0.85, 0.014, z + 4.32 * k, 0.48, 0.018, 2, 0xb5ac98);
      }
      for (let i = -len / 2 + 3; i < len / 2; i += 6)
        box(x + i, 0.014, z, 2.96, 0.018, 0.136, 0xe5bf71);
    }
}
