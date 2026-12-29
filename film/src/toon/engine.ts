// Toon render engine: three.js world + 2D character cards + ink / grade / depth-of-field passes.
// Every frame is a pure function of its state (Remotion renders frames in any order, in many tabs).
// The render passes (normal-depth ink, grade, DOF), the card system and the sky follow the
// ricksclips-style kit's engine/web/main_template.js (MIT, (c) 2026 @caesarscales).
import * as THREE from 'three';
import {Cam, V3} from './motion';
import * as P from './paint';

export type Light = {
  sky: string; ground: string; hemi: number; sun: string; sunI: number; az: number; el: number;
  fog: string; fogNear: number; fogFar: number; skyTop: string; skyHor: string; sunDisc?: string; sunSize?: number;
  sat: number; gain?: string; lift?: string; vig?: number; shadowExt?: number;
};
export type Actor = {
  key: string; draw: (g: CanvasRenderingContext2D) => void; x: number; y: number; z: number;
  s?: number; flip?: boolean; alpha?: number; ground?: number; blob?: boolean; order?: number; yaw?: number; roll?: number;
};
export type Dof = {focus: number; cinf: number; near?: number};
export type FrameState = {cam: Cam; light: Light; dof: Dof; actors: Actor[]; shadowAt?: V3};

export type EngineOpts = {w?: number; h?: number; ink?: number; cardScale?: number};
const rx = (a: number) => (a * Math.PI) / 180;
export const CARD_H = 2.25;                    // metres; the card canvas is a 600x1000 design (soles at y = 975)

// ---------- normal + depth materials (the ink pass reads these) ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: 'varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }',
  side: THREE.DoubleSide,
});
const cardNd = (map: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: {map: {value: map}},
  vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }',
  side: THREE.DoubleSide,
});

class Card {
  c: HTMLCanvasElement; g: CanvasRenderingContext2D; t: THREE.CanvasTexture; mat: THREE.MeshBasicMaterial;
  mesh: THREE.Mesh; blob: THREE.Mesh; key = ''; cw: number; ch: number;
  /** res: card texture scale (1 = 1200x2000; close-ups of a face want 2) */
  constructor(scene: THREE.Scene, geo: THREE.PlaneGeometry, blobTex: THREE.Texture, res = 1) {
    this.cw = Math.round(1200 * res); this.ch = Math.round(2000 * res);
    [this.c, this.g] = P.canvas(this.cw, this.ch);
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    // UNLIT: faces stay pure white in every light (film/TOON.md CHARACTERS)
    this.mat = new THREE.MeshBasicMaterial({map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: false});
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5});
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: blobTex, transparent: true, depthWrite: false}));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.mesh.visible = this.blob.visible = false;
  }
  draw(key: string, fn: (g: CanvasRenderingContext2D) => void) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cw, this.ch); g.setTransform(this.cw / 600, 0, 0, this.ch / 1000, 0, 0);
    fn(g); this.t.needsUpdate = true;
  }
}

