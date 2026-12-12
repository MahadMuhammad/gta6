import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Sample the display-referred frame so both the emissive signs and the
// premultiplied street lighting retain their existing exposure. Blur only
// the highlights, at a quarter resolution per axis. HUD stays unfiltered.
const vertexShader = `
varying vec2 vUv;
void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
export class Lens {
  private frame?: T.FramebufferTexture;
  private glow = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private pixel = new T.Vector2();
  private uniforms = {
    source: { value: null as T.Texture | null },
    stepUV: { value: this.pixel },
    highlights: { value: this.glow.texture },
  };
  private down = new FullScreenQuad(
    new T.ShaderMaterial({
      vertexShader,
      uniforms: { source: this.uniforms.source, stepUV: this.uniforms.stepUV },
      depthTest: false,
      depthWrite: false,
      fragmentShader: `
    varying vec2 vUv;
    uniform vec2 stepUV;
    uniform sampler2D source;
    vec3 light(vec2 q){
      vec3 c=texture2D(source,q).rgb;
      return c*c*smoothstep(.61,.97,max(c.r,max(c.g,c.b)));
    }
    void main(){
      vec2 d=stepUV;
      gl_FragColor=vec4(.25*(light(vUv+d)+light(vUv-d)+light(vUv+vec2(d.x,-d.y))+light(vUv+vec2(-d.x,d.y))),1.);
    }
  `,
    }),
  );
  private finish = new FullScreenQuad(
    new T.ShaderMaterial({
      vertexShader,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D source, highlights;
    uniform vec2 stepUV;
    vec3 blur(vec2 d){
      return .25*(texture2D(highlights,vUv+d).rgb+texture2D(highlights,vUv-d).rgb+
        texture2D(highlights,vUv+vec2(d.x,-d.y)).rgb+texture2D(highlights,vUv+vec2(-d.x,d.y)).rgb);
    }
    void main(){
      vec3 c=texture2D(source,vUv).rgb;
      vec2 d=stepUV*.62;
      vec3 a=texture2D(source,vUv+vec2(d.x,0.)).rgb;
      vec3 b=texture2D(source,vUv-vec2(d.x,0.)).rgb;
      vec3 e=texture2D(source,vUv+vec2(0.,d.y)).rgb;
      vec3 f=texture2D(source,vUv-vec2(0.,d.y)).rgb;
      // Restrict antialiasing to edges and preserve the textile and road grain.
      float edge=length(a-b)+length(e-f);
      c=mix(c,.25*(a+b+e+f),.49*smoothstep(.22,.72,edge));
      vec2 radius=stepUV*clamp(.004/stepUV.y,3.,8.);
      vec3 spill=.29*blur(radius)+.14*blur(radius*2.3)+.06*blur(radius*vec2(4.6,.53));
      c=c*(.84+.45*c-.26*c*c);
      c+=vec3(.004,.012,.025)*(1.-c)*(1.-c);
      c+=spill*(1.-c);
      vec2 p=vUv*2.-1.;
      c*=1.-.16*smoothstep(.22,1.9,dot(p,p));
      gl_FragColor=vec4(c,1.);
    }
  `,
    }),
  );
  draw(renderer: T.WebGLRenderer) {
    const { width, height } = renderer.domElement;
    if (
      !this.frame ||
      this.frame.image.width !== width ||
      this.frame.image.height !== height
    ) {
      this.release();
      this.frame = new T.FramebufferTexture(width, height);
      this.frame.minFilter = this.frame.magFilter = T.LinearFilter;
      this.uniforms.source.value = this.frame;
      this.glow.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
      this.pixel.set(1 / width, 1 / height);
    }
    renderer.copyFramebufferToTexture(this.frame);
    renderer.setRenderTarget(this.glow);
    this.down.render(renderer);
    renderer.setRenderTarget(null);
    this.finish.render(renderer);
  }
  release() {
    if (!this.frame) return;
    this.frame.dispose();
    this.frame = undefined;
    this.uniforms.source.value = null;
    this.glow.dispose();
  }
}
