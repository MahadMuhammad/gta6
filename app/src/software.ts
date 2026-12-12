import * as T from "three";
import { clamp } from "./map";
// Last-resort path for machines where the browser refuses to create a GL context.
// Share the camera, world transforms, meshes and poses. Rasterize in reciprocal depth.
type PixelMap = { data: Uint8ClampedArray; width: number; height: number };
type Vertex = { x: number; y: number; d: number; u: number; v: number };
const cache = new WeakMap<T.Texture, PixelMap>();
function pixels(t: T.Texture) {
  if (!cache.has(t)) {
    const c = document.createElement("canvas"),
      img = t.image as HTMLImageElement;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    cache.set(t, ctx.getImageData(0, 0, c.width, c.height));
  }
  return cache.get(t)!;
}
const near = 0.12;
function cut(a: Vertex, b: Vertex) {
  const k = (near - a.d) / (b.d - a.d);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    d: near,
    u: a.u + (b.u - a.u) * k,
    v: a.v + (b.v - a.v) * k,
  };
}
export class Software {
  ctx: CanvasRenderingContext2D;
  img!: ImageData;
  depth!: Float32Array;
  ratio = 1;
  w = 0;
  h = 0;
  scale = 1;
  shadowMap = { enabled: false, type: 0 };
  info = { render: { calls: 0, triangles: 0 } };
  constructor(public canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw Error("No canvas renderer");
    this.ctx = ctx;
  }
  getContext() {
    return null;
  }
  setPixelRatio(v: number) {
    this.ratio = v;
  }
  setSize(w: number, h: number) {
    this.canvas.width = this.w = Math.min(
      Math.round(w * this.ratio),
      this.ratio * w < 800 ? 640 : 896,
    );
    this.canvas.height = this.h = Math.round((h * this.w) / w);
    this.img = this.ctx.createImageData(this.w, this.h);
    this.depth = new Float32Array(this.w * this.h);
  }
  triangle(
    a: Vertex,
    b: Vertex,
    c: Vertex,
    r: number,
    g: number,
    bl: number,
    map?: PixelMap,
    road = false,
    lit = false,
  ) {
    const { w, h, scale, depth } = this;
    const ia = 1 / a.d,
      ib = 1 / b.d,
      ic = 1 / c.d;
    const ax = w * 0.5 + a.x * ia * scale,
      ay = h * 0.5 - a.y * ia * scale,
      bx = w * 0.5 + b.x * ib * scale,
      by = h * 0.5 - b.y * ib * scale,
      cx = w * 0.5 + c.x * ic * scale,
      cy = h * 0.5 - c.y * ic * scale;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (area > -0.018) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(w - 1, Math.max(ax, bx, cx));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(h - 1, Math.max(ay, by, cy));
    if (x1 < x0 || y1 < y0) return;
    const d1 = (cy - ay) / area,
      d2 = (ay - by) / area;
    const data = this.img.data;
    for (let y = y0; y <= y1; y++) {
      let f = (x0 - ax) * d1 - ((y - ay) * (cx - ax)) / area,
        t = (x0 - ax) * d2 + ((y - ay) * (bx - ax)) / area;
      for (let x = x0; x <= x1; x++, f += d1, t += d2) {
        let s = 1 - f - t;
        if (f < -0.000001 || t < -0.000001 || s < -0.000001) continue;
        const i = y * w + x,
          m = s * ia,
          n = f * ib,
          o = t * ic,
          z = m + n + o;
        if (z <= depth[i]) continue;
        let red = r,
          green = g,
          blue = bl,
          alpha = 1;
        if (map) {
          const u = (a.u * m + b.u * n + c.u * o) / z,
            v = (a.v * m + b.v * n + c.v * o) / z;
          const k =
            4 *
            (Math.floor((u - Math.floor(u)) * map.width) +
              Math.floor((v - Math.floor(v)) * map.height) * map.width);
          alpha = map.data[k + 3] / 255;
          if (alpha < 0.05) continue;
          red *= map.data[k] * 0.00392;
          green *= map.data[k + 1] * 0.00392;
          blue *= map.data[k + 2] * 0.00392;
          if (road) {
            red *= 0.46;
            green *= 0.53;
            blue *= 0.69;
          }
        }
        if (alpha > 0.94) depth[i] = z;
        let fog = clamp(1 / (z * (lit ? 132 : 79)) - 0.04, 0, 0.95);
        data[i * 4] =
          alpha * (red * (1 - fog) + fog * 45) + (1 - alpha) * data[i * 4];
        data[i * 4 + 1] =
          alpha * (green * (1 - fog) + fog * 37) +
          (1 - alpha) * data[i * 4 + 1];
        data[i * 4 + 2] =
          alpha * (blue * (1 - fog) + fog * 72) + (1 - alpha) * data[i * 4 + 2];
      }
    }
  }
  render(scene: T.Scene, camera: T.PerspectiveCamera) {
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    const { w, h, img, ctx } = this,
      stat = this.info.render;
    stat.calls = stat.triangles = 0;
    new Uint32Array(img.data.buffer).fill(0xff422633);
    this.depth.fill(0);
    this.scale = h * 0.5 * camera.projectionMatrix.elements[5];
    const view = camera.matrixWorldInverse,
      matrix = new T.Matrix4(),
      tmp = new T.Matrix4();
    const col = new T.Color(),
      normal = new T.Vector3(),
      verts: Vertex[] = [];
    const lights: {
      x: number;
      y: number;
      z: number;
      color: T.Color;
      strength: number;
    }[] = [];
    const transparent: T.Mesh[] = [],
      sprites: T.Sprite[] = [];
    scene.traverseVisible((m) => {
      if (m instanceof T.PointLight)
        lights.push({ ...m.position, color: m.color, strength: m.intensity });
      if (m instanceof T.Sprite) sprites.push(m);
    });
    const dark = lights.some((l) => l.color.getHex() === 0xff240b);
    const mesh = (m: T.Mesh) => {
      const geo = m.geometry,
        pos = geo.attributes.position,
        uv = geo.attributes.uv,
        attr = geo.attributes.normal,
        index = geo.index?.array;
      const mat = m.material as T.MeshStandardMaterial;
      if (!mat.color) return;
      let lit = mat instanceof T.MeshBasicMaterial || !!mat.emissive?.getHex();
      let tex = mat.map ? pixels(mat.map) : undefined;
      const road =
        !!tex &&
        tex.width === 1024 &&
        tex.height === 1024 &&
        !!mat.map?.repeat &&
        mat.map.repeat.y > 1;
      col.copy(mat.color).convertLinearToSRGB();
      const count = m instanceof T.InstancedMesh ? m.count : 1;
      for (let instance = 0; instance < count; instance++) {
        if (m instanceof T.InstancedMesh) {
          m.getMatrixAt(instance, tmp);
          tmp.premultiply(m.matrixWorld);
        } else tmp.copy(m.matrixWorld);
        matrix.multiplyMatrices(view, tmp);
        const e = matrix.elements,
          world = tmp.elements;
        const far = Math.abs(e[14]);
        if (
          count > 1 &&
          Math.abs(world[0]) + Math.abs(world[10]) + Math.abs(world[8]) < 5 &&
          (far > 39 || e[14] > 4 || Math.abs(e[12]) > far * 1.6 + 5)
        )
          continue;
        const x = world[12],
          y = world[13],
          z = world[14];
        let lr = dark ? 0.21 : 0.63,
          lg = dark ? 0.1 : 0.69,
          lb = dark ? 0.13 : 0.83;
        if (!lit && !road)
          for (const l of lights) {
            const intensity =
              (l.strength /
                (9 + (l.x - x) ** 2 + (l.z - z) ** 2 + (l.y - y) ** 2)) *
              0.11;
            lr += intensity * l.color.r;
            lg += intensity * l.color.g;
            lb += intensity * l.color.b;
          }
        for (let i = 0; i < pos.count; i++) {
          const v = (verts[i] ??= { x: 0, y: 0, d: 0, u: 0, v: 0 });
          let x = pos.getX(i),
            y = pos.getY(i),
            z = pos.getZ(i);
          v.x = e[0] * x + e[4] * y + e[8] * z + e[12];
          v.y = e[1] * x + e[5] * y + e[9] * z + e[13];
          v.d = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
          if (tex && uv) {
            v.u = uv.getX(i) * mat.map!.repeat.x;
            v.v = (1 - uv.getY(i)) * mat.map!.repeat.y;
          }
        }
        stat.calls++;
        for (let i = 0; i < (index?.length ?? pos.count); i += 3) {
          const id = index ? index[i] : i,
            a = verts[id],
            b = verts[index ? index[i + 1] : i + 1],
            c = verts[index ? index[i + 2] : i + 2];
          if (a.d < near && b.d < near && c.d < near) continue;
          let f = 1;
          if (!lit && attr) {
            normal.fromBufferAttribute(attr, id).transformDirection(tmp);
            f =
              0.68 +
              Math.max(0, normal.y * 0.82 + normal.x * 0.29 - normal.z * 0.42) *
                0.63;
          }
          const r = col.r * 255 * (lit ? 1 : lr * f),
            g = col.g * 255 * (lit ? 1 : lg * f),
            blue = col.b * 255 * (lit ? 1 : lb * f);
          stat.triangles++;
          if (a.d >= near && b.d >= near && c.d >= near)
            this.triangle(a, b, c, r, g, blue, tex, road, lit);
          else {
            const poly = [a, b, c],
              out = [];
            for (let j = 0; j < 3; j++) {
              const p = poly[j],
                q = poly[(j + 1) % 3];
              if (p.d >= near) out.push(p);
              if (p.d >= near !== q.d >= near) out.push(cut(p, q));
            }
            for (let j = 2; j < out.length; j++)
              this.triangle(
                out[0],
                out[j - 1],
                out[j],
                r,
                g,
                blue,
                tex,
                road,
                lit,
              );
          }
        }
      }
    };
    scene.traverseVisible((m) => {
      if (
        !(m instanceof T.Mesh) ||
        Array.isArray(m.material) ||
        m.material instanceof T.ShaderMaterial
      )
        return;
      if (m.material.transparent) transparent.push(m);
      else mesh(m);
    });
    for (const m of transparent) mesh(m);
    ctx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const p = new T.Vector3();
    for (let sp of sprites) {
      p.setFromMatrixPosition(sp.matrixWorld).applyMatrix4(view);
      if (p.z > -0.6) continue;
      const x = w / 2 - (p.x * this.scale) / p.z,
        y = h / 2 + (p.y * this.scale) / p.z;
      if (
        x < 0 ||
        y < 0 ||
        x > w ||
        y > h ||
        this.depth[Math.floor(y) * w + Math.floor(x)] > 1 / (-p.z - 0.4)
      )
        continue;
      const r = Math.max(1, (-sp.scale.x * this.scale * 0.48) / p.z);
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, "#" + sp.material.color.getHexString() + "80");
      gradient.addColorStop(1, "#00000000");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    if (sprites.length > 10) {
      ctx.strokeStyle = "rgba(185,224,255,.23)";
      ctx.beginPath();
      for (let i = 0; i < 220; i++) {
        let x = Math.random() * w,
          y = Math.random() * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 1, y + 6);
      }
      ctx.stroke();
    }
  }
}
