// Buntes ZWO-Logo als echtes 3D-Objekt: Umriss aus dem bunten Logo, Tiefe, Licht, farbige Kanten. Dreht sich wie das schwarze.
import * as THREE from "../vendor/three.module.min.js";

export async function mountColorLogo(box) {
  const data = await (await fetch("logo-shape.json")).json();
  const W = data.w, H = data.h;
  const tex = await new THREE.TextureLoader().loadAsync("logo-color.png");
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

  const toV = p => new THREE.Vector2(p[0] - W / 2, H / 2 - p[1]);
  const shapes = data.s.map(s => {
    const sh = new THREE.Shape(s.o.map(toV));
    s.h.forEach(h => sh.holes.push(new THREE.Path(h.map(toV))));
    return sh;
  });
  const depth = 46;
  const geo = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 4, bevelSize: 2.5, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, -depth / 2);
  // Farben aus dem Logo auf Vorderseite, Rückseite und Kanten legen
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, (pos.getY(i) + H / 2) / H);
  uv.needsUpdate = true; geo.computeVertexNormals();

  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: .42, metalness: 0, transparent: false, alphaTest: .4 });
  const side = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: 0, color: new THREE.Color(.62, .62, .62) });
  const mesh = new THREE.Mesh(geo, [face, side]);

  const scene = new THREE.Scene();
  const grp = new THREE.Group(); grp.add(mesh); scene.add(grp);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa89c8c, 2.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-300, 400, 700); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, .7); rim.position.set(500, -100, -400); scene.add(rim);

  const cam = new THREE.PerspectiveCamera(24, W / H, 10, 6000);
  cam.position.set(0, 0, 1720);

  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const cv = r.domElement; cv.className = "zlogo3c"; cv.setAttribute("aria-hidden", "true");
  box.appendChild(cv);
  const fit = () => { const w = box.clientWidth, h = box.clientHeight || w * H / W; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  fit(); const ro = new ResizeObserver(fit); ro.observe(box);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let alive = true;
  (function loop(now) {
    if (!alive || !cv.isConnected) { ro.disconnect(); r.dispose(); return; }
    const t = still ? 0 : (now - t0) / 1000;
    grp.rotation.y = t * (Math.PI * 2 / 16);           // eine Umdrehung in 16 Sekunden, wie das schwarze Logo
    grp.rotation.x = Math.sin(t * .6) * .06;
    grp.position.y = Math.sin(t * 1.3) * 8;
    if (!document.hidden && document.documentElement.classList.contains("bunt")) r.render(scene, cam);
    requestAnimationFrame(loop);
  })(t0);
  return () => { alive = false; };
}
