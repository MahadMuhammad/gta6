import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
// A single planar capture. Use the actual asphalt normal and roughness to break the reflection.
export function surface(road: T.MeshStandardMaterial) {
  const mirror = new Reflector(new T.PlaneGeometry(128, 327), {
    textureWidth: 512,
    textureHeight: 288,
    clipBias: 0.002,
    multisample: 0,
  });
  mirror.position.set(-4, 0.021, 32.5);
  mirror.rotation.x = -Math.PI / 2;
  const shader = mirror.material as T.ShaderMaterial;
  shader.uniforms.grain = { value: road.normalMap };
  shader.uniforms.wet = { value: road.roughnessMap };
  shader.uniforms.seconds = { value: 0 };
  shader.transparent = true;
  shader.depthWrite = false;
  shader.vertexShader = `varying vec2 asphalt;
 uniform mat4 textureMatrix;
 varying vec4 vUv;
 void main(){
 asphalt=(uv*vec2(128.,327.)-vec2(60.,168.))*vec2(10./68.,25./159.);
 vUv=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
  shader.fragmentShader = `uniform sampler2D grain,wet,tDiffuse;
 varying vec2 asphalt;
 varying vec4 vUv;
 uniform float seconds;
 // Sparse expanding rain rings, anchored to the street in texture space.
 vec2 ripple(vec2 uv){
   vec2 cell=floor(uv);
   vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
   seed+=dot(seed,seed.yzx+33.33);
   seed=fract((seed.xxy+seed.yzz)*seed.zyx);
   float t=fract(seed.z+seconds*.78);
   vec2 local=fract(uv)-.5-(seed.xy-.5)*.46;
   float r=length(local);
   float ring=1.-smoothstep(.008,.044,abs(r-t*.34));
   return local*ring*(1.-t)*(1.-smoothstep(.14,.26,r));
 }
 void main(){
 vec2 jitter=texture2D(grain,asphalt).rg-.5;
 float mask=texture2D(wet,asphalt*.31).r;
 float pool=1.-smoothstep(.24,.66,mask+.08*texture2D(grain,asphalt*.57).r);
 float nearWeight=1.-smoothstep(3.,16.,vUv.w);
 vec2 distortion=jitter*mix(vec2(.042,.20),vec2(.009,.048),pool);
 if(nearWeight>0.)distortion+=ripple(asphalt*10.)*nearWeight*vec2(.034,.13);
 vec2 st=vUv.xy/vUv.w+distortion;
 vec3 reflected=texture2D(tDiffuse,st).rgb;
 gl_FragColor=vec4(min(vec3(1.4),reflected),clamp(.57-.52*mask+.23*pool+.09*(1.-nearWeight),.11,.66));
 #include <colorspace_fragment>
 }`;
  return mirror;
}
