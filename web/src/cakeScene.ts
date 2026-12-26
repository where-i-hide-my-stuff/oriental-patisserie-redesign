import {
  ACESFilmicToneMapping,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CakeColor, nameLines } from './art';
import { logoPath } from './Logo';

// The cake in 3D. Only Cake3d.tsx loads this file, because it brings the whole of three.js.
// It draws only while something moves

type Options = {
  canvas: HTMLCanvasElement;
  // In the open gold box, or on a gold plate
  boxed: boolean;
  onLost: () => void;
  onTap: () => void;
};
export type CakeScene = {
  show: (name: string, color: CakeColor) => void;
  turn: () => void;
  slice: (out: boolean) => void;
  stop: () => void;
};

const radius = 2;
const height = 1.35;
const swirls = 24;
// The slice is as wide as three swirls, so no swirl is cut
const sliceAngle = (3 * 2 * Math.PI) / swirls;
const sliceMiddle = Math.PI / 4;
const sliceStart = sliceMiddle - sliceAngle / 2;
const full = 2 * Math.PI;
const gold = '#c79a30';

// The side of the cake from the middle of the top to the bottom, with a round edge
function outline() {
  const edge = 0.16;
  const points = [new Vector2(0, height)];
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * (Math.PI / 2);
    points.push(new Vector2(radius - edge + edge * Math.sin(angle), height - edge + edge * Math.cos(angle)));
  }
  points.push(new Vector2(radius, 0));
  return points;
}

