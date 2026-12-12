import * as T from "three";
import { walls, type Zone } from "./map";
type Paint = (
  w: number,
  h: number,
  f: (c: CanvasRenderingContext2D) => void,
) => T.CanvasTexture;
type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  lit?: boolean,
) => void;
type Patch = (
  s: T.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  color: number,
  opacity: number,
) => unknown;

// Use repeated panel textures at the scale of the object. Each group of
// panels shares one draw call, with rims, handles and rails in the box batch.
export function dress(
  s: T.Group,
  zone: Zone,
  paint: Paint,
  box: Box,
  patch: Patch,
) {
  const steel = 0x48566a,
    edge = 0x9ca8af,
    dark = 0x101227,
    brass = 0xb88853;
  const wallsHere = walls[zone];
  const lab = zone === "lab";
  function panels(t: T.Texture, metalness = 0.25, lit = false) {
    const matrices: T.Matrix4[] = [];
    return {
      add(x: number, y: number, z: number, w: number, h: number, yaw = 0) {
        matrices.push(
          new T.Matrix4()
            .makeRotationY(yaw)
            .scale(new T.Vector3(w, h, 1))
            .setPosition(x, y, z),
        );
      },
      finish() {
        const m = new T.InstancedMesh(
          new T.PlaneGeometry(),
          lit
            ? new T.MeshBasicMaterial({ map: t })
            : new T.MeshStandardMaterial({
                map: t,
                roughness: 0.41,
                metalness,
              }),
          matrices.length,
        );
        matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
        m.receiveShadow = !lit;
        s.add(m);
      },
    };
  }
  const gradient = (
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    ...colors: string[]
  ) => {
    const g = c.createLinearGradient(0, 0, w, h);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    return g;
  };
  if (zone === "laundry") {
    const washer = panels(
      paint(512, 384, (c) => {
        c.fillStyle = gradient(
          c,
          320,
          384,
          "#b8bfbe",
          "#f7f6ec",
          "#b0bab6",
          "#ededec",
        );
        c.fillRect(0, 0, 512, 384);
        c.fillStyle = "#47565c";
        c.fillRect(8, 5, 496, 3);
        c.fillRect(10, 375, 490, 4);
        c.fillStyle = "#213038";
        c.fillRect(388, 52, 98, 134);
        c.fillStyle = "#78ffec";
        c.font = "bold 29px monospace";
        c.fillText("0:32", 401, 89);
        for (let i = 0; i < 3; i++) {
          c.fillStyle = i === 1 ? "#289b99" : "#969f91";
          c.fillRect(405 + i * 26, 122, 19, 19);
        }
        c.fillStyle = "#596967";
        for (let i = 0; i < 9; i++) c.fillRect(414, 260 + i * 7, 58, 4);
        const ring = (r: number, color: string | CanvasGradient) => {
          c.fillStyle = color;
          c.beginPath();
          c.arc(220, 191, r, 0, Math.PI * 2);
          c.fill();
        };
        ring(169, "#5d7378");
        ring(
          163,
          gradient(
            c,
            184,
            325,
            "#a1b2c0",
            "#fff",
            "#48505c",
            "#e8ebef",
            "#8b9fa3",
          ),
        );
        ring(137, "#162532");
        ring(
          126,
          gradient(c, 224, 311, "#0e2932", "#456679", "#172535", "#071627"),
        );
        c.save();
        c.clip();
        for (let j = 0; j < 26; j++) {
          c.fillStyle = ["#7a928f", "#708b97", "#354353", "#a5b0aa", "#355360"][
            j % 5
          ];
          c.beginPath();
          c.ellipse(
            114 + ((j * 93) % 231),
            208 + ((j * 57) % 128),
            57,
            31,
            j * 0.45,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        c.fillStyle = gradient(
          c,
          162,
          285,
          "#a9e9ffc7",
          "#67c9f338",
          "#091430c7",
        );
        c.fillRect(0, 0, 512, 384);
        c.fillStyle = "#d7fcff62";
        c.translate(130, 40);
        c.rotate(0.42);
        c.fillRect(42, 0, 39, 211);
        c.fillRect(94, 0, 10, 178);
        c.restore();
        c.fillStyle = "#111c24";
        c.fillRect(345, 137, 33, 99);
        c.fillStyle = "#b9c1c2";
        c.fillRect(351, 142, 24, 88);
      }),
      0.28,
    );
    for (const k of [-1, 1]) {
      for (let i = -3; i <= 3; i++)
        for (const y of [0.56, 1.66]) {
          washer.add(8.035 * k, y, i * 1.51, 1.454, 1.084, (-k * Math.PI) / 2);
          box(
            8.003 * k,
            y + 0.22,
            i * 1.51 + k * 0.538,
            0.08,
            0.086,
            0.205,
            0x70d2c0,
            true,
          );
        }
      for (let j = 0; j < 3; j++)
        box(
          7.87 * k,
          2.42 + j * 0.148,
          0,
          0.09,
          0.09,
          12,
          j === 1 ? 0xa7593b : edge,
        );
      for (let i = -3; i <= 3; i++)
        box(7.87 * k, 2.58, i * 1.51, 0.123, 0.48, 0.065, steel);
      box(k * 5.12, 4.93, 0, 0.65, 0.13, 13.31, steel);
      box(k * 5.1, 4.8, 0, 0.38, 0.078, 12.8, 0xfff7d9, true);
      patch(s, k * 6.35, 0, 5, 17, 0xffedcc, 0.28);
      for (const x of [-4, 5]) {
        box(x + k * 1.47, 1.28, -7.645, 0.097, 2.56, 0.16, edge);
        box(x + k * 0.69, 1.13, -7.585, 0.08, 0.58, 0.09, edge);
      }
    }
    washer.finish();
    box(0, 1.193, 0, 3.1, 0.09, 4.08, edge);
    for (let j = -7; j <= 7; j++)
      box(j * 0.185, 0.6, 2.011, 0.159, 1.05, 0.024, steel);
    for (let i = 0; i < 5; i++) {
      box(
        -0.78,
        1.277 + i * 0.094,
        1.18,
        0.89,
        0.091,
        0.71,
        i % 2 ? 0xe2dcc7 : 0x78abad,
      );
      box(
        0.86 + i * 0.095,
        1.46,
        1.12,
        0.08,
        0.451,
        0.34,
        i % 2 ? 0x689dce : 0xd0642e,
      );
    }
    for (const x of [-4, 5])
      for (let j = 0; j < 6; j++)
        box(x, 0.36 + j * 0.077, -7.681, 0.93, 0.033, 0.09, steel);
    return;
  }
  for (const b of wallsHere.slice(4))
    patch(s, b.x, b.z, b.w + 3, b.d + 3, 0, 0.86);
  if (lab) {
    const racks = panels(
      paint(384, 768, (c) => {
        c.fillStyle = gradient(c, 384, 640, "#8195a0", "#141b29", "#2f3f4e");
        c.fillRect(0, 0, 384, 768);
        for (let i = 0; i < 14; i++) {
          const y = i * 53 + 12;
          c.fillStyle = "#070f18";
          c.fillRect(15, y, 354, 48);
          c.fillStyle = "#374659";
          c.fillRect(32, y + 3, 319, 38);
          c.fillStyle = "#101925";
          for (let j = 0; j < 62; j++) c.fillRect(38 + j * 4, y + 8, 2.5, 26);
          c.fillStyle = "#a6b1be";
          c.fillRect(19, y + 9, 5, 27);
          c.fillRect(358, y + 9, 5, 27);
          c.fillStyle = "#090b16";
          c.fillRect(293, y + 8, 51, 26);
          c.fillStyle = i % 5 ? "#43fff2" : "#ffe199";
          c.fillRect(299, y + 14, 24, 4);
          c.fillRect(299, y + 25, 9, 4);
        }
      }),
    );
    for (const b of walls.lab.slice(6)) {
      for (const k of [-1, 1]) {
        const z = b.z + k * (b.d * 0.5 + 0.008);
        racks.add(
          b.x,
          b.h * 0.5,
          z,
          b.w - 0.09,
          b.h - 0.07,
          k > 0 ? 0 : Math.PI,
        );
        for (let j = 1; j <= 6; j++)
          box(
            b.x + k * 0.32 * b.w,
            b.h * (j / 7),
            z + k * 0.015,
            0.128,
            0.026,
            0.016,
            j === 4 ? 0xfca145 : 0x53cfed,
            true,
          );
      }
    }
    racks.finish();
    const display = panels(
      paint(768, 304, (c) => {
        c.fillStyle = "#031726";
        c.fillRect(0, 0, 768, 304);
        c.fillStyle = "#58f5dd";
        c.fillRect(21, 30, 9, 175);
        c.font = "bold 35px monospace";
        c.fillText("CLEAN DATA    /    VAULT 07", 55, 65);
        c.fillStyle = "#dfefff";
        c.font = "bold 106px monospace";
        c.fillText("APEX", 51, 182);
        for (let i = 0; i < 45; i++) {
          c.fillStyle = i % 4 === 0 ? "#ceffff" : "#188797";
          c.fillRect(
            413 + i * 7,
            173 - ((i * 71) % 69),
            5,
            15 + ((i * 71) % 69),
          );
        }
        c.fillStyle = "#6096a1";
        c.fillRect(25, 226, 710, 2);
        c.font = "bold 24px monospace";
        c.fillText("LOCAL ARCHIVE             M E R I D I A N", 32, 270);
      }),
      0,
      true,
    );
    display.add(0, 1.68, 4.91, 2.27, 0.862);
    display.finish();
    box(0, 1.68, 4.825, 2.4, 0.99, 0.154, steel);
    box(0, 1.19, 4.91, 2.52, 0.082, 0.43, edge);
    box(0, 1.25, 5.04, 1.49, 0.05, 0.28, dark);
    for (let k = -1; k <= 1; k++)
      box(k * 0.83, 0.58, 4.819, 0.769, 0.99, 0.046, steel);
    for (let j = 0; j < 5; j++)
      box(0, 0.23 + 0.066 * j, 4.858, 2.18, 0.027, 0.03, dark);
    for (let k of [-1, 1]) {
      box(k * 1.42, 0.72, 4.835, 0.043, 1.43, 0.064, 0x5bced5, true);
      for (let i = 0; i < 6; i++)
        box(k * 2.1, 4.4, -10 + 4 * i, 2.03, 0.082, 0.17, steel);
      for (let i = 0; i < 5; i++)
        box(
          -8 + k * 0.89,
          0.034,
          -11.32 + i * 0.61,
          0.091,
          0.02,
          0.31,
          0xffad3a,
          true,
        );
    }
    return;
  }
  // Fluted brass and leather banquettes, frosted bar and stage monitor stacks.
  const cloth = panels(
    paint(512, 256, (c) => {
      c.fillStyle = "#180e1d";
      c.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 12; i++) {
        const x = i * 43;
        c.save();
        c.translate(x, 0);
        c.fillStyle = gradient(
          c,
          42,
          0,
          "#32192a",
          "#994958",
          "#693049",
          "#160e22",
        );
        c.fillRect(0, 0, 42, 253);
        c.restore();
      }
      c.fillStyle = gradient(
        c,
        0,
        256,
        "#fee7df32",
        "transparent",
        "#0e06157a",
      );
      c.fillRect(0, 0, 512, 256);
    }),
    0.06,
  );
  for (const b of walls.club.slice(4)) {
    for (let k of [-1, 1]) {
      cloth.add(
        b.x,
        b.h / 2,
        b.z + k * (b.d / 2 + 0.006),
        b.w,
        b.h - 0.15,
        k > 0 ? 0 : Math.PI,
      );
      cloth.add(
        b.x + k * (b.w / 2 + 0.006),
        b.h / 2,
        b.z,
        b.d,
        b.h - 0.15,
        (k * Math.PI) / 2,
      );
      box(b.x, b.h - 0.09, b.z + k * b.d * 0.5, b.w, 0.038, 0.036, brass);
    }
    box(b.x, b.h + 0.016, b.z, b.w + 0.11, 0.081, b.d + 0.11, brass);
    box(b.x, b.h + 0.064, b.z, b.w + 0.16, 0.072, b.d + 0.16, steel);
    box(b.x, 0.134, b.z + b.d * 0.5, b.w, 0.032, 0.061, 0xff437b, true);
  }
  cloth.finish();
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(6.36 * k, 1.18 + i * 0.57, -12.4, 1.41, 0.54, 1.21, dark);
      box(6.36 * k, 1.18 + i * 0.57, -11.78, 1.21, 0.44, 0.03, steel);
      for (let j = 0; j < 6; j++)
        box(
          6.36 * k,
          1.03 + i * 0.57 + 0.063 * j,
          -11.748,
          1.17,
          0.039,
          0.03,
          dark,
        );
    }
    box(6.36 * k, 0.48, -12.4, 1.73, 0.96, 1.37, dark);
    for (let j = 0; j < 6; j++)
      box(
        k * 2.1,
        1.58,
        -10.28 + j * 0.21,
        1.24,
        0.07,
        0.104,
        j % 2 ? dark : steel,
      );
    for (let j = 0; j < 9; j++)
      box(
        k * 2.1 - 0.51 + j * 0.12,
        1.63,
        -10.18,
        0.054,
        0.034,
        0.087,
        j % 3 ? 0x53cfed : 0xff437b,
        true,
      );
  }
  for (let j = 0; j < 4; j++)
    box(-9, 1.93 + j * 0.55, 2, 0.53, 0.058, 5.44, brass);
  for (let j = 0; j < 48; j++) {
    const z = -0.4 + (j % 12) * 0.44,
      y = 2.125 + Math.floor(j / 12) * 0.55;
    box(-8.93, y, z, 0.19, 0.34, 0.17, j % 3 ? 0x106056 : brass);
    box(-8.93, y + 0.205, z, 0.095, 0.12, 0.091, edge);
  }
}
