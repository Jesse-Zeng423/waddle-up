import { CylinderGeometry, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { basketWidth, basketDepth } from "./basket-layout.mjs";

const up = new Vector3(0, 1, 0);

export class Suspension {
  constructor(scene, balloon, basket) {
    this.balloon = balloon;
    this.basket = basket;
    const rope = new CylinderGeometry(.016, .016, 1, 7);
    const ropeMaterial = new MeshStandardMaterial({ color: 0x927250, roughness: .70 });
    const bar = new CylinderGeometry(.027, .027, 1, 8);
    const barMaterial = new MeshStandardMaterial({ color: 0x8b6546, roughness: .58 });
    const segment = (geometry, material) => {
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      scene.add(mesh);
      return mesh;
    };
    this.sides = [-1, 1].map((side) => ({
      rail: segment(bar, barMaterial),
      corners: [-1, 1].map((depth) => ({
        collar: new Vector3(side * .137, 1.71, depth * .135),
        rim: new Vector3(side * .843 * basketWidth, .004, depth * .44 * basketDepth),
        junction: new Vector3(side * 1.36, depth < 0 ? 1.23 : 1.03, depth * .96),
        point: new Vector3(),
        upper: segment(rope, ropeMaterial),
        lower: segment(rope, ropeMaterial),
      })),
    }));
    this.rearBrace = segment(bar, barMaterial);
    this.top = new Vector3();
    this.bottom = new Vector3();
    this.direction = new Vector3();
  }

  stretch(mesh, a, b) {
    this.direction.subVectors(b, a);
    mesh.position.copy(a).lerp(b, .5);
    mesh.scale.y = this.direction.length();
    mesh.quaternion.setFromUnitVectors(up, this.direction.normalize());
  }

  update() {
    for (const { rail, corners } of this.sides) {
      // Side spreaders keep the lower lines clear and leave the front opening free.
      for (const { collar, rim, junction, point, upper, lower } of corners) {
        this.balloon.localToWorld(this.top.copy(collar));
        this.basket.localToWorld(point.copy(junction));
        this.basket.localToWorld(this.bottom.copy(rim));
        this.stretch(upper, this.top, point);
        this.stretch(lower, point, this.bottom);
      }
      this.stretch(rail, corners[0].point, corners[1].point);
    }
    const [left, right] = this.sides;
    this.stretch(this.rearBrace, left.corners[0].point, right.corners[0].point);
  }
}