// One turn of the piping bag: a star that twists and gets smaller
function swirlShape() {
  const rows = 14;
  const columns = 48;
  const positions: number[] = [];
  const faces: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const size = 0.27 * Math.pow(1 - v, 0.65) * (1 + 0.12 * Math.sin(v * Math.PI));
    for (let column = 0; column <= columns; column++) {
      const angle = (column / columns) * full;
      const r = size * (1 + 0.17 * Math.cos(6 * angle + v * 5));
      positions.push(r * Math.cos(angle), v * 0.36, r * Math.sin(angle));
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        faces.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

function paint(width: number, tall: number, draw: (brush: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = tall;
  const brush = canvas.getContext('2d');
  if (brush) draw(brush);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Inside: sponge and cream. What is really in a cake, the shop decides with the customer
const layers = () =>
  paint(512, 346, (brush) => {
    brush.fillStyle = '#fff6e4';
    brush.fillRect(0, 0, 512, 346);
    // Always the same crumbs
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const top of [30, 138, 246]) {
      brush.fillStyle = '#d9a55c';
      brush.fillRect(0, top, 486, 78);
      for (let i = 0; i < 420; i++) {
        brush.fillStyle = random() > 0.5 ? 'rgb(150 92 34 / 0.35)' : 'rgb(255 226 168 / 0.5)';
        brush.beginPath();
        brush.ellipse(random() * 484, top + 3 + random() * 72, 1 + random() * 4, 1 + random() * 2, 0, 0, full);
        brush.fill();
      }
      brush.fillStyle = 'rgb(140 84 30 / 0.45)';
      brush.fillRect(0, top + 75, 486, 3);
    }
  });

const logos = () =>
  paint(1024, 1024, (brush) => {
    brush.fillStyle = '#fffdf6';
    brush.fillRect(0, 0, 1024, 1024);
    brush.fillStyle = '#e9d9ab';
    const logo = new Path2D(logoPath);
    brush.rotate(-0.3);
    for (let row = -1; row < 12; row++)
      for (let column = -4; column < 7; column++) {
        brush.setTransform(1, 0, 0, 1, 0, 0);
        brush.rotate(-0.3);
        brush.translate(column * 230 + (row % 2) * 115, row * 120);
        brush.scale(0.14, 0.14);
        brush.fill(logo);
      }
  });

const lidLogo = () =>
  paint(1024, 512, (brush) => {
    brush.fillStyle = '#fff';
    brush.translate(205, 100);
    brush.scale(0.53, 0.53);
    brush.fill(new Path2D(logoPath));
  });

export async function startCake({ canvas, boxed, onLost, onTap }: Options): Promise<CakeScene> {
  const style = getComputedStyle(canvas);
  const font = style.fontFamily;
  // The writing is a picture: the letters must be there before it is painted
  await Promise.all([document.fonts?.load(`600 40px ${font}`, 'Aa'), document.fonts?.load(`600 40px ${font}`, 'سم')]);

  // Throws when the browser has no WebGL. The drawing then stays
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;

  const scene = new Scene();
  const room = new RoomEnvironment();
  const light = new PMREMGenerator(renderer);
  const surroundings = light.fromScene(room, 0.04);
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.55;
  light.dispose();
  room.dispose();

  const sun = new DirectionalLight('#fff3df', 2.4);
  sun.position.set(-3.5, 7, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  scene.add(sun);

  const camera = new PerspectiveCamera(28, 1, 0.1, 40);

  const frosting = new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const cream = new MeshStandardMaterial({
    color: '#fff7e8',
    roughness: 0.5,
    emissive: '#fff1d6',
    emissiveIntensity: 0.22,
  });
  const metal = new MeshStandardMaterial({ color: gold, metalness: 0.95, roughness: 0.28 });
  const inside = new MeshStandardMaterial({ map: layers(), roughness: 0.9, side: DoubleSide });

  // The writing, painted again for every letter
  const board = document.createElement('canvas');
  board.width = board.height = 1024;
  const writing = new CanvasTexture(board);
  writing.colorSpace = SRGBColorSpace;
  writing.anisotropy = 8;
  const letters = new MeshStandardMaterial({ map: writing, transparent: true, roughness: 0.5, polygonOffset: true });
  letters.polygonOffsetFactor = -2;

  const add = (to: Object3D, mesh: Mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };

  // Turns with the finger: the plate, the cake and its slice
  const table = new Group();
  const piece = new Group();
  scene.add(table);
  table.add(piece);

  const cut: Mesh[] = [];
  const side = outline();
  // From the bottom up, so the outside is the side that is seen
  const wall = [...side].reverse();
  const profile = new ShapeGeometry(new Shape([new Vector2(0, 0), ...side]));
  const uv = profile.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / radius, uv.getY(i) / height);
  const swirl = swirlShape();
  const pearl = new SphereGeometry(0.055, 16, 12);
  const place = new Object3D();

  // A part of the cake: its outside, two cut sides, its share of the writing and the cream
  function part(to: Group, start: number, angle: number, first: number, count: number) {
    add(to, new Mesh(new LatheGeometry(wall, Math.ceil((96 * angle) / full), start, angle), frosting));
    for (const at of [start, start + angle]) {
      const face = add(to, new Mesh(profile, inside));
      face.rotation.y = at - Math.PI / 2;
      face.castShadow = false;
      cut.push(face);
    }
    // Circles start at the right and go against the clock, the cake starts in front
    const top = new Mesh(new CircleGeometry(1.42, 64, start - Math.PI / 2, angle), letters);
    top.rotation.x = -Math.PI / 2;
    top.position.y = height + 0.004;
    top.receiveShadow = true;
    to.add(top);

    const rings = [
      { shape: swirl, material: cream, r: 1.69, y: height - 0.02, size: 1 },
      { shape: swirl, material: cream, r: radius + 0.06, y: 0, size: 0.72 },
      { shape: pearl, material: metal, r: 1.36, y: height + 0.03, size: 1 },
    ];
    for (const { shape, material, r, y, size } of rings) {
      const ring = new InstancedMesh(shape, material, count);
      for (let i = 0; i < count; i++) {
        const angle = ((first + i + 0.5) / swirls) * full + sliceStart;
        place.position.set(r * Math.sin(angle), y, r * Math.cos(angle));
        place.rotation.y = angle;
        place.scale.setScalar(size);
        place.updateMatrix();
        ring.setMatrixAt(i, place.matrix);
      }
      ring.castShadow = ring.receiveShadow = true;
      to.add(ring);
    }
  }
  part(piece, sliceStart, sliceAngle, 0, 3);
  part(table, sliceStart + sliceAngle, full - sliceAngle, 3, swirls - 3);

  if (boxed) {
    const card = new MeshStandardMaterial({ color: '#a87c10', metalness: 0.35, roughness: 0.45 });
    const paper = new MeshStandardMaterial({ map: logos(), roughness: 0.95 });
    const box = new Group();
    const half = 2.65;
    const rim = 0.75;
    add(box, new Mesh(new PlaneGeometry(2 * half, 2 * half), paper)).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const board = add(box, new Mesh(new ExtrudeGeometry(square(2 * half + 0.14, rim), flat), card));
      const angle = (i * Math.PI) / 2;
      board.rotation.y = angle;
      board.position.set(half * Math.sin(angle), rim / 2, half * Math.cos(angle));
    }
    const lid = new Group();
    add(lid, new Mesh(new ExtrudeGeometry(square(2 * half + 0.14, 2.5), flat), card)).position.y = 1.25;
    const name = new Mesh(
      new PlaneGeometry(3.6, 1.8),
      new MeshStandardMaterial({ map: lidLogo(), transparent: true, roughness: 0.6 }),
    );
    name.position.set(0, 1.25, 0.09);
    lid.add(name);
    lid.position.set(0, rim, -half);
    lid.rotation.x = -0.5;
    box.add(lid);
    box.position.y = -0.14;
    scene.add(box);
    add(table, new Mesh(new CylinderGeometry(2.4, 2.4, 0.06, 96), metal)).position.y = -0.06;
  } else {
    const plate = [
      [0, -0.07],
      [2.35, -0.07],
      [2.65, 0.03],
      [2.72, 0.02],
      [2.4, -0.16],
      [1.2, -0.2],
      [0, -0.2],
    ].map(([x, y]) => new Vector2(x, y));
    add(table, new Mesh(new LatheGeometry(plate, 128), metal));
    metal.side = DoubleSide;
  }

  // What moves, and where it goes
  let angle = -full * 0.75;
  let target = 0;
  let speed = 0;
  let out = 0;
  let outTarget = 0;
  const color = new Color();
  let colored = false;
  let frame = 0;
  let before = 0;
  let home = 0;

  function draw(now: number) {
    frame = 0;
    const step = Math.min((now - before) / 1000 || 0, 0.05);
    before = now;
    if (!held) {
      if (speed) {
        target += speed * step;
        speed *= Math.exp(-4 * step);
        if (Math.abs(speed) < 0.05) speed = 0;
      }
      angle += (target - angle) * (1 - Math.exp(-3.2 * step));
    } else angle = target;
    out += (outTarget - out) * (1 - Math.exp(-5 * step));
    frosting.color.lerp(color, 1 - Math.exp(-9 * step));

    const near = Math.abs(target - angle) < 0.0008 && Math.abs(outTarget - out) < 0.0008;
    const same = Math.hypot(...frosting.color.toArray().map((v, i) => v - color.toArray()[i])) < 0.002;
    const still = near && same && !speed && !held;
    if (still) {
      angle = target;
      out = outTarget;
      frosting.color.copy(color);
    }

    table.rotation.y = angle;
    // Up first, then away from the cake
    const away = Math.max(0, (out - 0.25) / 0.75);
    piece.position.set(Math.sin(sliceMiddle) * away * 0.95, out * 0.62, Math.cos(sliceMiddle) * away * 0.95);
    for (const face of cut) face.visible = out > 0.002;
    renderer.render(scene, camera);
    if (!still) wake();
  }
  function wake() {
    if (frame) return;
    frame = requestAnimationFrame(draw);
  }
  function start() {
    if (!frame) before = performance.now();
    wake();
  }

  // Back to where the name can be read, or the slice seen
  const rest = () => (outTarget ? -sliceMiddle + 0.65 : 0);
  function settle(after: number) {
    clearTimeout(home);
    home = window.setTimeout(() => {
      target = rest() + Math.round((target - rest()) / full) * full;
      start();
    }, after);
  }

  function fit() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    const [far, lift, look] = boxed ? [14.2, 11.4, 0.75] : [11, 10, 0.3];
    // A narrow picture needs more distance
    const back = Math.max(1, (boxed ? 0.82 : 1) / camera.aspect);
    camera.position.set(0, lift * back, far * back * 0.72);
    camera.lookAt(0, look, 0);
    camera.updateProjectionMatrix();
    start();
  }
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);

  let held = false;
  let moved = 0;
  let last = { x: 0, time: 0 };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button) return;
    held = true;
    moved = 0;
    speed = 0;
    target = angle;
    last = { x: e.clientX, time: e.timeStamp };
    clearTimeout(home);
    canvas.setPointerCapture(e.pointerId);
    start();
  };
  const move = (e: PointerEvent) => {
    if (!held || !e.isPrimary) return;
    const by = ((e.clientX - last.x) / canvas.clientWidth) * 4;
    moved += Math.abs(e.clientX - last.x);
    target += by;
    speed = by / Math.max((e.timeStamp - last.time) / 1000, 0.008);
    last = { x: e.clientX, time: e.timeStamp };
  };
  const up = (e: PointerEvent) => {
    if (!held || !e.isPrimary) return;
    held = false;
    // Held still before letting go: no spin
    if (e.timeStamp - last.time > 80) speed = 0;
    speed = Math.max(-8, Math.min(8, speed));
    if (e.type === 'pointerup' && moved < 6) onTap();
    settle(2500);
    start();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  // The finger went on to scroll the page
  canvas.addEventListener('pointercancel', up);
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);
  fit();

  return {
    show(name, chosen) {
      // The colors are in site.css, on the class of the element around this one
      const style = getComputedStyle(canvas);
      color.set(style.getPropertyValue('--cake').trim() || '#5b3525');
      // The light makes everything paler than the color people picked
      color.multiplyScalar(0.62);
      if (!colored) frosting.color.copy(color);
      colored = true;
      write(board, name, font, style.getPropertyValue('--on-cake').trim() || '#fff', chosen === 'cocoa');
      writing.needsUpdate = true;
      start();
    },
    turn() {
      speed = 0;
      target += Math.PI / 2;
      settle(3000);
      start();
    },
    slice(open) {
      outTarget = open ? 1 : 0;
      speed = 0;
      settle(0);
      start();
    },
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(home);
      sizes.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      scene.traverse((thing) => {
        if (!(thing instanceof Mesh)) return;
        thing.geometry.dispose();
        const material = thing.material as Material & { map?: Texture | null };
        material.map?.dispose();
        material.dispose();
      });
      surroundings.dispose();
      renderer.dispose();
    },
  };
}

