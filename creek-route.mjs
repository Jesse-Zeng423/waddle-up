import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { addMeadow, bankHeight } from "./environment.mjs";
import { makeGift, makeLanterns, makePicnic } from "./picnic.mjs";

const settings = [
  { x: 0, z: 0, wide: 1.23, deep: 1.17, rise: .96, bend: 0 },
  { x: 13.5, z: .34, wide: 1.30, deep: 1.24, rise: 1.08, bend: .24 },
  { x: 27, z: -.23, wide: 1.22, deep: 1.20, rise: 1.34, bend: -.19 },
  { x: 40.5, z: .32, wide: 1.21, deep: 1.24, rise: 1.19, bend: .16 },
  { x: 54, z: -.48, wide: 1.22, deep: 1.28, rise: .89, bend: -.21 },
  { x: 67.5, z: .46, wide: 1.27, deep: 1.29, rise: 1.08, bend: .18 },
  { x: 81, z: -.18, wide: 1.18, deep: 1.23, rise: 1.44, bend: -.24 },
  { x: 94.5, z: .42, wide: 1.27, deep: 1.24, rise: 1.23, bend: .18 },
  { x: 108, z: -.46, wide: 1.29, deep: 1.30, rise: .93, bend: -.14 },
];
const farBank = (z) => 4.58 - .13 * Math.cos(z * .8);
const waiting = [
  [-4.20, 1.20], [-2.17, 1.20], [-3.53, 2.13],
  [-1.99, 2.60], [-4.30, 2.79], [-2.88, 3.01],
];

function surface(positions, indices, material, colors) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  if (colors) geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function clearing() {
  const positions = [];
  const colors = [];
  const indices = [];
  const grass = new Color(0x91a775);
  const path = new Color(0xb5b17c);
  const color = new Color();
  const rings = 8;
  const segments = 36;
  for (let ring = 0; ring <= rings; ring++) {
    const radius = Math.max(.001, ring / rings);
    for (let i = 0; i < segments; i++) {
      const angle = i * 2 * Math.PI / segments;
      const x = -3.03 + Math.cos(angle) * 1.43 * radius;
      const z = 1.86 + Math.sin(angle) * 1.22 * radius;
      positions.push(x, bankHeight(x, z) + .006 - .015 * radius ** 8, z);
      color.copy(path).lerp(grass, radius ** 3);
      colors.push(color.r, color.g, color.b);
      if (!ring) continue;
      const a = (ring - 1) * segments + i;
      const b = (ring - 1) * segments + (i + 1) % segments;
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }
  }
  return surface(positions, indices, new MeshStandardMaterial({
    roughness: .95, vertexColors: true,
  }), colors);
}

class CreekSite {
  constructor(model, index) {
    this.index = index;
    this.layout = settings[index];
    this.group = new Group();
    const land = model.clone();
    land.updateMatrixWorld(true);
    land.traverse((part) => {
      if (!part.isMesh) return;
      if (/^(Conifers|Reed_tufts|Flowers|Landing_flags|Grassy_creek_bank|Continuous_meandering_water_surface|Creek_·_soft_ripple)/.test(part.name)) {
        part.visible = false;
      }
      part.castShadow = true;
      part.receiveShadow = true;
    });
    const { x, z, wide, deep, rise, bend } = this.layout;
    this.group.matrixAutoUpdate = false;
    this.group.matrix.set(wide, 0, bend, x, 0, rise, 0, 0, 0, 0, deep, z, 0, 0, 0, 1);
    this.group.add(land, clearing());
    this.waterGlints = addMeadow(this.group, index);
    const donor = index === 1 ? "sheep" : index === 2 ? "bear" : null;
    if (donor) {
      const [x, z] = waiting[index === 1 ? 3 : 4];
      const gift = makeGift(donor);
      const nearX = x + (index === 1 ? -.31 : .31);
      const nearZ = z - .17;
      gift.position.set(nearX, bankHeight(nearX, nearZ), nearZ);
      gift.rotation.y = index === 1 ? -.28 : .25;
      this.group.add(gift);
      this.gift = { id: donor, mesh: gift };
    }
    this.waiting = waiting.map(([x, z]) => this.localStand(x, z));
    this.arrivals = waiting.slice(0, 5).map(([x, z]) => this.localStand(x + 6.35, z));
    this.start = this.localStand(-2.72, 0);
    this.finish = this.localStand(2.72, 0);
  }

  localStand(x, z) {
    return this.group.localToWorld(new Vector3(x, bankHeight(x, z), z));
  }

  stand(x, z) {
    const layout = this.layout;
    const localZ = (z - layout.z) / layout.deep;
    const localX = (x - layout.x - layout.bend * localZ) / layout.wide;
    return new Vector3(x, bankHeight(localX, localZ) * layout.rise, z);
  }

  edge(side, z) {
    const localZ = (z - this.layout.z) / this.layout.deep;
    return this.localStand(side * farBank(localZ), localZ);
  }
}

function bridge(from, to) {
  const positions = [];
  const indices = [];
  const depth = 26;
  for (let i = 0; i <= depth; i++) {
    const z = -3.22 + 6.76 * i / depth;
    positions.push(...from.edge(1, z).toArray(), ...to.edge(-1, z).toArray());
    if (i) {
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return surface(positions, indices, new MeshStandardMaterial({ color: 0x95a777, roughness: .96 }));
}

export class CreekRoute {
  constructor(scene, creek) {
    this.sites = settings.map((_, index) => new CreekSite(creek, index));
    const picnic = makePicnic();
    this.picnic = picnic.group;
    this.revealPicnic = picnic.reveal;
    this.sites.at(-1).group.add(this.picnic, makeLanterns());
    scene.add(...this.sites.map((site) => site.group));
    this.bridges = this.sites.slice(1).map((site, i) => bridge(this.sites[i], site));
    scene.add(...this.bridges);
  }

  showAround(from, to = from) {
    const first = Math.max(0, from.index - 1), last = Math.min(this.sites.length - 1, to.index + 1);
    this.sites.forEach((site, i) => { site.group.visible = i >= first && i <= last; });
    this.bridges.forEach((part, i) => { part.visible = i >= first && i < last; });
  }

  standBetween(from, to, x, z) {
    const a = from.edge(1, z);
    const b = to.edge(-1, z);
    if (x <= a.x) return from.stand(x, z);
    if (x >= b.x) return to.stand(x, z);
    a.lerp(b, (x - a.x) / (b.x - a.x));
    return a;
  }
}
