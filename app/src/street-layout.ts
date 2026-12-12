// Shared by camera, Rapier, vehicles and scenery. Keep decorative normals and
// outward overhangs out of the physical footprints so pedestrians can pass.
export const storefrontZ = (i: number) => 1 - i * 10.6;
export const streetLamps = [-1, 1].flatMap((side) =>
  Array.from({ length: side < 0 ? 6 : 5 }, (_, n) => {
    const i = n * 2 + (side > 0 ? 1 : 0);
    return { x: 5.42 * side, z: storefrontZ(i) - (side > 0 ? 2.85 : 5.24) };
  }),
);
export const palms = [
  ...Array.from({ length: 9 }, (_, i) => ({
    x: 58,
    z: 22 - i * 17 - (i === 4 ? 4 : 0),
  })),
  ...[-1, 1].flatMap((side) =>
    Array.from({ length: side < 0 ? 6 : 5 }, (_, n) => {
      const i = n * 2 + 1;
      return {
        x: (i === 1 ? 6.39 : 5.65) * side,
        z: storefrontZ(i) + (i === 1 && side < 0 ? -7.4 : 2),
      };
    }),
  ),
];
export const streetColliders = [
  ...streetLamps.map((p) => ({ ...p, w: 0.22, d: 0.22, h: 5.66 })),
  ...palms.map((p) => ({ ...p, w: 0.27, d: 0.27, h: 5 })),
  ...[-1, 1].map((side) => ({
    x: 7.68 * side,
    z: side < 0 ? -57.3 : -52,
    w: 0.64,
    d: side < 0 ? 127.2 : 116.6,
    h: 4,
  })),
  ...[-1, 1].map((k) => ({
    x: -7.1,
    z: 1 + 1.64 * k,
    w: 0.53,
    d: 0.24,
    h: 2.82,
  })),
];