const flat = { depth: 0.07, bevelEnabled: false };
const square = (width: number, tall: number) =>
  new Shape([
    new Vector2(-width / 2, -tall / 2),
    new Vector2(width / 2, -tall / 2),
    new Vector2(width / 2, tall / 2),
    new Vector2(-width / 2, tall / 2),
  ]);

// The name in piped cream: a dark edge below and a light one above make it stand up from the cake
function write(board: HTMLCanvasElement, name: string, font: string, ink: string, dark: boolean) {
  const brush = board.getContext('2d');
  if (!brush) return;
  brush.clearRect(0, 0, 1024, 1024);
  const lines = nameLines(name);
  brush.textAlign = 'center';
  brush.textBaseline = 'middle';
  brush.lineJoin = 'round';
  brush.font = `600 100px ${font}`;
  const widest = Math.max(...lines.map((line) => brush.measureText(line).width), 1);
  const size = Math.min(lines.length > 1 ? 215 : 290, (100 * (lines.length > 1 ? 760 : 850)) / widest);
  brush.font = `600 ${size}px ${font}`;
  lines.forEach((line, i) => {
    const y = 512 + (i - (lines.length - 1) / 2) * size * 1.15;
    brush.fillStyle = brush.strokeStyle = `rgb(20 8 4 / ${dark ? 0.5 : 0.28})`;
    brush.lineWidth = 8;
    brush.strokeText(line, 512 + 5, y + 10);
    brush.fillStyle = brush.strokeStyle = ink;
    brush.lineWidth = 6;
    brush.strokeText(line, 512, y);
    brush.fillText(line, 512, y);
  });
}
