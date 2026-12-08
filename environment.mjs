import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, Vector3,
} from "three";

export const creekCenter = (z) => -.42 * Math.sin(z * 1.03) - .19 * z;
export const creekWidth = (z) => .87 + .11 * Math.cos(z * .71);

export function bankHeight(x, z) {
  const center = creekCenter(z);
  const direction = x < center ? -1 : 1;
  const edge = center + direction * creekWidth(z);
  const outer = direction * (4.58 - .13 * Math.cos(z * .8));
  const t = Math.max(0, Math.min(1, (x - edge) / (outer - edge)));
  return .036 + .24 * t + .10 * t * Math.sin(-z * 1.27 + x * .63) ** 2;
}

const landscapes = [
  {
    trees: [[-4.0, -2.55, 1.23], [-2.79, -2.98, .92], [3.15, -2.61, 1.08], [4.33, -1.90, .81]],
    flowers: [[-4.27, -.52, 9], [-4.32, 1.84, 8], [-2.26, 3.05, 6], [1.61, -.19, 9], [3.86, 2.57, 11]],
    leaves: [0x87a668, 0xa3b878, 0xb7c987],
    petals: [0xffe3a5, 0xfff1c4, 0xeab0a7],
    blossom: true,
  },
  {
    trees: [[-3.96, -2.28, 1.15], [-2.89, -2.89, .85], [3.56, -2.38, 1.31], [4.29, -1.18, .82]],
    flowers: [[-4.04, -.72, 6], [-4.31, 1.65, 8], [-2.31, 3.02, 6], [2.15, 2.73, 8], [4.24, 2.75, 7]],
    leaves: [0x6b9b77, 0x87ad7b, 0xa0bf82],
    petals: [0xded6ee, 0xfbdf9a, 0xc2d9d9],
    willows: true,
  },
  {
    trees: [[-3.30, -2.64, 1.13], [3.72, -2.61, .95], [4.44, -1.72, .78]],
    flowers: [[-3.79, -.39, 6], [-4.29, 1.85, 6], [-2.18, 2.95, 6], [1.72, -.82, 8], [3.68, 2.60, 8]],
    leaves: [0x739570, 0x91a46a, 0xb5b47d],
    petals: [0xffc887, 0xffeea4, 0xf2ccac],
    ledges: [[-4.13, -1.67, .59], [-3.55, -1.95, .40], [1.52, -1.63, .48],
      [2.08, -2.28, .72], [2.71, -2.16, .56], [3.38, -.96, .40], [2.33, 2.88, .28]],
  },
  {
    trees: [[-4.10, -2.79, 1.15], [-3.38, -2.77, .90], [4.16, -2.24, 1.28], [3.05, -2.98, .89]],
    flowers: [[-3.85, -.59, 8], [-4.30, 1.87, 8], [-2.11, 2.97, 6], [1.82, 2.77, 9], [4.32, 2.69, 10]],
    leaves: [0x698f70, 0x8ca772, 0xa5bd81],
    petals: [0xf7dfa0, 0xf4c1b1, 0xe7d3ee],
    wind: true,
  },
  {
    trees: [[-3.69, -2.73, 1.06], [3.49, -2.67, 1.03], [4.37, -2.12, .83]],
    flowers: [[-4.27, -1.07, 7], [-4.31, 1.12, 8], [1.67, 2.85, 8], [3.79, 2.35, 12]],
    leaves: [0x61987f, 0x8cad73, 0xb1cc83], petals: [0xb8e1e1, 0xece0bd, 0xd3e8b0], willows: true,
  },
  {
    trees: [[-4.09, -2.63, 1.21], [-2.77, -2.95, .92], [2.88, -2.78, 1.07], [4.29, -2.32, .88]],
    flowers: [[-4.33, -.57, 9], [-4.31, 2.12, 6], [-2.33, 3.11, 13], [2.05, 2.71, 12]],
    leaves: [0x678959, 0x8cb169, 0xacbf77], petals: [0xcce5ad, 0xd3bacf, 0xffedaa],
  },
  {
    trees: [[-4.10, -2.61, .95], [3.69, -2.45, .88]],
    flowers: [[-4.30, -.58, 7], [-3.79, 1.05, 5], [1.72, 2.46, 7], [4.13, 2.59, 8]],
    leaves: [0x9a9260, 0xba9f64, 0xcab16f], petals: [0xf3c872, 0xe0a378, 0xf3dbab],
    ledges: [[-4.13, -1.64, .65], [-3.41, -2.17, .52], [1.92, -2.39, .73], [3.33, -1.67, .63], [4.29, -.74, .45]],
  },
  {
    trees: [[-4.28, -2.42, 1.24], [-3.32, -2.97, .99], [3.06, -2.99, 1.22], [4.32, -1.99, .88]],
    flowers: [[-4.30, -.80, 8], [-4.10, 1.51, 6], [1.78, 2.23, 10], [3.96, 2.83, 8]],
    leaves: [0x527e71, 0x7ba38a, 0xa2b297], petals: [0xf8df9e, 0xceeddd, 0xdad6ed], wind: true,
  },
  {
    trees: [[-4.04, -2.64, 1.11], [-2.76, -2.94, .91], [3.22, -2.78, 1.13], [4.27, -1.91, .79]],
    flowers: [[-4.30, -.56, 11], [-4.27, 1.66, 12], [-2.24, 3.02, 10], [2.13, 2.65, 12], [4.20, 2.74, 10]],
    leaves: [0x8a9d65, 0xb3b675, 0xccc382], petals: [0xffd992, 0xffeeae, 0xddacbe], blossom: true,
  },
];