const fsVert = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class ToonEngine {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera; w: number; h: number; cardScale: number;
  grad: THREE.DataTexture; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight;
  sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; clouds: THREE.Mesh[] = [];
  cards: Card[] = []; cardGeo: THREE.PlaneGeometry; blobTex: THREE.Texture;
  rtColor: THREE.WebGLRenderTarget; rtNd: THREE.WebGLRenderTarget; rtInk: THREE.WebGLRenderTarget;
  fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); inkScene: THREE.Scene; dofScene: THREE.Scene;
  inkU: Record<string, THREE.IUniform>; dofU: Record<string, THREE.IUniform>;

  /** opts: frame size (default the 1080x1920 Short), ink width in px (default 2.5 at 1080 on the short side), card texture scale */
  constructor(canvas: HTMLCanvasElement, opts: EngineOpts = {}) {
    const W = opts.w ?? 1080, H = opts.h ?? 1920;
    this.w = W; this.h = H; this.cardScale = opts.cardScale ?? 1;
    this.camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 2500);
    this.renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true});
    this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping;
    const d = new Uint8Array([95, 95, 95, 255, 255, 255, 255, 255]);
    this.grad = new THREE.DataTexture(d, 2, 1); this.grad.minFilter = this.grad.magFilter = THREE.NearestFilter; this.grad.needsUpdate = true;
    // sky dome
    this.skyU = {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sunDir: {value: new THREE.Vector3()}, sunCol: {value: new THREE.Color()}, sunSize: {value: 0}};
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
        void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
          float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
          gl_FragColor = vec4(c,1.); }`,
    }));
    this.sky.userData.sky = true; this.scene.add(this.sky);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#ffffff', 2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 2;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.scene.fog = new THREE.Fog('#ffffff', 40, 600);
    // cards
    this.cardGeo = new THREE.PlaneGeometry(CARD_H * 0.6, CARD_H); this.cardGeo.translate(0, CARD_H / 2 - CARD_H * 0.025, 0);
    this.blobTex = P.tex(P.radial('26,18,40', 0.55));
    // post
    this.rtColor = new THREE.WebGLRenderTarget(W, H, {samples: 4, type: THREE.HalfFloatType});
    this.rtNd = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
    this.rtInk = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType});
    const fs = (mat: THREE.Material) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)); return s; };
    this.inkU = {col: {value: this.rtColor.texture}, nd: {value: this.rtNd.texture}, res: {value: new THREE.Vector2(W, H)}, px: {value: opts.ink ?? 2.5 * Math.min(W, H) / 1080},
      sat: {value: 1.08}, lift: {value: new THREE.Color(0, 0, 0)}, gain: {value: new THREE.Color(1, 1, 1)}, vig: {value: 0.2}, flash: {value: 0}, wipe: {value: 0}};
    this.inkScene = fs(new THREE.ShaderMaterial({uniforms: this.inkU, vertexShader: fsVert,
      fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash, wipe; uniform vec3 lift, gain; varying vec2 vUv;
      float edgeAt(vec2 uv, float r){
        vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
        float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
        for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
          vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
          float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
          if (card && ds > 0.) continue;
          if (card) ds = 1e4;
          vec3 ns = s.rgb*2.-1.;
          e = max(e, smoothstep(.006, .02, (ds - d)/d));
          if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
        }
        return e * (1. - smoothstep(140., 520., d)*.8);
      }
      void main(){
        vec3 c = texture2D(col, vUv).rgb;
        float e = edgeAt(vUv, px);
        c = mix(c, vec3(.012,.01,.014), e);
        float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
        c = c*gain + lift;
        vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
        c = mix(c, vec3(1.), flash);
        // foreground wipe (motion.ts, set changes): a dark slanted panel crosses right to left, full cover at wipe = 0.5
        if (wipe > 0.) { float x = vUv.x + (vUv.y - .5) * .18, l = 1.12 - 2.5 * wipe, r = l + 1.26;
          c = mix(c, vec3(.014, .011, .02), smoothstep(l - .03, l + .03, x) * (1. - smoothstep(r - .03, r + .03, x))); }
        gl_FragColor = vec4(c,1.); }`}));
    this.dofU = {src: {value: this.rtInk.texture}, nd: {value: this.rtNd.texture}, res: {value: new THREE.Vector2(W, H)}, focus: {value: 5}, cinf: {value: 0}, near: {value: 1}};
    const dofMat = new THREE.ShaderMaterial({uniforms: this.dofU, vertexShader: fsVert,
      fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
      float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
      void main(){
        float c0 = coc(vUv);
        if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
        vec3 acc = vec3(0.); float wsum = 0.;
        for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
          vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
          float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
          acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
        gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }`});
    dofMat.toneMapped = false;
    this.dofScene = fs(dofMat);
  }

  // ---------- building helpers ----------
  toon(opts: THREE.MeshToonMaterialParameters) { return new THREE.MeshToonMaterial({gradientMap: this.grad, ...opts}); }
  texMat(c: HTMLCanvasElement, rx_ = 1, ry_ = 1, color = '#ffffff') { return this.toon({map: P.tex(c, rx_, ry_), color}); }
  add(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent: THREE.Object3D = this.scene, cast = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  }
  /** Box with world-scaled UVs (one texture tile per t metres). */
  tbox(w: number, h: number, d: number, t = 2) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
    return g;
  }
  /** A sagging wire between two points (3D, inked). */
  wire(a: V3, b: V3, sag = 0.4, r = 0.025, mat?: THREE.Material, parent: THREE.Object3D = this.scene) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const m = this.add(new THREE.TubeGeometry(curve, 48, r, 6, false), mat ?? this.toon({color: '#2a2430'}), 0, 0, 0, parent, false);
    m.userData.curve = curve; return m;
  }
  addClouds(n: number, seed: number, dist = [700, 1000], height = [110, 300]) {
    const r = P.rng(seed);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({map: P.tex(P.cloud(i + seed)), transparent: true, fog: false, depthWrite: false}));
      const a = r() * Math.PI * 2, d = dist[0] + r() * (dist[1] - dist[0]);
      m.position.set(Math.cos(a) * d, height[0] + r() * (height[1] - height[0]), Math.sin(a) * d); m.scale.setScalar(180 + r() * 160);
      m.userData.ndSkip = true; m.userData.drift = 0.02 + r() * 0.03; m.userData.base = m.position.clone(); m.renderOrder = -1;
      this.scene.add(m); this.clouds.push(m);
    }
  }

  // ---------- per frame ----------
  private applyLight(L: Light, focus: THREE.Vector3) {
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemi;
    this.sun.color.set(L.sun); this.sun.intensity = L.sunI;
    const fog = this.scene.fog as THREE.Fog; fog.color.set(L.fog); fog.near = L.fogNear; fog.far = L.fogFar;
    (this.skyU.top.value as THREE.Color).set(L.skyTop); (this.skyU.hor.value as THREE.Color).set(L.skyHor);
    (this.skyU.sunCol.value as THREE.Color).set(L.sunDisc ?? '#000000'); this.skyU.sunSize.value = L.sunSize ?? 0;
    this.inkU.sat.value = L.sat; (this.inkU.gain.value as THREE.Color).set(L.gain ?? '#ffffff'); (this.inkU.lift.value as THREE.Color).set(L.lift ?? '#000000');
    this.inkU.vig.value = L.vig ?? 0.2;
    const az = rx(L.az), el = rx(L.el), dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    (this.skyU.sunDir.value as THREE.Vector3).copy(dir);
    this.sun.position.copy(focus).addScaledVector(dir, 80); this.sun.target.position.copy(focus);
    const ext = L.shadowExt ?? 22, sc = this.sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
  }
  private drawActors(list: Actor[]) {
    this.cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
    list.forEach((a, i) => {
      const c = this.cards[i] ?? (this.cards[i] = new Card(this.scene, this.cardGeo, this.blobTex, this.cardScale));
      c.draw(a.key, a.draw);
      const al = a.alpha ?? 1;
      c.mesh.visible = al > 0.03; c.mesh.position.set(a.x, a.y, a.z);
      const s = a.s ?? 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
      c.mesh.rotation.set(0, Math.atan2(this.camera.position.x - a.x, this.camera.position.z - a.z) + (a.yaw ?? 0), a.roll ?? 0);
      c.mat.opacity = al; c.mesh.castShadow = al > 0.5; c.mesh.renderOrder = a.order ?? 2;
      if (a.blob !== false) { c.blob.visible = al > 0.03; (c.blob.material as THREE.MeshBasicMaterial).opacity = al; c.blob.position.set(a.x, (a.ground ?? a.y) + 0.015, a.z); c.blob.scale.set(0.95 * s, 0.55 * s, 1); }
    });
  }
  private swapForNd(on: boolean) {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      if (on) {
        m.userData.mat0 = m.material;
        if (m.userData.ndSkip || m.userData.sky) { m.userData.vis0 = m.visible; m.visible = false; return; }
        m.material = m.userData.nd ?? ndMat;
      } else {
        m.material = m.userData.mat0; if (m.userData.vis0 !== undefined) { m.visible = m.userData.vis0; delete m.userData.vis0; }
      }
    });
  }

  render(st: FrameState, f: number) {
    const C = st.cam, cam = this.camera;
    cam.position.set(...C.pos); cam.up.set(0, 1, 0); cam.lookAt(...C.look); cam.rotateZ(rx(C.roll));
    cam.fov = C.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.applyLight(st.light, new THREE.Vector3(...(st.shadowAt ?? C.look)));
    this.drawActors(st.actors);
    this.sky.position.copy(cam.position);
    for (const c of this.clouds) { c.quaternion.copy(cam.quaternion); c.position.x = (c.userData.base as THREE.Vector3).x + f * (c.userData.drift as number) * 10; }
    const r = this.renderer;
    // pass A: colour
    r.setRenderTarget(this.rtColor); r.setClearColor(0x000000, 1); r.clear(); r.render(this.scene, cam);
    // pass B: normal + depth (no fog, no shadows)
    const fog = this.scene.fog; this.scene.fog = null; r.shadowMap.enabled = false;
    this.swapForNd(true); r.setRenderTarget(this.rtNd); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, cam); this.swapForNd(false);
    this.scene.fog = fog; r.shadowMap.enabled = true;
    // ink + grade, then lens
    this.inkU.flash.value = C.flash ?? 0; this.inkU.wipe.value = C.wipe ?? 0;
    r.setRenderTarget(this.rtInk); r.render(this.inkScene, this.fsCam);
    this.dofU.focus.value = st.dof.focus; this.dofU.cinf.value = st.dof.cinf; this.dofU.near.value = st.dof.near ?? 1;
    r.setRenderTarget(null); r.render(this.dofScene, this.fsCam);
  }
}
