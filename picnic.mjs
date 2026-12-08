import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bankHeight } from "./environment.mjs";

const paper = new MeshStandardMaterial({ color: 0xffecbb, roughness: .91 });
const cream = new MeshStandardMaterial({ color: 0xfff4d9, roughness: .86 });
const ink = new MeshStandardMaterial({ color: 0x496c50, roughness: .90 });
const red = new MeshStandardMaterial({ color: 0xc96750, roughness: .75 });
const wicker = new MeshStandardMaterial({ color: 0xce9958, roughness: .9 });
const reed = new MeshStandardMaterial({ color: 0xa5703d, roughness: .92 });
const cookieDough = new MeshStandardMaterial({ color: 0xd6944f, roughness: .92 });
const choc = new MeshStandardMaterial({ color: 0x795039, roughness: .90 });
const bead = new SphereGeometry(1, 10, 7);

function part(group, geometry, material, at, size = [1,1,1], shadow = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.scale.set(...size);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function edge(group, material, a, b, width) {
  const [ax, ay, az] = a, [bx, by, bz] = b;
  const beam = part(group, new RoundedBoxGeometry(Math.hypot(bx-ax, by-ay), width, width, 2, width/3), material,
    [(ax+bx)/2, (ay+by)/2, (az+bz)/2], [1,1,1], false);
  beam.rotation.z = Math.atan2(by-ay,bx-ax);
}

export function makeInvitation() {
  const card = new Group();
  card.name = "Pip's picnic invitation";
  part(card, new RoundedBoxGeometry(.43,.31,.027,3,.013), paper, [0,0,0]);
  part(card, new RoundedBoxGeometry(.386,.26,.008,2,.004), cream, [0,0,.016]);
  edge(card, ink, [-.15,-.085,.025], [.15,-.085,.025], .009);
  edge(card, ink, [-.11,-.105,.025], [.11,-.105,.025], .008);
  for (const x of [-.13,.13]) {
    for (let i=0;i<3;i++) {
      const petal=part(card, bead, ink, [x+(i%2?.008:-.008),-.037+i*.031,.024], [.025,.012,.004],false);
      petal.rotation.z=(i%2?-.55:.55);
    }
  }
  part(card, bead, red, [.006,.044,.025], [.032,.027,.010],false);
  for (let i = 0; i < 6; i++) {
    const theta = i*Math.PI/3;
    part(card, bead, red, [.006+Math.cos(theta)*.029,.044+Math.sin(theta)*.025,.025],
      [.013,.013,.008],false);
  }
  part(card, bead, cream, [.006,.044,.035], [.010,.009,.004],false);
  return card;
}

function hamper() {
  const basket = new Group();
  basket.name = "Bear Cub's woven hamper";
  part(basket, new RoundedBoxGeometry(.35,.186,.238,3,.049), wicker, [0,.107,0]);
  part(basket, new RoundedBoxGeometry(.363,.049,.249,3,.017), reed, [0,.205,0]);
  part(basket, new RoundedBoxGeometry(.334,.025,.220,2,.012), wicker, [0,.231,0]);
  const strap = new RoundedBoxGeometry(.011,.141,.010,2,.004);
  const binding = new RoundedBoxGeometry(.303,.010,.009,2,.004);
  for (const side of [-1,1]) {
    for (let i=0;i<11;i++) {
      part(basket, strap, i%2 ? wicker : reed, [(i-5)*.025,.117,side*.115], [1,1,1],false);
    }
    for (let i=0;i<5;i++) {
      part(basket, binding, i%2 ? cream : wicker, [0,.062+i*.025,side*.120], [1,1,1],false);
    }
  }
  const handle = part(basket, new TorusGeometry(.090,.013,8,22,Math.PI), reed, [0,.233,0]);
  handle.scale.x = 1.28;
  part(basket, bead, cream, [0,.19,.133], [.036,.028,.012]);
  return basket;
}

function rolledBlanket() {
  const roll = new Group();
  const yarn = new CylinderGeometry(.078,.078,.43,20);
  const warmCloth = new MeshStandardMaterial({ color:0xc46f54,roughness:.95 });
  const core = part(roll,yarn,warmCloth,[0,.078,0]);
  core.rotation.z = Math.PI/2;
  for (const x of [-.16,.16]) {
    const trim = part(roll,new TorusGeometry(.076,.010,8,22),cream,[x,.078,0]);
    trim.rotation.y = Math.PI/2;
  }
  for (const x of [-.215,.215]) {
    const end=part(roll,new TorusGeometry(.043,.006,8,20),paper,[x,.078,0]);
    end.rotation.y = Math.PI/2;
  }
  roll.name = "Lamb's rolled blanket";
  return roll;
}

export function makeGift(kind) {
  return kind === "sheep" ? rolledBlanket() : hamper();
}

function makeBlanket(x,z,cols,rows,step) {
  const vertices=[],faces=[],colors=[];
  const shades=[0xe9a978,0xf5d5a2,0xc67763].map((hex)=>new Color(hex));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
    const start=vertices.length/3;
    const shade=shades[(j%2)+(i%2)];
    for(const [dx,dz] of [[0,0],[0,1],[1,0],[1,1]]) {
      const X=x+(i+dx)*step,Z=z+(j+dz)*step;
      const seam=.007*Math.sin((i+dx)*.9)+.005*Math.cos((j+dz)*.9);
      vertices.push(X,bankHeight(X,Z)+.027+seam,Z);
      colors.push(shade.r,shade.g,shade.b);
    }
    faces.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const mesh=new BufferGeometry();
  mesh.setAttribute("position",new Float32BufferAttribute(vertices,3));
  mesh.setAttribute("color",new Float32BufferAttribute(colors,3));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  const cloth=new Mesh(mesh,new MeshStandardMaterial({vertexColors:true,roughness:1}));
  cloth.name = "Checkered picnic blanket";
  cloth.receiveShadow=true;
  return cloth;
}

function plate(group, x, z, index) {
  const y=bankHeight(x,z)+.036;
  const profile=[new Vector2(0,0),new Vector2(.086,0),new Vector2(.118,.016),new Vector2(.126,.027),new Vector2(.110,.030),
    new Vector2(.094,.021),new Vector2(0,.013)];
  part(group,new LatheGeometry(profile,24),index%2 ? cream : paper,[x,y,z]);
  part(group,bead,cookieDough,[x,y+.035,z],[.070,.020,.066]);
  for(let i=0;i<5;i++){
    const a=i*2.399+index,r=.013+.008*i;
    part(group,bead,choc,[x+Math.cos(a)*r,y+.051-i*.001,z+Math.sin(a)*r],
      [.008,.006,.007],false);
  }
}

export function makePicnic() {
  const group = new Group();
  group.name = "Spring picnic";
  const x=2.57,z=1.12,cols=10,rows=8,step=.14;
  const cloth=makeBlanket(x,z,cols,rows,step);
  const served=new Group();
  const basket=hamper();
  basket.position.set(3.03,bankHeight(3.03,1.69)+.037,1.69);
  basket.rotation.y=.28;
  served.add(basket);
  const invitation=makeInvitation();
  invitation.position.set(3.24,bankHeight(3.24,1.37)+.068,1.37);
  invitation.rotation.set(-Math.PI/2,0,-.19);
  invitation.scale.setScalar(.58);
  served.add(invitation);
  [[3.33,1.70],[3.65,1.53],[3.75,1.87],[3.64,2.12],[3.24,2.10]].forEach(([x0,z0],i)=>plate(served,x0,z0,i));
  const roll=rolledBlanket();
  roll.scale.x=cols*step/.43;
  group.add(cloth,roll,served);
  group.visible=false;
  return { group, reveal(t) {
    const progress=Math.max(0,Math.min(1,t));
    cloth.geometry.setDrawRange(0, Math.min(rows,Math.floor(progress*rows))*cols*6);
    const x0=x+cols*step/2,z0=z+rows*step*progress;
    roll.position.set(x0,bankHeight(x0,z0)+.018,z0);
    roll.visible=progress<1;
    served.visible=progress>=.90;
  } };
}

export function makeLanterns() {
  const group = new Group();
  const post = new CylinderGeometry(.035, .046, 1, 9);
  const paper = new MeshStandardMaterial({ color: 0xffde84, emissive: 0xe88931, emissiveIntensity: .45, roughness: .84 });
  for (const [x, z] of [[1.61, 2.83], [4.23, 1.18], [4.38, 2.93]]) {
    const y = bankHeight(x, z);
    part(group, post, reed, [x, y + .44, z], [1, .88, 1]);
    part(group, bead, paper, [x, y + .90, z], [.123, .153, .123], false);
    part(group, bead, red, [x, y + 1.026, z], [.093, .028, .093], false);
  }
  return group;
}
