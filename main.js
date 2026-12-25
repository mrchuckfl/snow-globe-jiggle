import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a14);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 4.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.9, 0);
controls.minDistance = 2.5;
controls.maxDistance = 8;

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const key = new THREE.DirectionalLight(0xffffff, 1.1);
key.position.set(3, 5, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xaaccff, 0.4);
fill.position.set(-3, 2, -2);
scene.add(fill);

const globeGroup = new THREE.Group();
scene.add(globeGroup);

// Glass
const glass = new THREE.Mesh(
  new THREE.SphereGeometry(1.65, 64, 48),
  new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.05,
    metalness: 0.05,
    transmission: 0.92,
    thickness: 0.5,
    ior: 1.45,
  })
);
glass.position.y = 0.95;
globeGroup.add(glass);

// Base
const base = new THREE.Mesh(
  new THREE.CylinderGeometry(1.15, 1.25, 0.35, 40),
  new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.75 })
);
base.position.y = -0.05;
globeGroup.add(base);

// Character
const character = new THREE.Group();
character.position.y = 0.55;
globeGroup.add(character);

function makeZone(color, pos) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 32, 24),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
  );
  mesh.position.copy(pos);
  character.add(mesh);
  return mesh;
}

const leftBoob  = makeZone(0xffb3c1, new THREE.Vector3(-0.2, 0.62, 0.15));
const rightBoob = makeZone(0xffb3c1, new THREE.Vector3( 0.2, 0.62, 0.15));
const leftButt  = makeZone(0xffd0b0, new THREE.Vector3(-0.16, -0.05, -0.14));
const rightButt = makeZone(0xffd0b0, new THREE.Vector3( 0.16, -0.05, -0.14));

const torso = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.28, 0.65, 8, 16),
  new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.6 })
);
torso.position.y = 0.25;
character.add(torso);

// Store rest positions
const zones = [leftBoob, rightBoob, leftButt, rightButt].map(mesh => ({
  mesh,
  rest: mesh.position.clone(),
  offset: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  freq: mesh === leftBoob || mesh === rightBoob ? 2.3 : 1.6,
  damp: mesh === leftBoob || mesh === rightBoob ? 0.9 : 1.2,
}));

// Snow
const snowCount = 500;
const snowGeo = new THREE.BufferGeometry();
const positions = new Float32Array(snowCount * 3);
const vels = [];
for (let i = 0; i < snowCount; i++) {
  positions[i*3]   = (Math.random()-0.5)*2.6;
  positions[i*3+1] = Math.random()*2.4;
  positions[i*3+2] = (Math.random()-0.5)*2.6;
  vels.push(new THREE.Vector3(
    (Math.random()-0.5)*0.008,
    -0.003 - Math.random()*0.004,
    (Math.random()-0.5)*0.008
  ));
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.018, transparent: true, opacity: 0.85 })
);
snow.position.y = 0.95;
globeGroup.add(snow);

function updateJiggle(dt) {
  zones.forEach(z => {
    const spring = z.offset.clone().multiplyScalar(-z.freq * z.freq);
    const damp = z.vel.clone().multiplyScalar(-z.damp);
    z.vel.add(spring.add(damp).multiplyScalar(dt));
    z.offset.add(z.vel.clone().multiplyScalar(dt));
    z.mesh.position.copy(z.rest).add(z.offset);
  });
}

// Input
let dragging = false;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

window.addEventListener('pointerdown', () => dragging = true);
window.addEventListener('pointerup', () => dragging = false);
window.addEventListener('pointermove', e => {
  if (!dragging) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(zones.map(z => z.mesh));
  if (hits.length) {
    const z = zones.find(z => z.mesh === hits[0].object);
    if (z) {
      z.vel.add(new THREE.Vector3(
        (Math.random()-0.5)*0.25,
        (Math.random()-0.5)*0.15,
        (Math.random()-0.5)*0.15
      ));
    }
  }
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const pos = snow.geometry.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i*3]   += vels[i].x;
    pos[i*3+1] += vels[i].y;
    pos[i*3+2] += vels[i].z;
    if (pos[i*3+1] < -0.7) pos[i*3+1] = 1.5;
  }
  snow.geometry.attributes.position.needsUpdate = true;

  updateJiggle(dt);
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
