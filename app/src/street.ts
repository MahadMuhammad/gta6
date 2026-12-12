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
  for (let i = 0; i < 18; i++) {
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
    for (let j = 0; j < 17; j++) {
      const u = j / 17;
      for (let sign of [-1, 1]) {
        const n = verts.length / 3,
          span = (0.19 + 0.28 * Math.sin(u * 3.1)) * (0.85 + rand() * 0.36);
        v(u, 0, 0.01);
        v(u + 0.079, 0, 0.01);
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
