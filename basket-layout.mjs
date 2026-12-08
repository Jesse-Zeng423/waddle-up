import { Group } from "three";

export const basketWidth = 1.38;
export const basketDepth = 1.72;
export const boardingEdge = 1.62;

export function spaceBasket(basket, pilotSeat, seats) {
  const deck = new Group();
  const mounts = new Set([pilotSeat, ...Object.values(seats)]);
  for (const part of [...basket.children]) {
    if (!mounts.has(part)) deck.add(part);
  }
  deck.scale.set(basketWidth, 1, basketDepth);
  basket.add(deck);
  pilotSeat.position.z = .30;
  for (const seat of Object.values(seats)) {
    seat.position.x = Math.sign(seat.position.x) * .76;
    seat.position.z = Math.sign(seat.position.z) * .46;
  }
}
