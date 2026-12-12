import * as T from "three";

// The crowd GLB has separate rigid parts at the pose pivots. Bind each vertex
// to its existing joint and carry the fabric colours as a vertex attribute.
// The WebGL pass can then draw one mesh per person, including shadow passes.
export function bindCrowd(root: T.Object3D) {
  root.updateMatrixWorld(true);
  const local = root.matrixWorld.clone().invert();
  const source: T.Mesh[] = [];
  root.traverseVisible((obj) => {
    if (obj instanceof T.Mesh) source.push(obj);
  });
  const joints = new Map<T.Object3D, number>();
  const bones: T.Bone[] = [];
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    weights: number[] = [],
    ids: number[] = [],
    indices: number[] = [];
  const coat: number[] = [];
  const point = new T.Vector3();
  let tint = new T.Color();
  for (const obj of source) {
    const pivot = obj.parent!;
    if (!joints.has(pivot)) {
      const bone = new T.Bone();
      pivot.add(bone);
      joints.set(pivot, bones.length);
      bones.push(bone);
    }
    const joint = joints.get(pivot)!;
    const { index, attributes: a } = obj.geometry;
    const material = obj.material as T.MeshStandardMaterial;
    const world = new T.Matrix4().multiplyMatrices(local, obj.matrixWorld);
    const transformN = new T.Matrix3().getNormalMatrix(world);
    const offset = position.length / 3;
    for (let i = 0; i < a.position.count; i++) {
      point
        .fromBufferAttribute(a.position, i)
        .applyMatrix4(world)
        .toArray(position, position.length);
      point
        .fromBufferAttribute(a.normal, i)
        .applyNormalMatrix(transformN)
        .toArray(normal, normal.length);
      material.color.toArray(color, color.length);
      if (material.name === "coat") {
        coat.push(offset + i);
        tint = material.color;
      }
      weights.push(1, 0, 0, 0);
      ids.push(joint, 0, 0, 0);
    }
    for (let i = 0; i < (index?.count ?? a.position.count); i++)
      indices.push(offset + (index ? index.getX(i) : i));
    obj.removeFromParent();
  }
  const geometry = new T.BufferGeometry();
  const rgb = new T.Float32BufferAttribute(color, 3);
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", rgb);
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
  });
  const model = new T.SkinnedMesh(geometry, cloth);
  model.castShadow = model.receiveShadow = true;
  root.add(model);
  root.updateMatrixWorld(true);
  model.bind(new T.Skeleton(bones));
  model.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.37);
  return (security: boolean) => {
    const c = security ? new T.Color(0x142239) : tint;
    for (const i of coat) rgb.setXYZ(i, c.r, c.g, c.b);
    rgb.needsUpdate = true;
  };
}
