// Run after art/car.py. The same decoder is already used for the character rig.
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMaterialsEmissiveStrength } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMaterialsEmissiveStrength])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read("/tmp/meridian-car.glb");
doc.createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write("public/coupe.glb", doc);
const root = doc.getRoot();
console.log(root.listNodes().map(n=>n.getName()));
console.log(root.listMaterials().map(m=>m.getName()));
console.log(root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((acc,p)=>acc+p.getIndices().getCount()/3,0),"triangles");
