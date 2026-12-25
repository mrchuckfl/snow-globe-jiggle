import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a12);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.5, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.8, 0);

// Lights
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
keyLight.position.set(2, 4, 3);
scene.add(keyLight);
const rim = new THREE.DirectionalLight(0xaaccff, 0.5);
rim.position.set(-2, 1, -2);
scene.add(rim);

// Globe group (everything inside rotates together if desired)
const globeGroup = new THREE.Group();
scene.add(globeGroup);

// Glass sphere
const glassGeo = new THREE.SphereGeometry(1.6, 64, 48);
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.15,
  roughness: 0.05,
  metalness: 0.1,
  transmission: 0.9,
  thickness: 0.4,
  ior: 1.5,
});
const glass = new THREE.Mesh(glassGeo, glassMat);
glass.position.y = 0.9;
glass.castShadow = false;
globeGroup.add(glass);

// Wooden base
const baseGeo = new THREE.CylinderGeometry(1.1, 1.2, 0.4, 32);
const baseMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 });
const base = new THREE.Mesh(baseGeo, baseMat);
base.position.y = -0.1;
globeGroup.add(base);

// Character placeholder group
const character = new THREE.Group();
character.position.y = 0.6;
globeGroup.add(character);

// Four independent jiggle zones (placeholders — replace with real meshes/bones later)
function makeZone(color, pos, scale) {
  const geo = new THREE.SphereGeometry(0.22, 24, 16);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  mesh.scale.setScalar(scale);
  character.add(mesh);
  return mesh;
}

const leftBoob  = makeZone(0xffaaaa, new THREE.Vector3(-0.18, 0.55, 0.12), 1.1);
const rightBoob = makeZone(0xffaaaa, new THREE.Vector3( 0.18, 0.55, 0.12), 1.1);
const leftButt  = makeZone(0xffccaa, new THREE.Vector3(-0.14, -0.15, -0.12), 1.0);
const rightButt = makeZone(0xffccaa, new THREE.Vector3( 0.14, -0.15, -0.12), 1.0);

// Simple body placeholder
const torso = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.25, 0.7, 8, 16),
  new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 })
);
torso.position.y = 0.2;
character.add(torso);

// Snow particles
const snowCount = 400;
const snowGeo = new THREE.BufferGeometry();
const positions = new Float32Array(snowCount * 3);
const velocities = [];
for (let i = 0; i < snowCount; i++) {
  positions[i * 3]     = (Math.random() - 0.5) * 2.4;
  positions[i * 3 + 1] = Math.random() * 2.2;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
  velocities.push(new THREE.Vector3(
    (Math.random() - 0.5) * 0.01,
    -0.002 - Math.random() * 0.004,
    (Math.random() - 0.5) * 0.01
  ));
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.015, transparent: true, opacity: 0.8 });
const snow = new THREE.Points(snowGeo, snowMat);
snow.position.y = 0.9;
globeGroup.add(snow);

// Simple jiggle physics state
const zones = [
  { mesh: leftBoob,  offset: new THREE.Vector3(), vel: new THREE.Vector3(), freq: 2.4, damp: 0.85 },
  { mesh: rightBoob, offset: new THREE.Vector3(), vel: new THREE.Vector3(), freq: 2.1, damp: 0.85 },
  { mesh: leftButt,  offset: new THREE.Vector3(), vel: new THREE.Vector3(), freq: 1.7, damp: 1.1 },
  { mesh: rightButt, offset: new THREE.Vector3(), vel: new THREE.Vector3(), freq: 1.5, damp: 1.1 },
];

function updateJiggle(dt) {
  zones.forEach(z => {
    const spring = z.offset.clone().multiplyScalar(-z.freq * z.freq);
    const damp   = z.vel.clone().multiplyScalar(-z.damp);
    z.vel.add(spring.add(damp).multiplyScalar(dt));
    z.offset.add(z.vel.clone().multiplyScalar(dt));
    z.mesh.position.add(z.offset); // visual only — better to store rest pose later
    z.offset.multiplyScalar(0.98); // soft return
  });
}

// Drag to apply force
let isDragging = false;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

window.addEventListener('pointerdown', () => isDragging = true);
window.addEventListener('pointerup', () => isDragging = false);
window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([leftBoob, rightBoob, leftButt, rightButt]);
  if (hits.length) {
    const zone = zones.find(z => z.mesh === hits[0].object);
    if (zone) {
      const force = new THREE.Vector3(
        (Math.random() - 0.5) * 0.15,
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.1
      );
      zone.vel.add(force);
    }
  }
});

// Animation loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Snow fall + wrap
  const pos = snow.geometry.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3]     += velocities[i].x;
    pos[i * 3 + 1] += velocities[i].y;
    pos[i * 3 + 2] += velocities[i].z;
    if (pos[i * 3 + 1] < -0.8) pos[i * 3 + 1] = 1.4;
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
