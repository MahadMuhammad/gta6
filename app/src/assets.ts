import { asset } from "./paths";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import R from "@dimforge/rapier3d-compat";
export async function assets() {
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [cast, floor, concrete, env, coupe, driver] = await Promise.all([
    gltf.loadAsync(asset("cast.glb")),
    maps("asphalt_02"),
    maps("cracked_concrete"),
    new HDRLoader().loadAsync(asset("night.hdr")),
    gltf.loadAsync(asset("coupe.glb")),
    gltf.loadAsync(asset("rae.glb")),
    R.init(),
  ]);
  const hero = driver.scene.getObjectByName("Rae")!,
    rae = cast.scene.getObjectByName("Rae")!,
    car = coupe.scene.getObjectByName("Coupe")!;
  for (let n of ["arm1", "leg-1", "calf1", "torso", "head"])
    if (!rae?.getObjectByName(n) || !hero?.getObjectByName(n))
      throw Error("Missing joint " + n);
  if (!car?.getObjectByName("door1") || !car.getObjectByName("door-1"))
    throw Error("Missing vehicle doors");
  const paints = new Map<T.Material, T.MeshPhysicalMaterial>();
  car.traverse((m) => {
    if (m instanceof T.Mesh && m.material.name === "paint") {
      const base = m.material;
      if (!paints.has(base)) {
        const paint = new T.MeshPhysicalMaterial({
          color: base.color,
          metalness: 0.57,
          roughness: 0.23,
          clearcoat: 1,
          clearcoatRoughness: 0.11,
        });
        paint.name = "paint";
        paints.set(base, paint);
      }
      m.material = paints.get(base);
    }
  });
  env.mapping = T.EquirectangularReflectionMapping;
  return { hero, rae, car, floor, concrete, env };
}
async function maps(name: string) {
  const [map, normalMap, roughnessMap] = await Promise.all(
    ["diff", "nor_gl", "rough"].map(async (type) => {
      const t = await new T.TextureLoader().loadAsync(
        asset(name + "_" + type + ".jpg"),
      );
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(
        name === "asphalt_02" ? (128 * 10) / 68 : 5,
        name === "asphalt_02" ? (327 * 25) / 159 : 7,
      );
      if (name === "asphalt_02")
        t.offset.set((-60 * 10) / 68, (-168 * 25) / 159);
      if (type === "diff") t.colorSpace = T.SRGBColorSpace;
      return t;
    }),
  );
  return new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    roughness: 0.49,
    metalness: 0.46,
    normalScale: new T.Vector2(0.29, 0.29),
  });
}
