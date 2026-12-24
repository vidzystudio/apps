// L'image finale : ce qui est très clair rayonne, puis les couleurs sont accordées comme sur une affiche.
import * as THREE from './lib/three.module.js';

const SOMMETS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (fragment, uniforms) => new THREE.ShaderMaterial({ vertexShader: SOMMETS, fragmentShader: 'varying vec2 vUv;\n' + fragment, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export class Image {
  constructor(rendu) {
    this.rendu = rendu; const v = (value) => ({ value }), o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.vue = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.halos = [4, 8, 16].map(() => [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]);
    this.tri = passe('uniform sampler2D t; uniform vec2 pas; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 a = min(texture2D(t, vUv + pas * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, 4.); c += a * smoothstep(1.12, 2.1, max(a.r, max(a.g, a.b))); } gl_FragColor = vec4(c * .25, 1.); }', { t: v(null), pas: v(new THREE.Vector2()) });
    this.flou = passe('uniform sampler2D t; uniform vec2 pas; void main() { vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + pas * 1.385).rgb + texture2D(t, vUv - pas * 1.385).rgb) * .316; c += (texture2D(t, vUv + pas * 3.231).rgb + texture2D(t, vUv - pas * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: v(null), pas: v(new THREE.Vector2()) });
    this.fin = passe(`uniform sampler2D t, h1, h2, h3; uniform float halo, sat, contraste, vignette; uniform vec3 ombre, clair;
      void main() {
        vec3 c = texture2D(t, vUv).rgb + (texture2D(h1, vUv).rgb * .55 + texture2D(h2, vUv).rgb * .5 + texture2D(h3, vUv).rgb * .55) * halo;
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c *= mix(ombre, clair, smoothstep(.02, .55, l));
        c = pow(max(c, 0.) / .22, vec3(contraste)) * .22; vec2 d = vUv - .5; c *= 1. - vignette * smoothstep(.18, .75, dot(d, d) * 2.);
        c = mix(c, 1. - exp(-(c - .8) / .2) * .2, step(.8, c)); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`, { t: v(this.vue.texture), h1: v(this.halos[0][0].texture), h2: v(this.halos[1][0].texture), h3: v(this.halos[2][0].texture), halo: v(1), sat: v(1), contraste: v(1), vignette: v(0.3), ombre: v(new THREE.Color(1, 1, 1)), clair: v(new THREE.Color(1, 1, 1)) });
    this.toile = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fin); this.toile.frustumCulled = false; this.cam = new THREE.Camera(); this.taille = new THREE.Vector2();
  }
  etaler(matiere, vers) { this.toile.material = matiere; this.rendu.setRenderTarget(vers); this.rendu.render(this.toile, this.cam); }
  dessiner(scene, camera) {
    const r = this.rendu, { x: l, y: h } = r.getDrawingBufferSize(this.taille), U = this.flou.uniforms;
    if (this.vue.width !== l || this.vue.height !== h) { this.vue.setSize(l, h); this.halos.forEach((p, i) => { for (const c of p) c.setSize(Math.ceil(l / (4 << i)), Math.ceil(h / (4 << i))); }); }
    r.setRenderTarget(this.vue); r.render(scene, camera);
    this.tri.uniforms.t.value = this.vue.texture; this.tri.uniforms.pas.value.set(1 / l, 1 / h); this.etaler(this.tri, this.halos[0][0]);
    this.halos.forEach(([a, b], i) => {
      const pas = U.pas.value; U.t.value = i ? this.halos[i - 1][0].texture : a.texture;
      pas.set(1 / a.width, 0); this.etaler(this.flou, b);
      U.t.value = b.texture; pas.set(0, 1 / a.height); this.etaler(this.flou, a);
    });
    this.etaler(this.fin, null);
  }
}
