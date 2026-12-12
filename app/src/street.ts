import * as T from "three";
type Paint = (
  w: number,
  h: number,
  fn: (c: CanvasRenderingContext2D) => void,
) => T.CanvasTexture;

// Baked shop interiors behind three-dimensional sills, transoms and mullions.
// A single atlas keeps the doorways, bar and repair shop in one draw.
export function windows(s: T.Group, paint: Paint, rand: () => number) {
  const atlas = paint(2048, 1024, (c) => {
    for (let id = 0; id < 8; id++) {
      c.save();
      c.translate(512 * (id % 4), 512 * Math.floor(id / 4));
      c.beginPath();
      c.rect(0, 0, 512, 512);
      c.clip();
      const rect = (
        x: number,
        y: number,
        w: number,
        h: number,
        color: string | CanvasGradient,
      ) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      const shade = (...colors: string[]) => {
        const g = c.createLinearGradient(0, 0, 0, 512);
        colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
        return g;
      };
      const lamp = (x: number, y: number, r: number, tint: string) => {
        const l = c.createRadialGradient(x, y, 0, x, y, r);
        l.addColorStop(0, tint);
        l.addColorStop(1, tint + "00");
        c.globalCompositeOperation = "lighter";
        rect(x - r, y - r, r * 2, r * 2, l);
        c.globalCompositeOperation = "source-over";
      };
      if (id === 0) {
        // Lacquered wall with brass sunbursts on the club facade.
        rect(0, 0, 512, 512, shade("#130e22", "#561432", "#241428", "#080712"));
        lamp(256, 22, 235, "#a22e37");
        for (let i = 0; i < 34; i++) rect(i * 16, 0, 4, 512, "#06040e82");
        c.lineWidth = 2;
        c.strokeStyle = "#db996a";
        for (let i = 0; i < 26; i++) {
          c.beginPath();
          c.moveTo(256, 550);
          c.lineTo(
            256 + 910 * Math.cos(i * 0.126),
            550 - 910 * Math.sin(i * 0.126),
          );
          c.stroke();
        }
        for (let r = 130; r < 370; r += 54) {
          c.beginPath();
          c.arc(256, 550, r, Math.PI, 2 * Math.PI);
          c.stroke();
        }
        rect(0, 456, 512, 56, "#0c0b15");
      } else if (id === 1) {
        rect(0, 0, 512, 512, shade("#1b1326", "#811640", "#36142b", "#140b1c"));
        for (let x = 0; x < 512; x += 14) rect(x, 0, 4, 512, "#04041080");
        lamp(256, 300, 309, "#581127");
        c.strokeStyle = "#e7bb88";
        c.lineWidth = 3;
        c.strokeRect(18, 14, 476, 468);
        c.textAlign = "center";
        c.fillStyle = "#ffd3a2";
        c.font = "124px Anton";
        c.fillText("M", 256, 216);
        c.font = '700 35px "Barlow Condensed"';
        c.fillText("M E R I D I A N", 256, 286);
        c.font = '500 16px "IBM Plex Mono"';
        c.fillText("M E M B E R S   O N L Y", 256, 326);
      } else if (id === 2 || id === 6) {
        rect(0, 0, 512, 512, shade("#0e1727", "#5b747a", "#364252", "#131b25"));
        for (let i = 0; i < 512; i += 17) {
          rect(0, i, 512, 4, "#070d17bb");
          rect(0, i + 4, 512, 1, "#d3e9ee80");
        }
        if (id === 2) {
          c.textAlign = "center";
          c.font = "89px Anton";
          c.fillStyle = "#1a273299";
          c.fillText("SERVICE", 256, 249);
          c.font = '700 40px "Barlow Condensed"';
          c.fillText("•  AUTO  &  MARINE  •", 256, 311);
        } else {
          c.font = '78px "Permanent Marker"';
          c.rotate(-0.18);
          c.fillStyle = "#1e2334";
          c.fillText("LATE", -6, 379);
          c.fillStyle = "#ac5b7b";
          c.fillText("LATE", -14, 373);
        }
        for (let i = 0; i < 1500; i++)
          rect(
            rand() * 512,
            rand() * 512,
            rand() * 5,
            rand() * 33,
            "#000c1c1e",
          );
      } else if (id === 7) {
        rect(0, 0, 512, 512, shade("#193951", "#619395", "#3195a7", "#154154"));
        for (let x of [85, 256, 427])
          for (let y of [225, 385]) {
            rect(x - 81, y - 74, 162, 149, "#97bdc2");
            rect(x - 80, y - 72, 159, 23, "#c6dada");
            c.beginPath();
            c.arc(x, y + 9, 52, 0, Math.PI * 2);
            c.fillStyle = "#13394c";
            c.fill();
            c.strokeStyle = "#327182";
            c.lineWidth = 7;
            c.stroke();
            rect(x + 52, y - 66, 19, 10, "#2b898c");
          }
        lamp(256, 58, 238, "#397a86");
        rect(34, 58, 444, 8, "#e2fbff");
      } else {
        const bar = id === 3;
        rect(
          0,
          0,
          512,
          512,
          shade("#130e19", bar ? "#c57447" : "#744f35", "#301f21", "#071321"),
        );
        for (let x = 0; x < 512; x += 48) rect(x, 0, 5, 414, "#17132155");
        for (let y of [182, 278, 374]) {
          const n = bar ? 19 : 8;
          for (let i = 0; i < n; i++) {
            let x = (i + rand() * 0.22) * (512 / n),
              h = 22 + rand() * 42,
              w = bar ? 14 : 49;
            rect(x, y - h, w, h, "#101120");
            rect(x + 2, y - h + 4, w * 0.28, h - 8, "#fac78155");
            rect(
              x,
              y - h * 0.69,
              w,
              h * 0.39,
              ["#ab5d37", "#d6a869", "#355854", "#7e3931"][
                Math.floor(rand() * 4)
              ],
            );
            if (bar) rect(x + 4, y - h - 16, 6, 16, "#1f1321");
          }
          rect(0, y, 512, 9, "#0a0915");
          rect(0, y + 9, 512, 3, "#bc784c");
        }
        for (let x of [120, 400]) {
          rect(x, 0, 4, 79, "#1f0c17");
          rect(x - 39, 78, 82, 9, "#fff5c3");
          lamp(x, 98, 196, "#bc6134");
          rect(x - 42, 60, 88, 18, "#261b20");
        }
        rect(0, 333, 512, 14, "#341f22");
        rect(0, 347, 512, 165, shade("#b86834", "#160e1b"));
        for (let x of [68, 240, 412]) {
          rect(x, 297, 96, 59, "#25161d");
          rect(x + 14, 346, 9, 166, "#130e16");
          rect(x + 76, 346, 9, 166, "#130e16");
        }
        if (id === 5) rect(0, 0, 512, 512, "#001127bb");
      }
      // Subtle reflected bands and obscuring condensation.
      rect(
        0,
        0,
        512,
        512,
        shade("#05071c9f", "#291e3d0b", "#04111b09", "#07111daa"),
      );
      for (let i = 0; i < 1200; i++)
        rect(
          rand() * 512,
          rand() * 512,
          1 + rand() * 3,
          2 + rand() * 10,
          "#cddfff1e",
        );
      c.restore();
    }
  });
  atlas.anisotropy = 4;
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  function pane(side: number, id: number, x: number, z: number, w: number) {
    const n = positions.length / 3;
    for (let j of [0, 1])
      for (let i of [0, 1]) {
        positions.push(x * side, 0.13 + j * 2.42, z + side * (i - 0.5) * w);
        uv.push(
          ((id % 4) + 0.01 + 0.98 * i) / 4,
          1 - (Math.floor(id / 4) + 0.99 - j * 0.98) / 2,
        );
      }
    indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: atlas })));
  }
  return { pane, finish };
}

