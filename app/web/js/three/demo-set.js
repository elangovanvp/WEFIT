// The studio around the mannequin: lights, floor, soft shadows, and the things a move uses.
import { THREE } from './stage3d.js';

const V = (a) => new THREE.Vector3(...a);
const solid = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });
const cast = (mesh, parent) => { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; };

function radial(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) r.addColorStop(at, color);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** A box with rounded corners, `h` high, lying on y=0. */
function slab(w, d, h, r, bevel = 0.008) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = d / 2 - bevel;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
  return g;
}

export function createSet(scene, { bare = false } = {}) {
  const floor = new THREE.Group(); scene.add(floor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(92,94,108,.62)'], [0.55, 'rgba(62,64,75,.5)'], [0.86, 'rgba(42,43,50,.3)'], [1, 'rgba(32,33,38,0)']]), transparent: true, depthWrite: false }));
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.862, 0.868, 96), new THREE.MeshBasicMaterial({ color: 0xf1ece1, transparent: true, opacity: 0.13, depthWrite: false }));
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.ShadowMaterial({ opacity: 0.34, depthWrite: false }));
  for (const [m, y, order] of [[disc, -0.004, -3], [rim, -0.003, -2], [catcher, -0.001, -1]]) { m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = order; floor.add(m); }
  catcher.receiveShadow = true;
  disc.visible = rim.visible = !bare; // a still picture has no floor of its own

  // contact shadows: a soft dark patch under whatever is near the floor
  const spot = radial([[0, 'rgba(0,0,0,.75)'], [0.45, 'rgba(0,0,0,.38)'], [1, 'rgba(0,0,0,0)']]);
  const blobAt = [['heelL', 0.085], ['ballL', 0.1], ['heelR', 0.085], ['ballR', 0.1], ['palmL', 0.1], ['palmR', 0.1], ['kneeL', 0.11], ['kneeR', 0.11], ['elbowL', 0.1], ['elbowR', 0.1], ['sacrum', 0.27], ['back', 0.3], ['head', 0.17], ['belly', 0.27]];
  const plane = new THREE.PlaneGeometry(2, 2);
  const blobs = blobAt.map(([name, r]) => {
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.setScalar(r); m.renderOrder = 1; scene.add(m);
    return [name, m];
  });

  const rig = new THREE.Group(); scene.add(rig); // turns with the camera, so the light always flatters
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x23242c, 1.25));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.1);
  key.position.set(1.1, 3.2, 1.7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.8, bottom: -1.5, near: 0.5, far: 7 });
  const back = new THREE.DirectionalLight(0xb7a8e3, 2.4); back.position.set(-1.8, 1.7, -1.9);
  const edge = new THREE.DirectionalLight(0x7fd1ae, 0.75); edge.position.set(2.2, 0.7, -1.1);
  rig.add(key, key.target, back, edge);

  let props = new THREE.Group(), live = [];
  scene.add(props);
  const clear = () => {
    scene.remove(props);
    props.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    props = new THREE.Group(); scene.add(props); live = [];
  };

  const makers = {
    chair({ at = [0, 0, 0], yaw = 0, low = false }) {
      const tall = low ? 0.26 : 0.46; // a low back where the head comes over the seat
      const g = new THREE.Group(), wood = solid(0x6a6283, { roughness: 0.45 }), leg = solid(0xa39daf, { metalness: 0.55, roughness: 0.35 });
      cast(new THREE.Mesh(slab(0.44, 0.42, 0.045, 0.05), wood), g).position.y = 0.405;
      for (const x of [-0.185, 0.185]) for (const z of [-0.17, 0.17]) cast(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.014, 0.41, 12), leg), g).position.set(x, 0.205, z);
      for (const x of [-0.185, 0.185]) cast(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, tall, 12), leg), g).position.set(x, 0.44 + tall / 2, -0.19);
      cast(new THREE.Mesh(slab(0.43, 0.035, low ? 0.11 : 0.17, 0.012), wood), g).position.set(0, low ? 0.58 : 0.73, -0.19);
      g.position.set(...at); g.rotation.y = (yaw * Math.PI) / 180;
      return g;
    },
    wall({ z }) {
      const g = new THREE.Group();
      const panel = new THREE.Mesh(slab(1.1, 0.06, 1.85, 0.02), solid(0x4b4a5a, { transparent: true, opacity: 0.6, depthWrite: false }));
      panel.position.z = 0.03; panel.receiveShadow = true; panel.renderOrder = 2;
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.1, 1.85)), new THREE.LineBasicMaterial({ color: 0xb7a8e3, transparent: true, opacity: 0.5 }));
      line.position.set(0, 0.925, 0);
      g.add(panel, line); g.position.z = z;
      return g;
    },
    mat({ z = 0, len = 1.7, wide = 0.66 }) {
      const m = new THREE.Mesh(slab(wide, len, 0.008, 0.07, 0.002), solid(0x32313f, { roughness: 0.94 }));
      m.position.set(0, -0.0078, z); m.receiveShadow = true;
      return m;
    },
    bottles() {
      const g = new THREE.Group();
      const shell = solid(0xb7a8e3, { roughness: 0.18, metalness: 0.25 }), cap = solid(0xff7a66, { roughness: 0.4 });
      const profile = [[0, -0.11], [0.032, -0.108], [0.037, -0.095], [0.037, 0.04], [0.033, 0.062], [0.016, 0.085], [0.016, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
      for (let i = 0; i < 2; i++) {
        const b = new THREE.Group(), inner = new THREE.Group();
        b.scale.setScalar(0.85);
        cast(new THREE.Mesh(new THREE.LatheGeometry(profile, 24), shell), inner);
        cast(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.028, 16), cap), inner).position.y = 0.112;
        inner.rotation.z = -Math.PI / 2; // lies along the hand's x, across the fingers
        b.add(inner); g.add(b);
        live.push((body) => {
          const h = body.sides[i];
          b.position.set(0, -0.052, 0.062).applyQuaternion(h.handQ).add(h.wrist); b.quaternion.copy(h.handQ);
          inner.rotation.z = i === 0 ? Math.PI / 2 : -Math.PI / 2; // caps point towards the thumbs, inwards
        });
      }
      return g;
    },
    band({ at }) {
      const g = new THREE.Group(), rubber = solid(0xff7a66, { roughness: 0.55, emissive: 0x3a1510 });
      const unit = new THREE.CylinderGeometry(0.009, 0.009, 1, 8), Y = new THREE.Vector3(0, 1, 0);
      const parts = [0, 1, 2].map(() => cast(new THREE.Mesh(unit, rubber), g));
      const stretch = (m, a, b) => {
        const d = b.clone().sub(a);
        m.position.copy(a).addScaledVector(d, 0.5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(Y, d.normalize());
      };
      live.push((body) => {
        const [l, r] = body.sides, L = V(at[0]), R = V(at[1]);
        stretch(parts[0], l.palm, L); stretch(parts[1], L, R); stretch(parts[2], R, r.palm);
      });
      return g;
    },
  };

  return {
    /** Places the floor under the move and builds what it uses. */
    show(list = [], centre, radius) {
      clear();
      floor.position.set(centre.x, 0, centre.z); floor.scale.set(radius, 1, radius);
      key.target.position.set(0, 0, 0);
      rig.position.set(centre.x, 0, centre.z);
      for (const p of list) props.add(makers[p.type](p));
    },
    update(body, azimuth) {
      rig.rotation.y = azimuth;
      for (const f of live) f(body);
      for (const [name, m] of blobs) {
        const p = body.markers[name], low = Math.max(0, 1 - Math.max(0, p.y - 0.02) / 0.22);
        m.visible = low > 0.02; m.position.set(p.x, 0.0012, p.z); m.material.opacity = low * 0.8;
      }
    },
    dispose() { clear(); spot.dispose(); plane.dispose(); key.dispose(); },
  };
}