const ellipsoid = new SphereGeometry(1, 10, 7);
const pebble = new IcosahedronGeometry(1, 1);
const bark = new MeshStandardMaterial({ color: 0x987352, roughness: .93 });
const grass = new MeshStandardMaterial({ vertexColors: false, color: 0xffffff, roughness: .97 });
const flower = new MeshStandardMaterial({ color: 0xffffff, roughness: .80 });
const stone = new MeshStandardMaterial({ color: 0xffffff, roughness: .94, flatShading: true });
const moss = new MeshStandardMaterial({ color: 0x8ca374, roughness: .96 });
const leaf = new MeshStandardMaterial({ color: 0xffffff, roughness: .92 });
const branchGeometry = new CylinderGeometry(.65, 1, 1, 8);

function noise(i) {
  const sample = Math.sin(i * 71.76 + 18.25) * 13752.41;
  return sample - Math.floor(sample);
}

function stamps(geometry, material, entries, shadow = false) {
  const mesh = new InstancedMesh(geometry, material, entries.length);
  const stamp = new Object3D();
  const ink = new Color();
  entries.forEach(({ at, size, turn = [0, 0, 0], color }, i) => {
    stamp.position.set(...at);
    stamp.scale.set(...size);
    stamp.rotation.set(...turn);
    stamp.updateMatrix();
    mesh.setMatrixAt(i, stamp.matrix);
    if (color !== undefined) mesh.setColorAt(i, ink.setHex(color));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function bough(a, b, radius) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const direction = end.clone().sub(start);
  const branch = new Mesh(branchGeometry, bark);
  branch.position.copy(start).lerp(end, .5);
  branch.scale.set(radius, direction.length(), radius);
  branch.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
  branch.castShadow = true;
  branch.receiveShadow = true;
  return branch;
}

function grove(props, terrain, index) {
  const crown = [], blossom = [];
  terrain.trees.forEach(([x, z, s], i) => {
    const y = bankHeight(x, z);
    const drift = terrain.wind ? .34 : terrain.willows ? -.13 : .06;
    const hub = [x + drift * s, y + .76 * s, z];
    props.add(bough([x, y, z], hub, .072 * s));
    for (let k = 0; k < 4; k++) {
      const angle = k * 1.57 + .31 + i;
      const a = Math.cos(angle) * .38 * s, b = Math.sin(angle) * .29 * s;
      const tip = [hub[0] + a, y + (1.13 + .12 * noise(k + i)) * s, z + b];
      props.add(bough(hub, tip, .032 * s));
    }
    for (let j = 0; j < 13; j++) {
      const angle = j * 2.399 + i;
      const rad = .20 + .27 * noise(i * 3 + j + index * 5);
      const X = hub[0] + Math.cos(angle) * rad * s;
      const Z = z + Math.sin(angle) * rad * s;
      const Y = y + (1.20 + noise(j + i * 7) * .38 - rad * .30) * s;
      const width = (.23 + .14 * noise(j + i * 13)) * s;
      const drop = terrain.willows ? .43 : .28;
      crown.push({ at: [X,Y,Z], size: [width, drop * s, width * .90],
        color: terrain.leaves[j % 3], turn: [0, angle, terrain.wind ? -.20 : 0] });
      if (terrain.blossom && j % 2 === 0) {
        for (let k = 0; k < 3; k++) blossom.push({ at: [X + (.075 - k * .065) * s, Y + .08 * s, Z + width * (.66 + k * .08)],
          size: [.045*s,.04*s,.036*s], color: k === 1 ? 0xffd9c4 : 0xffeed9 });
      }
      if (terrain.willows && j % 3 === 0) {
        const end = [X + .035 * s, Y - .56 * s, Z + .02];
        props.add(bough([X, Y, Z], end, .010 * s));
        for (let k = 1; k <= 4; k++) crown.push({ at: [X + .024 * (k % 2 ? 1 : -1), Y - k * .13 * s, Z],
          size: [.063*s,.105*s,.037*s], color: terrain.leaves[k % 3], turn: [0,0,k % 2 ? -.42 : .42] });
      }
    }
  });
  props.add(stamps(ellipsoid, leaf, crown, true));
  if (blossom.length) props.add(stamps(ellipsoid, flower, blossom));
}

function planting(props, terrain, index) {
  const greens = [], petals = [], centers = [];
  const swatches = [0x71967d, 0x7ea172, 0x9ab479, 0x5f8969];
  for (let i = 0; i < 62; i++) {
    const side = i < 26 ? -1 : 1;
    const z = -2.92 + noise(i + index * 19) * (side < 0 ? 2.74 : 5.80);
    const x = creekCenter(z) + side * (creekWidth(z) + .09 + 2.1 * noise(i * 3 + index));
    const y = bankHeight(x, z);
    for (let j = 0; j < 4; j++) {
      const h = .058 + .102 * noise(i * 11 + j);
      greens.push({ at: [x + (j - 1.5) * .027, y + h * .53, z], size: [.021, h,.009],
        turn: [.09, i, (j - 1.5) * .34], color: swatches[(i+j) % swatches.length] });
    }
  }
  terrain.flowers.forEach(([x, z, count], group) => {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399 + group;
      const r = .23 * Math.sqrt((i + .5) / count);
      const X = x + r * Math.cos(angle), Z = z + r * Math.sin(angle);
      const y = bankHeight(X, Z);
      const h = .10 + .11 * noise(i + group * 7);
      const size = .023 + .009 * noise(i + group);
      greens.push({ at: [X, y + h * .49, Z], size: [.011,h*.59,.011], color: 0x638c5c });
      greens.push({ at: [X+.023, y+h*.38, Z], size: [.027,.043,.012],
        color: 0x7c9f63, turn: [0,angle,-.63] });
      centers.push({ at: [X,y+h+.017,Z], size: [.018,.012,.018], color: 0xe5b35c });
      for (let j = 0; j < 5; j++) {
        const a = angle + j * Math.PI * 2 / 5;
        petals.push({ at: [X + Math.cos(a)*size, y+h+.013, Z + Math.sin(a)*size],
          size: [size*.85,.012,size*.49], turn: [0,-a,0], color: terrain.petals[(group + index) % 3] });
      }
    }
  });
  props.add(stamps(ellipsoid, grass, greens), stamps(ellipsoid, flower, petals), stamps(ellipsoid, flower, centers));
}

function streamside(props, terrain, index) {
  const stones = [], caps = [], glints = [];
  const slate = [0xacaaa0, 0x9a9f99, 0xb5a893, 0x939f9a];
  for (let i = 0; i < 33; i++) {
    const z = -3.04 + 6.10 * noise(i + index * 97);
    const x = creekCenter(z) + (i % 2 ? -1 : 1) * (creekWidth(z) + .07 + .30 * noise(i + index));
    const s = .035 + .115 * noise(i * 4 + index);
    const y = bankHeight(x,z);
    stones.push({ at:[x,y-.008,z], size:[s*1.18,s*.58,s*.90], turn:[0,i*1.29,0], color:slate[i%4] });
    if (i % 4 === 0) caps.push({ at:[x,y+s*.43,z], size:[s*.78,s*.20,s*.63] });
  }
  for (const [x,z,s] of terrain.ledges ?? []) {
    const y = bankHeight(x,z);
    stones.push({ at:[x,y+.015,z], size:[s,s*.36,s*.72], turn:[0,z*1.25,.13], color:0xa99f92 });
    caps.push({ at:[x+.04,y+s*.31,z], size:[s*.74,s*.09,s*.60], turn:[0,z*1.25,0] });
  }
  if (index === 0) {
    for (let i=0; i<6; i++) {
      const z=-1.11+.13*Math.sin(i*.92), x=creekCenter(z)-1.20+i*.47;
      const submerged = i === 2 || i === 3;
      stones.push({ at:[x,submerged ? -.018 : .017,z], size:[.23,.036 + noise(i)*.036,.165],
        turn:[0,i*.53,.03], color:0xaaa9a1 });
    }
  }
  for (let i=0;i<39;i++) {
    const z=-2.92+5.84*noise(i+13*index);
    const x=creekCenter(z)+(noise(i*7)-.5)*creekWidth(z)*1.54;
    glints.push({ at:[x,.039,z], size:[.034+noise(i+3)*.11,.004,.008+noise(i*3)*.009],
      color:i%3===0?0xd4e6d5:0x95c3b9, turn:[0,(noise(i*3+2)-.5)*.38,0] });
  }
  const current = stamps(ellipsoid, new MeshStandardMaterial({ color: 0xffffff, transparent: true,
    opacity: .65, roughness: .65, depthWrite: false }), glints);
  props.add(stamps(pebble, stone, stones, true), stamps(ellipsoid, moss, caps), current);
  return current;
}

function crossedPath() {
  const geometry = new BufferGeometry();
  const positions = [], indices = [], colors = [];
  const edge = new Color(0xa1b282);
  const mud = new Color(0xb7a096);
  for (const side of [-1, 1]) {
    const offset = positions.length / 3;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const z = -1.11 + side * t * .65 + Math.sin(t * 3.6) * .12;
      const x = creekCenter(z) + side * (creekWidth(z) - .06 + t * 2.25);
      for (const across of [-1, 0, 1]) {
        const Z = z + .19 * across * (1 - t * .38);
        positions.push(x, bankHeight(x, Z) + (across === 0 ? .011 : .002), Z);
        const color = across ? edge : mud;
        colors.push(color.r, color.g, color.b);
      }
      if (i) for (let j = 0; j < 2; j++) {
        const a = offset + (i - 1) * 3 + j;
        if (side > 0) indices.push(a,a+1,a+3,a+1,a+4,a+3);
        else indices.push(a,a+3,a+1,a+1,a+3,a+4);
      }
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const path = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
  path.receiveShadow = true;
  path.name = "The flooded footpath";
  return path;
}

function mountainLayers(props, index) {
  const hills = [];
  for (let i = 0; i < 11; i++) {
    const far = i > 4;
    const x = -10 + (i % 6) * 3.8 + noise(i + index) * 1.8;
    const z = (far ? -9.7 : -5.8) - noise(i * 3 + index) * 2.9;
    const tones = far ? [0xa1bdb4,0xa9c4b6,0xadcac0] : [0x95af94,0x9fb599,0xa8bd9b];
    hills.push({ at:[x,-.69,z], size:[2.9+noise(i+3)*2.3,1.8+noise(i+7)*1.7,2.5+noise(i+8)*1.7],
      color:tones[i%3], turn:[0,.3*noise(i),0] });
  }
  props.add(stamps(new SphereGeometry(1, 20, 12), leaf, hills));
}

function channelAt(z) {
  const limit = 3.15;
  const margin = Math.max(0, Math.abs(z) - limit);
  const t = margin / 6;
  const boundary = Math.sign(z) * limit;
  const center = margin
    ? creekCenter(boundary) - Math.sign(z) * margin * (.28 - .14 * t) + Math.sin(t * Math.PI) * t * .36
    : creekCenter(z);
  return { center, width: creekWidth(margin ? boundary : z) + t * .44, outside: 4.58 - .13 * Math.cos(z * .8), t };
}

function surfaceGeometry(points, colors, indices) {
  const result = new BufferGeometry();
  result.setAttribute("position", new Float32BufferAttribute(points, 3));
  result.setAttribute("color", new Float32BufferAttribute(colors, 3));
  result.setIndex(indices);
  result.computeVertexNormals();
  return result;
}

function windingCreek(index) {
  const valley = new Group();
  valley.name = "Creek and connected banks";
  const rows = [];
  for (const [start, end, steps] of [[-9.15,-3.15,24],[-3.15,3.15,64],[3.15,9.15,24]]) {
    for (let i = 0; i < steps; i++) rows.push(start + (end - start) * i / steps);
  }
  rows.push(9.15);
  const channels = rows.map(channelAt);
  const waterPoints = [], waterColors = [], waterIndices = [];
  const deep = new Color(index === 2 ? 0x74a9ad : 0x68a9a9);
  const shallows = new Color(0xa2cacc);
  const color = new Color();
  rows.forEach((z, i) => {
    const { center, width } = channels[i];
    for (let j = 0; j <= 12; j++) {
      const across = j / 6 - 1;
      waterPoints.push(center + across * (width + .034), .027, z);
      color.copy(deep).lerp(shallows, Math.abs(across) ** 2.25 * .85);
      waterColors.push(color.r, color.g, color.b);
      if (i && j) {
        const a = (i - 1) * 13 + j - 1;
        waterIndices.push(a, a + 13, a + 1, a + 13, a + 14, a + 1);
      }
    }
  });
  const water = new Mesh(surfaceGeometry(waterPoints, waterColors, waterIndices),
    new MeshStandardMaterial({ vertexColors: true, roughness: .35 }));
  water.receiveShadow = true;
  valley.add(water);

  const colors = [
    [0xa8bc86,0x8eaa77,0xd2c29b],
    [0x99b78a,0x84a680,0xc7c09c],
    [0xb0b58a,0x9ca378,0xcbbba2],
    [0xa0b984,0x8ba675,0xcac29f],
    [0xa1c39c,0x7aa98d,0xc9c49b], [0xb0c792,0x80a369,0xd3cd9c],
    [0xc4af7d,0xa79668,0xe2bf92], [0x9ebd96,0x739c7d,0xc9c49f], [0xc5c08b,0xa3ae75,0xe6c79a],
  ][index].map(hex => new Color(hex));
  for (const side of [-1,1]) {
    const verts = [], shades = [], faces = [];
    const cols = 30, inner = 22;
    rows.forEach((z, i) => {
      const { center, width, outside, t } = channels[i];
      const edge = center + side * width, last = side * outside;
      for (let j = 0; j <= cols; j++) {
        const r = Math.min(1, j / inner);
        const skirt = Math.max(0, (j - inner) / (cols - inner));
        const x = edge + (last - edge) * r + side * (1.74 + t * .90) * skirt;
        const atEdge = bankHeight(Math.min(Math.max(x, -outside), outside), z);
        const distant = .038 + r * (.15 + .07 * Math.sin(x * 1.05 - z * .67) ** 2);
        const top = atEdge + (distant - atEdge) * Math.min(1, t * 3.7);
        const y = top - (top + .225) * skirt ** 1.24;
        verts.push(x, y, z);
        const drift = .48 + .24 * Math.sin(x * 1.06 + z * .62) + .15 * Math.cos(z * 2.30 - x * .48);
        color.copy(colors[0]).lerp(colors[1], drift).lerp(colors[2], Math.max(0, 1 - r * 10) ** 1.35);
        shades.push(color.r, color.g, color.b);
        if (i && j) {
          const a = (i - 1) * (cols + 1) + j - 1, b = a + cols + 1;
          if (side > 0) faces.push(a, b, a + 1, b, b + 1, a + 1);
          else faces.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    });
    const shore = new Mesh(surfaceGeometry(verts, shades, faces),
      new MeshStandardMaterial({ vertexColors: true, roughness: .97 }));
    shore.receiveShadow = true;
    valley.add(shore);
  }
  return valley;
}

export function addMeadow(scene, index) {
  const terrain = landscapes[index];
  const props = new Group();
  props.name = "Spring scenery";
  mountainLayers(props, index);
  props.add(windingCreek(index));
  if (index === 0) props.add(crossedPath());
  grove(props, terrain, index);
  planting(props, terrain, index);
  const current = streamside(props, terrain, index);
  scene.add(props);
  return current;
}