// Curved midribs with individual drooping leaflets. Share one mesh between crowns.
export function palmCrown(rand: () => number) {
  const verts: number[] = [],
    idx: number[] = [];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a),
      len = 1.58 + rand() * 1.64,
      rise = 1.18 + rand() * 1.67,
      fall = 1.73 + rand() * 1.14;
    function v(u: number, t: number, h: number) {
      verts.push(
        dx * u * len + dz * t,
        rise * u - fall * u * u * u + h,
        dz * u * len - dx * t,
      );
    }
    for (let j = 0; j < 13; j++) {
      const u = j / 13;
      for (let sign of [-1, 1]) {
        const n = verts.length / 3,
          span = (0.19 + 0.28 * Math.sin(u * 3.1)) * (0.85 + rand() * 0.36);
        v(u, 0, 0.01);
        v(u + 0.1, 0, 0.01);
        v(u + 0.11, span * sign * 0.72, -span * 0.46);
        v(u + 0.168, span * sign, -span * (1 + rand() * 0.5));
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Pack the lettering once, including padding for minification. Shared geometry
// means a row of shop signs costs the same number of submissions as one sign.
export class StreetSigns {
  private ads: {
    image: HTMLCanvasElement;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    yaw: number;
  }[] = [];
  add(
    image: HTMLCanvasElement,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
  ) {
    this.ads.push({ image, x, y, z, w, h, yaw });
  }
  draw(group: T.Group, paint: Paint) {
    if (!this.ads.length) return;
    const rows = Math.ceil(this.ads.length / 4);
    const atlas = paint(2048, rows * 136, (c) => {
      this.ads.forEach(({ image }, i) =>
        c.drawImage(
          image,
          (i % 4) * 512 + 4,
          Math.floor(i / 4) * 136 + 5,
          504,
          126,
        ),
      );
    });
    atlas.anisotropy = 8;
    const p: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    this.ads.forEach(({ x, y, z, w, h, yaw }, index) => {
      const n = p.length / 3;
      for (const j of [0, 1])
        for (const i of [0, 1]) {
          p.push(
            x + w * (i - 0.5) * Math.cos(yaw),
            y + h * (j - 0.5),
            z - w * (i - 0.5) * Math.sin(yaw),
          );
          uv.push(
            ((index % 4) * 512 + 4 + i * 504) / 2048,
            1 -
              (Math.floor(index / 4) * 136 + 5 + (1 - j) * 126) / (rows * 136),
          );
        }
      ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    group.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          map: atlas,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
  }
}

// Keep color on each instance, dividing by street block instead of material.
// No need to render seaside warehouse trim while facing away from the coast.
export function boulevardBatches(
  s: T.Group,
  geo: T.BoxGeometry,
  batches: Map<number, T.Matrix4[]>,
) {
  const districts = new Map<
    string,
    { lit: boolean; items: { m: T.Matrix4; col: number }[] }
  >();
  for (const [key, matrices] of batches) {
    const lit = key >= 0x1000000;
    for (const m of matrices) {
      const x = m.elements[12],
        z = m.elements[14];
      const block =
        Math.abs(m.elements[10]) > 33 || Math.abs(m.elements[0]) > 30 || x > 70
          ? "horizon"
          : (x < 11 ? "street" : "water") + Math.floor((20 - z) / 39);
      const k = block + lit;
      if (!districts.has(k)) districts.set(k, { lit, items: [] });
      districts.get(k)!.items.push({ m, col: key & 0xffffff });
    }
  }
  const bright = new T.MeshBasicMaterial();
  const trim = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.14 });
  for (const { lit, items } of districts.values()) {
    const inst = new T.InstancedMesh(geo, lit ? bright : trim, items.length);
    const col = new T.Color();
    items.forEach(({ m, col: value }, i) => {
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, col.set(value));
    });
    inst.receiveShadow = !lit;
    inst.computeBoundingSphere();
    s.add(inst);
  }
}

// Off-axis warm lamp pools let the curb read as a continuous edge in rain.
export function streetPools(s: T.Group, map: T.Texture) {
  const pending = s.children.filter(
    (o): o is T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> =>
      o instanceof T.Mesh &&
      o.material.map === map &&
      o.material.blending === T.AdditiveBlending,
  );
  if (!pending.length) return;
  const col = new T.Color();
  const geo = new T.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const patches = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    pending.length,
  );
  pending.forEach((obj, i) => {
    patches.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(
          obj.geometry.parameters.width,
          1,
          obj.geometry.parameters.height,
        )
        .setPosition(obj.position),
    );
    col
      .copy(obj.material.color)
      .convertLinearToSRGB()
      .multiplyScalar(obj.material.opacity)
      .convertSRGBToLinear();
    patches.setColorAt(i, col);
    s.remove(obj);
  });
  patches.renderOrder = 1;
  s.add(patches);
}

