// Original sectional models. All moving groups have local joint origins.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend();
    });
  }
};
const scene = new T.Scene();
function joint(parent, name, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const colors = {
  coat: 0x19706e,
  skin: 0xb46743,
  jean: 0x23253b,
  trim: 0x141422,
  hair: 0x210f19,
  gold: 0xf19341,
  paint: 0xb31232,
  glass: 0x152235,
  chrome: 0xa9b1b5,
  tail: 0xff2039,
  beam: 0xffedd4,
};
const mats = {};
function part(p, c, g, x = 0, y = 0, z = 0, rz = 0, rx = 0, ry = 0) {
  let m = (mats[c] ??= new T.MeshStandardMaterial({
    color: colors[c] ?? c,
    name: String(c),
    metalness: ["paint", "chrome", "gold"].includes(c) ? 0.53 : 0.11,
    roughness: ["glass", "paint"].includes(c) ? 0.2 : 0.61,
    emissive: ["beam", "tail"].includes(c) ? colors[c] : 0,
  }));
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute("uv");
  g.rotateX(rx);
  g.rotateZ(rz);
  g.rotateY(ry);
  g.translate(x, y, z);
  p.add(new T.Mesh(g, m));
}
function oval(p, c, x, y, z, w, h, d, r = 0) {
  part(p, c, new T.SphereGeometry(1, 12, 9).scale(w, h, d), x, y, z, r);
}
function block(p, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  part(p, c, new T.BoxGeometry(w, h, d), x, y, z, rz, rx, ry);
}
function section(p, c, rows, car = false) {
  let pos = [],
    idx = [],
    n = car ? 16 : 14;
  rows.forEach(([y, w, d, z = 0, x = 0], k) => {
    for (let i = 0; i < n; i++) {
      let a = (i * 2 * Math.PI) / n,
        shape = (v) => (car ? Math.sign(v) * Math.pow(Math.abs(v), 0.38) : v);
      let u = w * shape(Math.sin(a)),
        v = d * shape(Math.cos(a));
      if (car) pos.push(u, z + v, y);
      else pos.push(x + u, y, z + v);
      let b = k * n + i,
        e = k * n + ((i + 1) % n);
      if (k) idx.push(b - n, e - n, b, b, e - n, e);
    }
  });
  if (car) idx.reverse();
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  part(p, c, g);
}
const r = joint(scene, "Rae"),
  torso = joint(r, "torso", 0, 0.91);
section(torso, "jean", [
  [-0.14, 0.03, 0.04],
  [-0.1, 0.17, 0.124, 0.02],
  [0, 0.195, 0.145, 0.014],
  [0.135, 0.154, 0.115],
  [0.14, 0, 0],
]);
section(torso, "coat", [
  [0.058, 0.13, 0.108],
  [0.085, 0.176, 0.126],
  [0.13, 0.18, 0.137],
  [0.17, 0.166, 0.119],
  [0.27, 0.194, 0.14, -0.01],
  [0.34, 0.207, 0.159, -0.02],
  [0.41, 0.22, 0.136],
  [0.455, 0.19, 0.115],
  [0.49, 0.091, 0.082],
  [0.49, 0, 0],
]);
section(torso, "trim", [
  [0.054, 0.17, 0.127],
  [0.09, 0.177, 0.13],
  [0.094, 0.17, 0.118],
]);
section(torso, "coat", [
  [0.44, 0.156, 0.125],
  [0.506, 0.126, 0.108],
  [0.52, 0.104, 0.096],
  [0.505, 0.088, 0.075],
]);
block(torso, "gold", 0, 0.29, -0.16, 0.011, 0.35, 0.016);
const head = joint(torso, "head", 0, 0.48);
section(head, "skin", [
  [0, 0.073, 0.068],
  [0.101, 0.067, 0.071],
  [0.106, 0.043, 0.075, -0.036],
  [0.145, 0.081, 0.09, -0.024],
  [0.21, 0.098, 0.101, -0.014],
  [0.265, 0.093, 0.098, -0.006],
  [0.33, 0.042, 0.04],
  [0.335, 0, 0],
]);
oval(head, "skin", 0, 0.18, -0.119, 0.016, 0.029, 0.018);
oval(head, 0x682c30, 0, 0.146, -0.116, 0.029, 0.007, 0.007);
oval(head, "hair", 0, 0.254, 0.023, 0.116, 0.117, 0.12);
oval(head, "hair", 0, 0.214, 0.073, 0.103, 0.117, 0.072);
let bun = joint(head, "bun");
for (let i = 0; i < 7; i++)
  oval(
    bun,
    "hair",
    0.041 * Math.sin(i),
    0.37 + 0.03 * Math.cos(i),
    0.092,
    0.063,
    0.063,
    0.068,
    i,
  );
for (let s of [-1, 1]) {
  oval(head, "skin", s * 0.094, 0.183, 0, 0.018, 0.036, 0.025);
  oval(head, "trim", s * 0.042, 0.204, -0.107, 0.017, 0.006, 0.006);
  oval(head, "hair", s * 0.045, 0.218, -0.103, 0.026, 0.005, 0.006, s * 0.12);
  oval(head, "hair", s * 0.087, 0.251, -0.057, 0.025, 0.073, 0.035, s * 0.16);
  part(
    bun,
    "gold",
    new T.TorusGeometry(0.026, 0.004, 5, 15),
    s * 0.105,
    0.146,
    -0.004,
    0,
    0,
    s * 0.65,
  );
  let arm = joint(torso, "arm" + s, s * 0.208, 0.393, 0);
  section(arm, "coat", [
    [-0.313, 0.055, 0.056, 0, s * 0.022],
    [-0.278, 0.072, 0.077, 0.02, s * 0.025],
    [-0.242, 0.069, 0.071, 0.019, s * 0.029],
    [-0.193, 0.086, 0.084, 0.014, s * 0.022],
    [-0.12, 0.077, 0.078, 0.01, s * 0.026],
    [0, 0.081, 0.089],
    [0.046, 0.058, 0.06],
    [0.067, 0, 0],
  ]);
  let hand = joint(arm, "hand" + s, s * 0.022, -0.27);
  section(hand, "skin", [
    [-0.325, 0.02, 0.029, -0.045],
    [-0.27, 0.033, 0.053, -0.04],
    [-0.208, 0.031, 0.038, -0.026],
    [-0.088, 0.053, 0.057, -0.015],
    [0, 0.058, 0.061],
  ]);
  oval(hand, "trim", 0, -0.27, -0.042, 0.037, 0.051, 0.056);
  oval(hand, "skin", -s * 0.024, -0.273, -0.088, 0.014, 0.04, 0.018);
  block(hand, "gold", 0, -0.201, -0.025, 0.076, 0.014, 0.083);
  const leg = joint(r, "leg" + s, s * 0.096, 0.88);
  section(leg, "jean", [
    [-0.416, 0.063, 0.068, -0.018],
    [-0.363, 0.069, 0.078, -0.014],
    [-0.19, 0.089, 0.104],
    [-0.103, 0.101, 0.122, 0.012],
    [0.007, 0.096, 0.124, 0.018],
    [0.044, 0.08, 0.094],
  ]);
  block(leg, "jean", 0, -0.089, 0.126, 0.129, 0.12, 0.02, 0, s * 0.08);
  let calf = joint(leg, "calf" + s, 0, -0.39, -0.013);
  section(calf, "jean", [
    [-0.38, 0.052, 0.054],
    [-0.325, 0.053, 0.06],
    [-0.16, 0.071, 0.078, 0.021],
    [-0.101, 0.071, 0.077, 0.012],
    [-0.04, 0.06, 0.069],
    [0.021, 0.069, 0.074],
  ]);
  section(calf, "trim", [
    [-0.48, 0.068, 0.132, -0.054],
    [-0.416, 0.071, 0.126, -0.052],
    [-0.369, 0.06, 0.073],
    [-0.29, 0.062, 0.067],
  ]);
  block(calf, "trim", 0, -0.47, -0.051, 0.14, 0.04, 0.269);
  block(calf, "gold", 0, -0.396, 0.066, 0.077, 0.016, 0.012);
}
const car = joint(scene, "Coupe");
section(
  car,
  "paint",
  [
    [-2.29, 0, 0, 0.51],
    [-2.285, 0.912, 0.207, 0.51],
    [-2.07, 0.985, 0.244, 0.54],
    [-1.48, 1, 0.3, 0.57],
    [-0.87, 0.98, 0.32, 0.57],
    [0.4, 0.971, 0.311, 0.562],
    [1.44, 1.02, 0.334, 0.595],
    [2.19, 0.966, 0.314, 0.605],
    [2.24, 0.92, 0.293, 0.607],
    [2.241, 0, 0, 0.607],
  ],
  true,
);
section(
  car,
  "glass",
  [
    [-1.1, 0.86, 0.061, 0.858],
    [-0.331, 0.797, 0.264, 1.078],
    [-0.13, 0.801, 0.285, 1.102],
    [0.686, 0.823, 0.274, 1.096],
    [1.59, 0.907, 0.066, 0.903],
    [1.61, 0, 0, 0.89],
  ],
  true,
);
block(car, "paint", 0, 1.369, 0.253, 1.467, 0.05, 0.908);
block(car, "trim", 0, 0.599, 2.24, 1.872, 0.38, 0.05);
block(car, "trim", 0, 0.402, 0, 1.96, 0.127, 4.6);
block(car, "trim", 0, 0.53, -2.284, 1.77, 0.146, 0.04);
block(car, "chrome", 0, 0.54, 2.277, 0.46, 0.173, 0.02);
for (let i = 0; i < 8; i++)
  block(
    car,
    "trim",
    0,
    1.357 - i * 0.048,
    0.78 + i * 0.104,
    1.51 + i * 0.022,
    0.035,
    0.113,
    0.15,
  );
block(car, "paint", 0, 0.994, 2.1, 1.99, 0.064, 0.236);
for (let s of [-1, 1]) {
  block(
    car,
    "paint",
    s * 0.794,
    1.104,
    -0.601,
    0.081,
    0.071,
    1.05,
    -0.549,
    0,
    -s * 0.12,
  );
  block(
    car,
    "paint",
    s * 0.809,
    1.097,
    0.529,
    0.077,
    0.537,
    0.109,
    0,
    s * 0.261,
  );
  block(
    car,
    "paint",
    s * 0.868,
    1.113,
    1.115,
    0.155,
    0.116,
    1.08,
    0.48,
    -s * 0.07,
    s * 0.13,
  );
  block(car, "paint", s * 0.709, 0.936, 2.1, 0.093, 0.122, 0.131);
  block(car, "trim", s * 0.975, 0.583, 0, 0.042, 0.049, 4.13);
  block(car, "chrome", s * 0.976, 0.813, 0.358, 0.036, 0.032, 0.224);
  oval(car, "paint", s * 1.002, 0.975, -0.76, 0.139, 0.065, 0.082);
  for (let i = 0; i < 3; i++)
    block(
      car,
      "tail",
      s * 0.591,
      0.565 + i * 0.072,
      2.276,
      0.596,
      0.044,
      0.023,
    );
  block(car, "beam", s * 0.637, 0.638, -2.302, 0.492, 0.1, 0.02);
  for (let z of [-1.45, 1.438]) {
    let w = joint(car, "wheel" + s + "z" + z, s * 0.93, 0.359, z);
    for (let [c, r, d, x] of [
      ["trim", 0.354, 0.23, 0],
      ["chrome", 0.261, 0.231, 0.01],
      ["trim", 0.225, 0.24, 0.014],
      ["chrome", 0.083, 0.26, 0.018],
    ])
      part(w, c, new T.CylinderGeometry(r, r, d, 24), s * x, 0, 0, 1.571);
    for (let j = 0; j < 6; j++)
      block(
        w,
        "chrome",
        s * 0.141,
        0,
        0,
        0.018,
        0.048,
        0.47,
        (j * Math.PI) / 6,
      );
  }
}
function batch(p) {
  const sets = new Map();
  for (let child of [...p.children])
    if (child.isMesh) {
      if (!sets.has(child.material)) sets.set(child.material, []);
      sets.get(child.material).push(child.geometry);
      p.remove(child);
    } else batch(child);
  for (let [m, g] of sets) p.add(new T.Mesh(mergeGeometries(g), m));
}
batch(scene);
const data = await new GLTFExporter().parseAsync(scene, { binary: true });
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
let doc = await io.readBinary(new Uint8Array(data));
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write("public/cast.glb", doc);
