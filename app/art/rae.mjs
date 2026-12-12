// Original fitted workwear, fingerless gloves and denim, built at the same
// local joint pivots as the compact background cast. Run from app/.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import { execFileSync } from "node:child_process";
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend();
    });
  }
};
const PI = Math.PI,
  { sin, cos } = Math,
  scene = new T.Scene();
const palette = {
  coat: [0x24565a, 0.43],
  shell: [0xffffff, 0.47],
  leather: [0x11272b, 0.45],
  seam: [0x547172, 0.65],
  skin: [0xb96c47, 0.73],
  lip: [0x8a3432, 0.64],
  white: [0xc9a48e, 0.64],
  jean: [0x343852, 0.84],
  pocket: [0x282d45, 0.78],
  stitching: [0x8f745b, 0.69],
  trim: [0x14131a, 0.49],
  sole: [0x25202a, 0.77],
  metal: [0xeaa756, 0.28, 0.76],
  hair: [0x210e14, 0.61],
  locks: [0x401f1e, 0.56],
  braid: [0x2e1518, 0.53],
};
const textured = ["shell", "hair", "jean", "coat"];
let mats = {},
  tris = 0;
const joint = (p, name, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  p.add(g);
  g.name = name;
  g.position.set(x, y, z);
  g.userData.batches = new Map();
  return g;
};
function add(p, key, g) {
  let map = p.userData.batches;
  if (!map.has(key)) map.set(key, []);
  if (!textured.includes(key)) g.deleteAttribute("uv");
  map.get(key).push(g);
  tris += g.index.count / 3;
}
function bake(p) {
  for (let child of p.children) bake(child);
  for (const [key, geos] of p.userData.batches) {
    let [color, roughness, metalness = 0.035] = palette[key];
    if (textured.includes(key)) color = 0xffffff;
    const mat = (mats[key] ??= new T.MeshStandardMaterial({
      color,
      name: key,
      roughness,
      metalness,
    }));
    let mesh = new T.Mesh(mergeGeometries(geos), mat);
    p.add(mesh);
  }
  delete p.userData.batches;
}
// Loft a stack of local cross sections, with optional irregular cloth folds.
function loft(p, key, rows, n = 14, fold = 0, shape = 1) {
  const pos = [],
    uv = [],
    idx = [];
  const power = (x) => Math.sign(x) * Math.pow(Math.abs(x), shape);
  rows.forEach(([y, w, d, z = 0, x = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * 2 * PI;
      const b = j === 0 || j === rows.length - 1 ? 0 : fold;
      const ripple =
        1 +
        b *
          (0.065 * cos(a * 5 + 3 * y) +
            0.035 * sin(a * 8 + 18 * y) +
            0.048 * sin(53 * y + 3 * a));
      pos.push(
        x + w * power(sin(a)) * ripple,
        y + b * (0.008 * sin(2 * a + j * 0.18) + 0.005 * cos(3 * a - j * 0.24)),
        z + d * power(cos(a)) * ripple,
      );
      uv.push(
        i / n,
        key === "shell"
          ? (0.52 - y) * 2
          : (rows.at(-1)[0] - y) / (rows.at(-1)[0] - rows[0][0] || 1),
      );
      const v = j * (n + 1) + i;
      if (j && i < n) idx.push(v - n - 1, v - n, v, v, v - n, v + 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const norm = g.attributes.normal;
  for (let j = 0; j < rows.length; j++) {
    let v = j * (n + 1),
      q = new T.Vector3()
        .fromBufferAttribute(norm, v)
        .add(new T.Vector3().fromBufferAttribute(norm, v + n))
        .normalize();
    for (let k of [v, v + n]) norm.setXYZ(k, q.x, q.y, q.z);
  }
  add(p, key, g);
}
function oval(p, key, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0, n = 9) {
  add(
    p,
    key,
    new T.SphereGeometry(1, n, Math.ceil(n * 0.64))
      .scale(w, h, d)
      .rotateX(rx)
      .rotateZ(rz)
      .rotateY(ry)
      .translate(x, y, z),
  );
}
function line(p, key, r, pts, segments = 5, n = 5) {
  add(
    p,
    key,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
      segments,
      r,
      n,
      false,
    ),
  );
}
function box(p, key, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  add(
    p,
    key,
    new T.BoxGeometry(w, h, d)
      .rotateX(rx)
      .rotateZ(rz)
      .rotateY(ry)
      .translate(x, y, z),
  );
}
const root = joint(scene, "Rae"),
  body = joint(root, "torso", 0, 0.91),
  head = joint(body, "head", 0, 0.48),
  bun = joint(head, "bun");
loft(
  body,
  "jean",
  [
    [-0.111, 0.047, 0.076, 0.008],
    [-0.074, 0.158, 0.12, 0.014],
    [-0.032, 0.187, 0.129, 0.014],
    [0.009, 0.191, 0.135, 0.012],
    [0.046, 0.163, 0.119],
    [0.068, 0.152, 0.098],
    [0.084, 0.01, 0.01],
  ],
  24,
);
loft(
  body,
  "trim",
  [
    [0.027, 0.186, 0.134, 0.008],
    [0.031, 0.19, 0.135, 0.008],
    [0.068, 0.177, 0.128, 0.003],
    [0.07, 0.166, 0.119],
  ],
  20,
);
box(body, "metal", 0, 0.053, -0.13, 0.061, 0.039, 0.01);
box(body, "leather", 0, 0.053, -0.137, 0.045, 0.024, 0.006);
loft(
  body,
  "shell",
  [
    [0.066, 0.15, 0.096],
    [0.073, 0.167, 0.126],
    [0.102, 0.176, 0.133],
    [0.112, 0.181, 0.144, 0.003],
    [0.131, 0.183, 0.142, 0.002],
    [0.156, 0.168, 0.126],
    [0.163, 0.163, 0.121],
    [0.18, 0.169, 0.131],
    [0.211, 0.161, 0.125, -0.003],
    [0.261, 0.177, 0.142, -0.011],
    [0.294, 0.184, 0.153, -0.021],
    [0.327, 0.191, 0.161, -0.019],
    [0.378, 0.196, 0.141, -0.009],
    [0.407, 0.201, 0.128],
    [0.429, 0.213, 0.115, 0.002],
    [0.445, 0.201, 0.107],
    [0.46, 0.163, 0.096],
    [0.472, 0.113, 0.09],
    [0.477, 0.065, 0.077],
    [0.479, 0.001, 0.001],
  ],
  28,
  0.47,
  0.91,
);
loft(
  body,
  "leather",
  [
    [0.061, 0.156, 0.122],
    [0.069, 0.173, 0.132],
    [0.096, 0.177, 0.139],
    [0.104, 0.174, 0.136],
  ],
  24,
);
loft(
  body,
  "leather",
  [
    [0.446, 0.154, 0.117],
    [0.47, 0.134, 0.108],
    [0.502, 0.121, 0.104],
    [0.519, 0.104, 0.093],
    [0.518, 0.077, 0.079],
    [0.46, 0.073, 0.067],
  ],
  20,
  0.42,
);
loft(
  body,
  "coat",
  [
    [0.499, 0.12, 0.1],
    [0.51, 0.119, 0.104],
    [0.516, 0.114, 0.102],
    [0.522, 0.081, 0.082],
  ],
  20,
);
box(body, "metal", 0, 0.39, -0.154, 0.012, 0.043, 0.008, 0.33);
for (let s of [-1, 1]) {
  box(
    body,
    "pocket",
    s * 0.102,
    0.053,
    0.112,
    0.021,
    0.055,
    0.015,
    0,
    0,
    s * 0.46,
  );
}
loft(
  head,
  "skin",
  [
    [-0.02, 0.059, 0.064],
    [0.063, 0.052, 0.054, -0.004],
    [0.077, 0.053, 0.061, -0.012],
    [0.086, 0.052, 0.08, -0.029],
    [0.093, 0.051, 0.084, -0.034],
    [0.106, 0.054, 0.087, -0.032],
    [0.129, 0.068, 0.089, -0.026],
    [0.16, 0.078, 0.094, -0.021],
    [0.179, 0.084, 0.096, -0.019],
    [0.196, 0.082, 0.094, -0.014],
    [0.21, 0.084, 0.101, -0.011],
    [0.237, 0.087, 0.099, -0.009],
    [0.269, 0.083, 0.093, -0.006],
    [0.305, 0.064, 0.075, -0.004],
    [0.321, 0, 0],
  ],
  22,
  0,
  0.87,
);
loft(
  head,
  "skin",
  [
    [0.145, 0.011, 0.016, -0.108],
    [0.152, 0.018, 0.016, -0.115],
    [0.162, 0.012, 0.018, -0.118],
    [0.19, 0.008, 0.013, -0.107],
    [0.21, 0.007, 0.009, -0.101],
  ],
  12,
);
oval(head, "lip", 0, 0.124, -0.1165, 0.023, 0.005, 0.004);
oval(head, "lip", 0, 0.117, -0.117, 0.018, 0.004, 0.004);
for (let s of [-1, 1]) {
  oval(head, "skin", s * 0.082, 0.163, -0.007, 0.013, 0.027, 0.019, 0, 0.16);
  oval(head, "lip", s * 0.093, 0.167, -0.009, 0.003, 0.014, 0.009);
  oval(
    head,
    "white",
    s * 0.034,
    0.185,
    -0.107,
    0.015,
    0.006,
    0.005,
    s * 0.13,
    0,
    -s * 0.26,
  );
  oval(head, "hair", s * 0.033, 0.185, -0.111, 0.006, 0.006, 0.003);
  line(
    head,
    "hair",
    0.0024,
    [
      [s * 0.018, 0.184, -0.111],
      [s * 0.033, 0.191, -0.111],
      [s * 0.053, 0.189, -0.103],
    ],
    5,
  );
  line(
    head,
    "hair",
    0.004,
    [
      [s * 0.014, 0.202, -0.112],
      [s * 0.041, 0.212, -0.105],
      [s * 0.061, 0.205, -0.09],
    ],
    6,
  );
  add(
    head,
    "metal",
    new T.TorusGeometry(0.018, 0.002, 5, 15)
      .rotateY(s * 0.58)
      .translate(0.09 * s, 0.129, -0.011),
  );
}
loft(
  head,
  "hair",
  [
    [0.093, 0.032, 0.021, 0.041],
    [0.11, 0.056, 0.036, 0.04],
    [0.15, 0.073, 0.061, 0.04],
    [0.198, 0.09, 0.076, 0.032],
    [0.236, 0.099, 0.102, 0.005],
    [0.26, 0.093, 0.112, -0.001],
    [0.285, 0.089, 0.107],
    [0.316, 0.072, 0.088],
    [0.339, 0.04, 0.049],
    [0.345, 0, 0],
  ],
  32,
  0.24,
);
for (let s of [-1, 1]) {
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) * 1.53) / 9;
    line(
      head,
      i % 3 ? "braid" : "hair",
      0.0043,
      [
        [s * 0.046 * sin(a), 0.119, 0.04 + 0.03 * cos(a)],
        [s * 0.077 * sin(a), 0.164, 0.04 + 0.059 * cos(a)],
        [s * 0.09 * sin(a), 0.219, 0.017 + 0.09 * cos(a)],
        [s * 0.081 * sin(a), 0.271, 0.018 + 0.093 * cos(a)],
        [s * 0.049 * sin(a), 0.31, 0.042 + 0.059 * cos(a)],
        [s * 0.022 * sin(a), 0.329, 0.086],
      ],
      9,
      4,
    );
  }
  for (let j = 0; j < 8; j++) {
    let t = j / 7;
    line(
      head,
      j % 2 ? "braid" : "hair",
      0.0048,
      [
        [s * (0.02 + 0.055 * t), 0.31 - 0.125 * t, -0.088 + 0.056 * t],
        [s * (0.067 + 0.031 * t), 0.299 - 0.119 * t, -0.03],
        [s * (0.07 + 0.02 * t), 0.313 - 0.102 * t, 0.052],
        [s * 0.049, 0.325 - 0.032 * t, 0.088],
        [s * 0.019, 0.342, 0.096],
      ],
      8,
    );
  }
  line(
    head,
    "braid",
    0.005,
    [
      [s * 0.065, 0.247, -0.08],
      [s * 0.081, 0.206, -0.047],
      [s * 0.08, 0.149, -0.054],
      [s * 0.065, 0.101, -0.061],
    ],
    7,
  );
  line(
    head,
    "hair",
    0.002,
    [
      [s * 0.065, 0.24, -0.077],
      [s * 0.078, 0.164, -0.062],
      [s * 0.075, 0.118, -0.031],
      [s * 0.081, 0.081, -0.04],
    ],
    7,
  );
  line(
    head,
    "hair",
    0.0035,
    [
      [s * 0.057, 0.133, 0.065],
      [s * 0.057, 0.091, 0.052],
      [s * 0.054, 0.034, 0.067],
    ],
    6,
  );
}
oval(bun, "hair", 0, 0.353, 0.083, 0.071, 0.062, 0.064, 0, 0, 0, 13);
for (let j = 0; j < 12; j++) {
  const a = (2 * PI * j) / 12;
  oval(
    bun,
    j % 3 ? "braid" : "hair",
    0.052 * cos(a),
    0.361 + 0.042 * sin(a),
    0.091 + 0.01 * sin(a * 3),
    0.024,
    0.038,
    0.055,
    a + 0.1,
    0.3,
    -0.24,
    8,
  );
}
line(
  bun,
  "metal",
  0.004,
  [
    [-0.045, 0.299, 0.089],
    [0, 0.3, 0.119],
    [0.045, 0.301, 0.091],
  ],
  7,
);
line(
  bun,
  "hair",
  0.003,
  [
    [-0.06, 0.373, 0.11],
    [-0.091, 0.335, 0.133],
    [-0.074, 0.307, 0.11],
    [-0.031, 0.337, 0.122],
  ],
  9,
);
for (let s of [-1, 1]) {
  const arm = joint(body, "arm" + s, s * 0.208, 0.393),
    hand = joint(arm, "hand" + s, 0.022 * s, -0.27),
    leg = joint(root, "leg" + s, s * 0.096, 0.88),
    calf = joint(leg, "calf" + s, 0, -0.39, -0.013);
  loft(
    arm,
    "coat",
    [
      [-0.301, 0.045, 0.048, 0.003, 0.02 * s],
      [-0.28, 0.056, 0.061, 0.007, 0.02 * s],
      [-0.262, 0.067, 0.065, 0.015, 0.02 * s],
      [-0.244, 0.064, 0.067, 0.012, 0.018 * s],
      [-0.224, 0.075, 0.074, 0.014, 0.017 * s],
      [-0.213, 0.064, 0.068, 0.016, 0.016 * s],
      [-0.198, 0.076, 0.08, 0.013, 0.013 * s],
      [-0.165, 0.07, 0.073, 0.007, 0.014 * s],
      [-0.127, 0.068, 0.074, 0.004, 0.013 * s],
      [-0.079, 0.074, 0.077, 0.004, 0.007 * s],
      [-0.032, 0.077, 0.085, 0.003],
      [-0.003, 0.077, 0.088, 0, -0.008 * s],
      [0.034, 0.057, 0.078, 0, -0.014 * s],
      [0.055, 0.042, 0.056, 0.003, -0.026 * s],
      [0.068, 0.018, 0.032, 0.004, -0.056 * s],
      [0.066, 0, 0, 0, -0.066 * s],
    ],
    16,
    0.72,
  );
  loft(
    arm,
    "leather",
    [
      [-0.304, 0.043, 0.049, 0, 0.022 * s],
      [-0.298, 0.062, 0.06, 0.004, 0.022 * s],
      [-0.27, 0.068, 0.074, 0.006, 0.022 * s],
      [-0.267, 0.058, 0.063, 0.007, 0.022 * s],
    ],
    14,
    0.28,
  );
  oval(
    arm,
    "leather",
    s * 0.081,
    -0.116,
    -0.003,
    0.013,
    0.044,
    0.04,
    0.087 * s,
  );
  oval(arm, "metal", s * 0.092, -0.116, -0.003, 0.004, 0.026, 0.025, 0.087 * s);
  line(
    arm,
    "trim",
    0.004,
    [
      [s * 0.096, -0.138, 0.002],
      [s * 0.096, -0.124, 0.005],
      [s * 0.093, -0.093, -0.006],
    ],
    3,
  );
  loft(
    hand,
    "skin",
    [
      [-0.22, 0.027, 0.034, -0.011],
      [-0.177, 0.028, 0.036, -0.009],
      [-0.121, 0.036, 0.046, -0.004],
      [-0.087, 0.044, 0.049, -0.003],
      [-0.047, 0.046, 0.05, -0.001],
      [0, 0.048, 0.05],
      [0.012, 0.035, 0.036],
    ],
    12,
  );
  loft(
    hand,
    "trim",
    [
      [-0.304, 0.011, 0.024, -0.011],
      [-0.282, 0.024, 0.048, -0.013],
      [-0.247, 0.027, 0.044, -0.014],
      [-0.22, 0.026, 0.034, -0.011],
      [-0.207, 0.031, 0.038, -0.011],
      [-0.181, 0.032, 0.038, -0.01],
      [-0.18, 0.025, 0.031, -0.01],
    ],
    12,
    0.1,
  );
  for (let j = 0; j < 4; j++) {
    oval(
      hand,
      "skin",
      -s * 0.007,
      -0.299 + 0.005 * j,
      -0.046 + j * 0.021,
      0.011,
      0.035 - 0.003 * j,
      0.011,
      -s * 0.43,
      0.12,
      0,
      7,
    );
  }
  oval(
    hand,
    "skin",
    -s * 0.017,
    -0.251,
    -0.057,
    0.012,
    0.035,
    0.012,
    -s * 0.2,
    0.4,
    0,
    7,
  );
  oval(hand, "trim", s * 0.019, -0.251, -0.011, 0.009, 0.021, 0.035);
  if (s < 0) {
    loft(
      hand,
      "metal",
      [
        [-0.198, 0.037, 0.044, -0.01],
        [-0.183, 0.037, 0.044, -0.01],
      ],
      13,
    );
    oval(hand, "metal", s * 0.033, -0.19, -0.01, 0.009, 0.021, 0.021);
    oval(hand, "trim", s * 0.04, -0.19, -0.01, 0.004, 0.017, 0.017);
  } else
    for (let y of [-0.172, -0.16])
      loft(
        hand,
        "metal",
        [
          [y, 0.032, 0.04, -0.011],
          [y + 0.005, 0.032, 0.04, -0.011],
        ],
        12,
      );
  // Denim and two-piece stitched rear pockets
  loft(
    leg,
    "jean",
    [
      [-0.43, 0.022, 0.031, -0.013],
      [-0.404, 0.061, 0.072, -0.016],
      [-0.389, 0.067, 0.073, -0.014],
      [-0.372, 0.068, 0.071, -0.008],
      [-0.357, 0.069, 0.08, -0.008],
      [-0.349, 0.061, 0.073, -0.011],
      [-0.336, 0.071, 0.081, -0.012],
      [-0.326, 0.066, 0.079, -0.012],
      [-0.28, 0.078, 0.091, -0.007],
      [-0.225, 0.084, 0.103, -0.003],
      [-0.181, 0.089, 0.111],
      [-0.135, 0.094, 0.121, 0.006],
      [-0.088, 0.098, 0.13, 0.008],
      [-0.048, 0.101, 0.135, 0.009],
      [-0.011, 0.096, 0.133, 0.012],
      [0.023, 0.092, 0.12, 0.009],
      [0.057, 0.084, 0.099, 0.008],
      [0.07, 0.066, 0.076],
      [0.078, 0.004, 0.003],
    ],
    16,
    0.24,
  );
  loft(
    leg,
    "pocket",
    [
      [-0.133, 0.01, 0.004, 0.13],
      [-0.112, 0.049, 0.012, 0.124],
      [-0.096, 0.056, 0.017, 0.121],
      [-0.038, 0.059, 0.018, 0.128],
      [-0.031, 0.059, 0.012, 0.129],
      [-0.027, 0.05, 0.009, 0.129],
    ],
    12,
    0,
    0.55,
  );
  line(
    leg,
    "stitching",
    0.0015,
    [
      [-s * 0.053, -0.027, 0.136],
      [-s * 0.056, -0.091, 0.137],
      [0, -0.128, 0.137],
      [s * 0.057, -0.103, 0.133],
      [s * 0.058, -0.031, 0.134],
    ],
    6,
    4,
  );
  line(
    leg,
    "stitching",
    0.0015,
    [
      [-s * 0.053, -0.045, 0.138],
      [0, -0.049, 0.147],
      [s * 0.06, -0.05, 0.139],
    ],
    4,
    4,
  );
  if (s === 1) {
    box(leg, "metal", 0.052, -0.04, 0.143, 0.022, 0.013, 0.003);
    box(leg, "trim", 0.093, -0.168, 0.014, 0.034, 0.129, 0.131, 0.08);
    box(leg, "leather", 0.113, -0.137, 0.014, 0.019, 0.05, 0.133, 0.08);
    box(leg, "metal", 0.126, -0.146, 0.012, 0.009, 0.011, 0.03);
  }
  loft(
    calf,
    "jean",
    [
      [-0.341, 0.042, 0.051, 0.003],
      [-0.31, 0.058, 0.058, 0.004],
      [-0.29, 0.062, 0.066, 0.006],
      [-0.276, 0.049, 0.054, 0.005],
      [-0.266, 0.059, 0.069, 0.003],
      [-0.256, 0.053, 0.061, 0.002],
      [-0.245, 0.052, 0.057, 0.007],
      [-0.218, 0.056, 0.061, 0.01],
      [-0.174, 0.062, 0.068, 0.017],
      [-0.126, 0.069, 0.076, 0.02],
      [-0.088, 0.066, 0.076, 0.014],
      [-0.064, 0.062, 0.066, 0.009],
      [-0.034, 0.063, 0.069, 0.003],
      [-0.019, 0.068, 0.069, 0.001],
      [-0.002, 0.067, 0.072],
      [0.028, 0.059, 0.061, 0.002],
      [0.049, 0.013, 0.03],
    ],
    16,
    0.38,
  );
  // Welt, stepped tread, toe cap, laces and a pull tab.
  loft(
    calf,
    "sole",
    [
      [-0.489, 0.01, 0.02, -0.056],
      [-0.487, 0.06, 0.126, -0.055],
      [-0.48, 0.065, 0.137, -0.057],
      [-0.449, 0.065, 0.139, -0.058],
      [-0.443, 0.061, 0.133, -0.057],
      [-0.439, 0.002, 0.003, -0.055],
    ],
    16,
    0,
    0.76,
  );
  loft(
    calf,
    "trim",
    [
      [-0.449, 0.061, 0.133, -0.058],
      [-0.436, 0.065, 0.134, -0.058],
      [-0.41, 0.062, 0.128, -0.053],
      [-0.399, 0.059, 0.107, -0.037],
      [-0.375, 0.058, 0.078, -0.013],
      [-0.354, 0.056, 0.062, 0.001],
      [-0.335, 0.061, 0.068, 0.004],
      [-0.322, 0.056, 0.063, 0.007],
      [-0.303, 0.062, 0.066, 0.009],
      [-0.291, 0.061, 0.066, 0.01],
      [-0.289, 0.051, 0.054, 0.01],
    ],
    16,
    0.09,
    0.79,
  );
  loft(
    calf,
    "sole",
    [
      [-0.312, 0.061, 0.069, 0.011],
      [-0.299, 0.064, 0.071, 0.009],
      [-0.289, 0.063, 0.069, 0.009],
      [-0.285, 0.049, 0.057, 0.009],
    ],
    14,
  );
  box(calf, "trim", 0, -0.3, 0.08, 0.03, 0.056, 0.014, -0.08);
  box(calf, "metal", 0, -0.308, 0.088, 0.017, 0.008, 0.003);
  for (let j = 0; j < 5; j++)
    box(
      calf,
      "sole",
      0,
      -0.389 + 0.017 * j,
      [-0.113, -0.094, -0.071, -0.063, -0.059][j],
      0.064,
      0.006,
      0.009,
      0,
      j % 2 ? 0.12 : -0.12,
    );
  for (let j = 0; j < 7; j++)
    box(calf, "trim", 0, -0.484, 0.044 - 0.034 * j, 0.108, 0.014, 0.016);
}
bake(root);
const data = await new GLTFExporter().parseAsync(scene, { binary: true });
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.readBinary(new Uint8Array(data));
for (const key of textured.slice(1)) {
  const swatch = doc
    .createTexture(key)
    .setImage(execFileSync("python", ["art/rae_patch.py", key]))
    .setMimeType("image/jpeg");
  doc
    .getRoot()
    .listMaterials()
    .find((m) => m.getName() === key)
    .setBaseColorTexture(swatch);
}
const patch = doc
  .createTexture("Sunset panel")
  .setImage(execFileSync("python", ["art/rae_patch.py"]))
  .setMimeType("image/jpeg");
doc
  .getRoot()
  .listMaterials()
  .find((m) => m.getName() === "shell")
  .setBaseColorTexture(patch);
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write("public/rae.glb", doc);
console.log(tris, "triangles");
