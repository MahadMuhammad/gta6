import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
// A single planar capture. Use the actual asphalt normal and roughness to break the reflection.
export function surface(road: T.MeshStandardMaterial) {
  const mirror = new Reflector(new T.PlaneGeometry(68, 159), {
    textureWidth: 512,
    textureHeight: 288,
    clipBias: 0.002,
    multisample: 0,
  });
  mirror.position.set(26, 0.021, -51.5);
  mirror.rotation.x = -Math.PI / 2;
  const shader = mirror.material as T.ShaderMaterial;
  shader.uniforms.grain = { value: road.normalMap };
  shader.uniforms.wet = { value: road.roughnessMap };
  shader.transparent = true;
  shader.depthWrite = false;
  shader.vertexShader = `varying vec2 asphalt;
 uniform mat4 textureMatrix;
 varying vec4 vUv;
 void main(){
 asphalt=uv*vec2(10.,25.);
 vUv=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
  shader.fragmentShader = `uniform sampler2D grain,wet,tDiffuse;
 varying vec2 asphalt;
 varying vec4 vUv;
 void main(){
 vec2 jitter=texture2D(grain,asphalt).rg-.5;
 float mask=texture2D(wet,asphalt*.31).r;
 vec2 st=vUv.xy/vUv.w+jitter*vec2(.035,.17);
 vec3 reflected=texture2D(tDiffuse,st).rgb;
 gl_FragColor=vec4(min(vec3(1.4),reflected),clamp(.66-.62*mask,.14,.57));
 #include <colorspace_fragment>
 }`;
  return mirror;
}