// Worn lane paint and utility access covers share one transparent sheet.
// Keep this separate from asphalt so its roughness and reflection stay intact.
export function lanePaint(paint: Paint) {
  let seed = 27486;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const map = paint(768, 2048, (c) => {
    c.scale(768 / 10.4, 2048 / 42);
    c.translate(5.2, 0);
    c.fillStyle = "#f9bf5e";
    for (let i = 0; i < 7; i++) c.fillRect(-0.067, 1 + i * 6, 0.134, 2.86);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.fillStyle = "#c5bdab";
      c.fillRect(3.018, 0, 0.069, 42);
      for (let i = 0; i < 7; i++) c.fillRect(3.04, 2.2 + i * 6, 2.14, 0.083);
      c.fillStyle = "#251c2559";
      for (const distance of [1.19, 2.38]) {
        const g = c.createLinearGradient(
          distance - 0.28,
          0,
          distance + 0.28,
          0,
        );
        g.addColorStop(0, "#110e1900");
        g.addColorStop(0.45, "#12091940");
        g.addColorStop(1, "#110e1900");
        c.fillStyle = g;
        c.fillRect(distance - 0.28, 0, 0.56, 42);
      }
      c.restore();
    }
    for (let i = 0; i < 2; i++) {
      c.save();
      c.translate(i ? 2.3 : -1.38, i ? 23.7 : 6.06);

      c.fillStyle = "#15141b";
      c.beginPath();
      c.arc(0, 0, 0.39, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#6a6771";
      c.lineWidth = 0.017;
      for (const r of [0.36, 0.31, 0.13]) {
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.stroke();
      }
      for (let j = 0; j < 18; j++) {
        c.rotate(Math.PI / 9);
        c.fillStyle = "#483e43";
        c.fillRect(-0.017, 0.15, 0.032, 0.138);
      }
      c.restore();
    }
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 17600; i++) {
      const x =
        random() > 0.72 ? random() * 0.16 - 0.08 : (random() - 0.5) * 10.4;
      c.fillStyle = "rgba(0,0,0," + random() + ")";
      c.fillRect(
        x,
        random() * 42,
        0.01 + random() * 0.054,
        0.01 + random() * 0.059,
      );
    }
  });
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 3;
  map.anisotropy = 8;
  const m = new T.Mesh(
    new T.PlaneGeometry(10.4, 126),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.027, -51);
  m.renderOrder = 1;
  return m;
}
