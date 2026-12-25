// The detailed 3D block scenes. Run: node tools/scenes.mjs   (writes app/src/main/assets/scenes.js)
import fs from 'fs';
class Scene {
  constructor(name, w, d) { this.n = name; this.w = w; this.d = d; this.v = new Map(); this.dec = []; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.d; }
  set(x, y, z, c) { const k = x + ',' + y + ',' + z; if (!this.in(x, y) || z < 0) return; c ? this.v.set(k, { x, y, z, c }) : this.v.delete(k); }
  get(x, y, z) { return this.v.get(x + ',' + y + ',' + z)?.c; }
  box(x0, x1, y0, y1, z0, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); }
  top(x, y) { let t = -1; for (const v of this.v.values()) if (v.x === x && v.y === y && v.z > t) t = v.z; return t; }
  land(h, top, under) { for (let x = 0; x < this.w; x++) for (let y = 0; y < this.d; y++) { const t = h(x, y); this.box(x, x, y, y, 0, t - 1, under); this.set(x, y, t - 1, typeof top === 'function' ? top(x, y, t) : top); } }
  tree(x, y, c, big, tall = 2) { const z = this.top(x, y) + 1; this.box(x, x, y, y, z, z + tall - 1, 't'); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = Math.abs(a) + Math.abs(b); if (n < 2 || big) this.set(x + a, y + b, z + tall, c); if (n < 2) this.set(x + a, y + b, z + tall + 1, c); } this.set(x, y, z + tall + 2, c); }
  pine(x, y, snow) { const z = this.top(x, y) + 1; this.set(x, y, z, 't'); for (const [dz, r] of [[1, 1], [2, 1], [3, 0], [4, 0]]) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= (dz === 1 ? 2 : 1)) this.set(x + a, y + b, z + dz, dz === 4 && snow ? 'x' : 'l'); }
  palm(x, y, n) { const z = this.top(x, y) + 1, t = z + n; this.box(x, x, y, y, z, t - 1, 't'); this.set(x, y, t, 'l'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [d, e] of [[1, 0], [2, 0], [3, -1]]) this.set(x + a * d, y + b * d, t + e, 'l'); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) this.set(x + a, y + b, t, 'l'); }
  // decorations. d = side of the block: 0 is +y, 1 is +x, 2 is -y, 3 is -x
  flowers(list) { list.forEach(([x, y, c]) => { const z = this.top(x, y); if ('gyx'.includes(this.get(x, y, z))) this.dec.push(['flower', x, y, z, c]); }); }
  ladder(x, y, z0, z1, d) { for (let z = z0; z <= z1; z++) this.dec.push(['ladder', x, y, z, d]); }
  disc(kind, x, y, z, r, d) { this.dec.push([kind, x, y, z, r, d]); }
  put(kind, x, y, arg) { this.dec.push([kind, x, y, this.top(x, y), arg]); }
  data() {
    const all = [...this.v.values()].sort((a, b) => a.z - b.z), tall = all.at(-1).z + 1, l = [];
    const seen = all.filter(v => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]].some(([a, b, c]) => !this.get(v.x + a, v.y + b, v.z + c)));
    const k = [...new Set(seen.map(v => v.c))], num = c => (Math.max(0, k.indexOf(c)) + 1).toString(36);   // only kinds that are placed by hand get a number
    for (let z = 0; z < tall; z++) l.push(Array.from({ length: this.d }, (_, y) => Array.from({ length: this.w }, (_, x) => { const c = this.get(x, y, z); return c ? num(c) : '.'; }).join('')));
    console.log(this.n.padEnd(18), 'blocks to place', seen.length, 'layers', tall, 'kinds', k.length); return { n: this.n, k: k.join(''), l, dec: this.dec };
  }
}
const S = [];
{ // ---------------------------------------------------------------- waterfall
  const h = (x, y) => y <= 2 ? (x <= 8 ? 8 : x <= 10 ? 6 : 4) : x <= 1 ? (y <= 7 ? 7 : y <= 10 ? 5 : 3) : x <= 3 ? (y <= 5 ? 5 : y <= 8 ? 4 : 2) : x >= 10 ? (y <= 5 ? 4 : y <= 8 ? 3 : 2) : 2;
  const s = new Scene('Waterfall', 14, 14); s.land(h, 'g', 'd');
  for (const x of [5, 6]) { for (let y = 0; y <= 2; y++) s.set(x, y, 7, 'w'); s.box(x, x, 3, 3, 1, 7, 'w'); }
  for (let x = 4; x <= 8; x++) for (let y = 4; y <= 7; y++) if (!((x === 4 || x === 8) && y === 7)) s.set(x, y, 1, 'w');
  s.box(6, 7, 8, 13, 1, 1, 'w'); s.box(6, 7, 13, 13, 0, 0, 'w'); s.box(4, 7, 4, 4, 1, 1, 'f'); s.set(5, 5, 1, 'f');
  for (const [x, y, t] of [[4, 3, 5], [7, 3, 3], [8, 3, 2], [4, 7, 2], [9, 5, 3], [3, 9, 2]]) for (let z = h(x, y); z < t; z++) s.set(x, y, z, 's');
  for (const x of [2, 4]) s.box(x, x, 1, 1, 8, 9, 's'); s.box(2, 4, 1, 1, 10, 10, 's'); s.put('gem', 3, 2);
  s.box(5, 8, 10, 11, 2, 2, 'p'); s.set(5, 11, 3, 't'); s.set(8, 11, 3, 't'); s.set(8, 10, 3, 't');
  s.box(11, 13, 5, 7, 3, 3, 'd'); s.box(11, 13, 5, 7, 3, 5, 'p'); s.box(12, 12, 7, 7, 3, 4, 't'); s.set(11, 7, 4, 'b'); s.set(13, 6, 4, 'b'); s.box(10, 13, 5, 8, 6, 6, 'r'); s.box(11, 12, 5, 8, 7, 7, 'r'); s.box(13, 13, 5, 5, 7, 8, 's');
  s.tree(8, 1, 'l', true); s.tree(12, 1, 'n', true); s.tree(0, 5, 'l', false); s.tree(1, 9, 'n', false); s.tree(2, 12, 'l', true); s.tree(12, 11, 'l', false);
  s.ladder(1, 6, 5, 6, 1); s.ladder(3, 8, 2, 3, 0);
  s.flowers([[0, 2, 'P'], [1, 3, 'Y'], [2, 7, 'R'], [3, 4, 'W'], [0, 12, 'Y'], [4, 12, 'R'], [4, 9, 'P'], [5, 13, 'Y'], [9, 12, 'W'], [11, 13, 'R'], [13, 13, 'Y'], [9, 8, 'R'], [11, 9, 'Y'], [13, 9, 'P'], [10, 2, 'R'], [7, 1, 'Y'], [10, 4, 'W'], [9, 6, 'P'], [3, 13, 'P'], [8, 12, 'R'], [4, 2, 'W']]); S.push(s);
}
{ // ---------------------------------------------------------------- camper van
  const s = new Scene('Camper van', 15, 13), X0 = 3, X1 = 12, Y0 = 4, Y1 = 7;
  for (let x = 0; x < 15; x++) for (let y = 0; y < 13; y++) { const sh = 10 + (x > 9 ? -1 : 0) + (x % 5 === 2 ? 1 : 0), green = y <= 2 || x <= 1 && y < 7; s.set(x, y, 0, y > sh ? 'w' : y === sh ? 'f' : green ? 'd' : 'y'); if (green) s.set(x, y, 1, 'g'); }
  for (let x = 0; x < 15; x++) if (x < 5 || x > 11) { s.set(x, 0, 1, 'd'); s.set(x, 0, 2, 'g'); }
  s.box(X0, X1, Y0, Y1, 2, 3, 'q'); s.box(X0, X1, Y0, Y1, 4, 4, 'c'); s.box(X0, X1 - 1, Y0, Y1, 5, 6, 'c'); s.box(X0, X1 - 1, Y0, Y1, 7, 7, 'q');
  for (const y of [Y0, Y1]) for (const x of [4, 5, 7, 8, 10]) s.box(x, x, y, y, 5, 6, 'b'); s.box(X1 - 1, X1 - 1, Y0 + 1, Y1 - 1, 5, 6, 'b'); s.box(X0 + 1, X1 - 1, Y0 + 1, Y1 - 1, 1, 1, 'k'); s.box(X1 + 1, X1 + 1, Y0, Y1, 2, 2, 'm'); s.box(X0, X1, Y1, Y1, 2, 2, 'c'); s.box(X0, X1, Y0, Y0, 2, 2, 'c');
  for (const y of [Y0, Y1]) for (const x of [4, 5, 9, 10]) s.set(x, y, 1, 'k'); for (const x of [5, 10]) { s.disc('hub', x, Y1 + 1, 2, .94, 0); s.disc('hub', x, Y0, 2, .94, 2); }
  s.disc('lamp', X1 + 1, Y0 + .5, 3.5, .34, 1); s.disc('lamp', X1 + 1, Y1 + .5, 3.5, .34, 1);
  s.box(4, 10, 5, 5, 8, 8, 'r'); s.set(7, 5, 8, 'c'); s.box(5, 10, 7, 7, 8, 8, 'o'); s.set(8, 7, 8, 'c'); s.set(3, 6, 8, 'p');
  s.palm(1, 1, 6); s.palm(13, 2, 7); s.palm(6, 1, 9);
  s.put('umbrella', 2, 9, 1.9); s.put('fire', 10, 9); s.box(1, 3, 10, 10, 1, 1, x => x === 2 ? 'c' : 'r'); s.set(8, 9, 1, 't'); s.set(12, 9, 1, 't'); s.set(6, 9, 1, 'p'); s.set(5, 9, 1, 'o'); s.box(12, 14, 11, 11, 1, 1, 'p');
  s.flowers([[3, 1, 'R'], [4, 2, 'Y'], [8, 2, 'W'], [10, 1, 'P'], [0, 4, 'Y'], [1, 5, 'R'], [11, 2, 'R'], [9, 1, 'Y'], [0, 6, 'W']]); S.push(s);
}
{ // ---------------------------------------------------------------- pirate ship
  const s = new Scene('Pirate cove', 16, 14);
  s.land((x, y) => y <= 2 ? (x <= 3 ? 4 : x <= 6 ? 2 : 1) : x <= 1 && y <= 4 ? 2 : 1, (x, y, t) => t > 2 ? 'g' : t === 2 || y <= 2 || x >= 12 && y >= 11 ? 'y' : x <= 1 && y <= 5 ? 'f' : y === 3 ? 'f' : (x + y * 3) % 11 === 0 ? 'f' : 'w', 'e');
  const hull = (z, x0, x1, y0, y1, c) => s.box(x0, x1, y0, y1, z, z, c);
  hull(1, 4, 11, 6, 8, 't'); hull(2, 3, 12, 5, 9, 'p'); hull(2, 13, 13, 6, 8, 'p'); hull(3, 3, 12, 5, 9, 't'); hull(3, 13, 14, 6, 8, 't'); s.box(4, 12, 6, 8, 3, 3, 'p');
  s.box(3, 13, 5, 5, 4, 4, 'o'); s.box(3, 13, 9, 9, 4, 4, 'o'); s.box(13, 14, 6, 8, 4, 4, 'o'); s.set(13, 7, 4, 'p'); s.set(15, 7, 5, 't'); s.set(14, 7, 5, 't'); s.set(13, 9, 4, null); s.set(13, 5, 4, null);
  s.box(2, 4, 5, 9, 4, 5, 'p'); s.box(2, 2, 5, 9, 3, 3, 't'); s.box(2, 4, 5, 9, 6, 6, 't'); for (const y of [5, 7, 9]) s.set(2, y, 7, 'o'); s.set(4, 5, 7, 'o'); s.set(4, 9, 7, 'o'); s.set(3, 9, 5, 'b'); s.set(4, 9, 5, 'b'); s.box(4, 4, 6, 8, 5, 5, (x, y) => y === 7 ? 't' : 'b');
  s.box(6, 6, 7, 7, 4, 11, 't'); s.box(10, 10, 7, 7, 4, 13, 't');
  for (const [x, top, half] of [[7, 10, 2], [11, 12, 3]]) for (let z = top - 4; z <= top; z++) for (let y = 7 - half; y <= 7 + half; y++) s.set(x, y, z, (z - top + 8) % 2 ? 'r' : 'c');
  s.box(11, 11, 6, 8, 9, 10, 'k'); s.set(11, 7, 9, 'c'); s.set(11, 7, 10, 'c'); s.box(6, 7, 7, 7, 12, 12, 'k'); s.box(10, 10, 6, 8, 14, 14, 'p'); s.box(10, 10, 7, 7, 15, 15, 't'); s.box(11, 12, 7, 7, 15, 15, 'k');
  for (const x of [6, 8, 10]) { s.disc('port', x + .5, 10, 2.5, .4, 0); s.disc('port', x + .5, 5, 2.5, .4, 2); }
  s.palm(1, 1, 3); s.palm(14, 1, 5); s.box(11, 12, 1, 1, 1, 1, 'p'); s.box(11, 12, 1, 1, 2, 2, 'o'); s.box(8, 9, 0, 1, 1, 2, 'e'); s.set(8, 0, 3, 'e'); s.set(14, 12, 1, 'e'); s.set(13, 13, 1, 'e'); s.set(0, 12, 1, 'e'); s.set(1, 12, 1, 'e'); s.set(0, 12, 2, 'e');
  s.put('gem', 13, 3); s.flowers([[0, 0, 'R'], [1, 2, 'Y'], [3, 0, 'W']]); S.push(s);
}
{ // ---------------------------------------------------------------- monster truck
  const s = new Scene('Monster truck', 16, 14);
  s.land((x, y) => y <= 1 ? 3 : x <= 1 && y <= 4 ? 3 : 1, (x, y, t) => t > 1 ? 'g' : y >= 12 ? 'g' : (y === 3 || y === 11) ? (x % 2 ? 'r' : 'c') : 'y', 'd');
  for (let i = 0; i < 4; i++) s.box(12 + i, 12 + i, 5, 9, 1, 1 + i, 'd'); s.box(15, 15, 5, 9, 4, 4, 'a'); for (let i = 0; i < 3; i++) s.box(12 + i, 12 + i, 5, 9, 1 + i, 1 + i, 'a');
  const wheel = (x, y) => { s.box(x, x + 2, y, y, 1, 3, 'k'); };
  for (const y of [4, 5, 9, 10]) for (const x of [1, 7]) wheel(x, y);
  for (const x of [2.5, 8.5]) { s.disc('hub', x, 11, 2.5, 1.62, 0); s.disc('hub', x, 4, 2.5, 1.62, 2); }
  s.box(2, 9, 6, 8, 2, 3, 'm'); s.box(0, 11, 5, 9, 4, 4, 'j'); s.box(0, 11, 5, 9, 5, 5, 'j'); for (const y of [5, 9]) { s.box(8, 11, y, y, 4, 4, 'o'); s.box(9, 11, y, y, 5, 5, 'a'); s.set(6, y, 4, 'a'); s.set(7, y, 4, 'o'); s.set(7, y, 5, 'a'); }
  s.box(3, 7, 5, 9, 6, 7, 'j'); for (const y of [5, 9]) s.box(4, 6, y, y, 6, 7, (x) => x === 5 ? 'j' : 'b'); s.box(7, 7, 6, 8, 6, 7, 'b'); s.box(3, 3, 6, 8, 6, 7, 'b'); s.box(3, 7, 5, 9, 8, 8, 'j'); s.box(4, 6, 6, 8, 8, 8, 'c');
  s.box(0, 1, 6, 8, 5, 5, 'e'); s.box(0, 0, 5, 9, 6, 6, 'm'); s.box(2, 2, 5, 5, 6, 8, 'm'); s.box(2, 2, 9, 9, 6, 8, 'm'); s.box(12, 12, 5, 9, 4, 4, 'm'); s.box(7, 7, 6, 8, 9, 9, 'o');
  s.disc('lamp', 12, 5.5, 5.5, .36, 1); s.disc('lamp', 12, 9.5, 5.5, .36, 1); s.disc('star', 4.4, 10, 5.0, .85, 0); s.disc('star', 4.4, 5, 5.0, .85, 2);
  s.tree(3, 0, 'l', true); s.tree(8, 0, 'n', false); s.tree(13, 1, 'l', true); for (const [x, y] of [[3, 13], [14, 12]]) { s.set(x, y, 1, 'a'); s.set(x, y, 2, 'c'); s.set(x, y, 3, 'a'); } s.box(6, 8, 13, 13, 1, 1, 'k'); s.set(7, 13, 2, 'k');
  s.box(5, 5, 1, 1, 3, 7, 'm'); s.box(11, 11, 1, 1, 3, 7, 'm'); s.box(5, 11, 1, 1, 8, 9, (x, y, z) => (x + z) % 2 ? 'k' : 'c');
  s.flowers([[0, 3, 'R'], [1, 1, 'Y'], [14, 0, 'P'], [0, 12, 'Y'], [14, 13, 'R'], [1, 13, 'W'], [9, 12, 'P'], [5, 12, 'R'], [12, 12, 'Y'], [6, 0, 'W']]); S.push(s);
}
{ // ---------------------------------------------------------------- lion
  const s = new Scene('Lion rock', 15, 15), rock = (x, y) => { const a = Math.max(Math.abs(x - 6) / 5.4, Math.abs(y - 6) / 5.2); return a < .72 ? 4 : a < .9 ? 3 : a < 1.06 ? 2 : 1; };
  s.land(rock, (x, y, t) => t > 1 ? 's' : x >= 10 && y >= 9 && x + y < 26 ? 'w' : (x * 7 + y * 5) % 9 < 5 ? 'h' : 'g', 'e');
  s.box(8, 11, 1, 3, 4, 4, 's'); s.box(9, 11, 1, 2, 5, 5, 's');
  // body lying back, front legs forward, looking to the front left
  s.box(4, 8, 3, 7, 4, 7, 'o'); s.box(4, 8, 2, 2, 4, 6, 'o'); s.box(3, 3, 3, 5, 4, 5, 'o'); s.box(9, 9, 3, 5, 4, 5, 'o'); for (const x of [4, 7]) { s.box(x, x + 1, 8, 9, 4, 4, 'o'); s.box(x, x + 1, 10, 10, 4, 4, 'c'); s.box(x, x + 1, 8, 8, 5, 6, 'o'); } s.box(6, 6, 8, 8, 4, 7, 'o');
  s.box(3, 9, 6, 7, 7, 13, 'A'); for (const x of [3, 9]) for (const z of [7, 13]) s.box(x, x, 6, 7, z, z, null); s.box(4, 8, 5, 5, 8, 12, 'A'); s.box(2, 2, 7, 7, 9, 11, 'A'); s.box(10, 10, 7, 7, 9, 11, 'A');
  s.box(4, 8, 8, 8, 8, 12, 'o'); s.box(5, 7, 9, 9, 8, 9, 'c'); s.set(6, 9, 10, 'o'); s.set(6, 9, 9, 'k'); for (const x of [4, 8]) for (const z of [8, 12]) s.set(x, 8, z, 'A'); s.set(5, 8, 11, 'k'); s.set(7, 8, 11, 'k'); for (const x of [4, 8]) { s.set(x, 7, 14, 'o'); s.set(x, 7, 13, 'o'); }
  s.box(6, 6, 1, 1, 5, 5, 'o'); s.box(6, 6, 0, 0, 5, 8, 'o'); s.box(6, 6, 0, 0, 9, 9, 'A');
  // acacia trees
  for (const [x, y, n] of [[13, 2, 5], [1, 12, 4]]) { const z = s.top(x, y) + 1; s.box(x, x, y, y, z, z + n - 1, 't'); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) < 4) s.set(x + a, y + b, z + n, 'l'); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s.set(x + a, y + b, z + n + 1, 'l'); }
  s.set(9, 13, 1, 's'); s.set(14, 9, 1, 's'); s.set(4, 14, 1, 'e'); s.set(5, 14, 1, 'e'); s.set(5, 14, 2, 'e');
  s.flowers([[0, 3, 'R'], [7, 13, 'Y'], [3, 13, 'P'], [12, 7, 'W'], [0, 8, 'Y'], [8, 14, 'R'], [13, 6, 'P'], [6, 12, 'W'], [0, 0, 'Y'], [12, 5, 'R']]); S.push(s);
}
{ // ---------------------------------------------------------------- treehouse village
  const s = new Scene('Treehouses', 16, 16);
  s.land((x, y) => x <= 2 && y <= 2 ? 3 : x + y <= 7 ? 2 : 1, (x, y, t) => t > 1 ? 'g' : (y === 11 + (x > 8 ? 1 : 0) || y === 12 + (x > 8 ? 1 : 0)) ? 'w' : x === 7 && y > 7 ? 'y' : 'g', 'd');
  const house = (x, y, z, c, w = 'c') => { // tree with a platform and a hut around it
    s.box(x, x + 1, y, y + 1, s.top(x, y) + 1, z - 1, 't'); s.box(x - 2, x + 3, y - 2, y + 3, z, z, 'p'); for (const [a, b] of [[-2, -2], [3, -2], [-2, 3]]) s.set(x + a, y + b, z, null);
    s.box(x - 1, x + 2, y - 1, y + 2, z + 1, z + 3, w); s.box(x, x + 1, y, y + 1, z + 1, z + 2, null); s.box(x + 1, x + 1, y + 2, y + 2, z + 1, z + 2, 't'); s.set(x - 1, y + 2, z + 2, 'b'); s.set(x + 2, y + 1, z + 2, 'b'); s.set(x + 2, y, z + 2, 'b');
    s.box(x - 2, x + 3, y - 2, y + 3, z + 4, z + 4, c); s.box(x - 1, x + 2, y - 1, y + 2, z + 5, z + 5, c); s.box(x, x + 1, y, y + 1, z + 6, z + 6, c); s.box(x, x + 1, y, y + 1, z + 7, z + 7, 'l'); s.box(x - 1, x + 2, y, y + 1, z + 8, z + 8, 'l'); s.box(x, x + 1, y - 1, y + 2, z + 8, z + 8, 'l'); s.box(x, x + 1, y, y + 1, z + 9, z + 9, 'l'); };
  house(3, 3, 6, 'r'); house(11, 3, 4, 'q'); house(3, 12, 3, 'v');
  s.box(7, 8, 3, 3, 6, 6, 'p'); s.box(7, 8, 3, 3, 5, 5, null); s.box(8, 8, 3, 3, 5, 5, 'p'); s.set(7, 3, 6, 'p');
  s.ladder(6, 4, 1, 5, 1); s.box(6, 6, 4, 4, 1, 5, 't'); s.ladder(12, 6, 1, 3, 0); s.box(12, 12, 6, 6, 1, 3, 't'); s.ladder(6, 13, 1, 2, 1); s.box(6, 6, 13, 13, 1, 2, 't');
  s.box(7, 7, 11, 13, 1, 1, null); s.box(7, 8, 11, 13, 1, 1, 'p'); s.put('fire', 9, 9); for (const [x, y] of [[8, 9], [11, 9], [9, 10]]) s.set(x, y, 1, 't'); s.box(13, 14, 10, 10, 1, 1, 'o'); s.set(13, 10, 2, 'p'); s.set(14, 15, 1, 's'); s.set(13, 15, 1, 's'); s.set(14, 15, 2, 's');
  s.tree(0, 8, 'l', false); s.tree(14, 14, 'n', false); s.tree(10, 15, 'l', false, 1); s.tree(15, 8, 'n', false, 1);
  s.flowers([[0, 0, 'R'], [1, 6, 'Y'], [4, 8, 'P'], [5, 9, 'R'], [12, 8, 'W'], [10, 8, 'Y'], [15, 11, 'P'], [12, 11, 'R'], [8, 15, 'Y'], [6, 15, 'R'], [2, 9, 'W'], [11, 14, 'P'], [8, 7, 'W'], [15, 1, 'Y'], [15, 5, 'R']]); S.push(s);
}
{ // ---------------------------------------------------------------- dragon and tower
  const s = new Scene('Dragon tower', 16, 16);
  s.land((x, y) => x <= 7 && y <= 7 ? 3 : x <= 9 && y <= 9 ? 2 : 1, (x, y, t) => t > 1 ? 'g' : x >= 12 && y >= 2 && y <= 6 ? 'z' : y >= 13 && x <= 5 ? 'z' : x + y > 25 ? 'e' : 'g', 'e');
  const ring = (z0, z1, c) => { for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) { const co = (x === 1 || x === 6) && (y === 1 || y === 6); if (!co) s.box(x, x, y, y, z0, z1, c); } };
  ring(3, 11, 's'); for (let z = 3; z <= 11; z++) s.box(2, 5, 2, 5, z, z, 's'); s.box(3, 4, 6, 6, 3, 5, 't'); for (const z of [8]) { s.box(3, 4, 6, 6, z, z + 1, 'b'); s.box(6, 6, 3, 4, z, z + 1, 'b'); } s.box(6, 6, 3, 4, 4, 5, 'b');
  for (let x = 0; x <= 7; x++) for (let y = 0; y <= 7; y++) if (!((x === 0 || x === 7) && (y === 0 || y === 7))) s.set(x, y, 12, 'v'); ring(13, 13, 'v'); s.box(2, 5, 2, 5, 14, 14, 'v'); s.box(3, 4, 3, 4, 15, 16, 'v'); s.put('flag', 3, 4, '#ffc72e');
  // dragon: tail, body, neck, head, wings
  s.box(9, 12, 10, 13, 1, 4, 'u'); s.box(10, 11, 14, 14, 1, 3, 'o'); s.box(9, 12, 13, 13, 1, 2, 'u'); s.box(10, 11, 13, 13, 1, 4, 'o'); s.box(9, 9, 14, 14, 1, 1, 'u'); s.box(12, 12, 14, 14, 1, 1, 'u'); s.box(10, 11, 10, 11, 5, 5, 'u'); for (const [x, y, z] of [[10, 10, 6]]) s.set(x, y, z, 'a');
  s.box(10, 11, 12, 13, 5, 7, 'u'); s.box(10, 11, 13, 13, 5, 6, 'o'); s.box(9, 12, 12, 14, 8, 10, 'u'); s.box(9, 12, 15, 15, 8, 8, 'u'); s.box(10, 11, 15, 15, 9, 9, 'u'); s.set(9, 14, 10, 'c'); s.set(12, 14, 10, 'c'); s.disc('eye', 9.5, 15, 10.5, .3, 0); s.disc('eye', 12.5, 15, 10.5, .3, 0); s.disc('eye', 13, 14.5, 10.5, .3, 1); s.set(9, 12, 11, 'a'); s.set(12, 12, 11, 'a'); s.set(9, 12, 12, 'a'); s.set(12, 12, 12, 'a'); s.set(10, 12, 11, 'a');
  for (const [x, a, b] of [[8, 4, 7], [7, 5, 9], [6, 6, 10], [5, 8, 11], [13, 4, 7], [14, 5, 9], [15, 6, 10]]) { s.box(x, x, 10, 10, a, b, 'r'); s.set(x, 10, b, 'a'); }
  s.box(13, 14, 10, 11, 1, 2, 'u'); s.box(14, 14, 7, 9, 1, 1, 'u'); s.box(11, 13, 7, 8, 1, 1, 'u'); s.box(10, 10, 8, 8, 2, 2, 'u'); s.set(10, 7, 2, 'a'); s.set(14, 11, 3, 'a'); s.set(14, 8, 2, 'a');
  for (const [x, y, z] of [[6, 11, 1], [7, 11, 1], [6, 12, 1], [7, 12, 1], [5, 11, 1], [6, 10, 1], [6, 11, 2], [7, 12, 2]]) s.set(x, y, z, 'o'); s.put('gem', 7, 11); s.put('gem', 5, 11);
  for (const [x, y] of [[15, 0], [14, 1], [15, 1], [0, 11], [1, 11]]) s.set(x, y, 1, 'e'); s.set(15, 0, 2, 'e'); s.set(0, 11, 2, 'e'); s.tree(9, 1, 'l', true); s.tree(12, 0, 'l', false, 1); s.tree(1, 9, 'l', false);
  s.flowers([[8, 8, 'R'], [9, 5, 'Y'], [3, 8, 'W'], [5, 9, 'P'], [10, 4, 'R'], [7, 7, 'Y'], [2, 12, 'Y'], [4, 12, 'R'], [8, 15, 'W'], [7, 14, 'P'], [0, 7, 'R']]); S.push(s);
}
{ // ---------------------------------------------------------------- steam train
  const s = new Scene('Steam train', 18, 12), h = (x, y) => { const m = 7.6 - Math.hypot((x - 2) * .95, (y - 3) * .85) * 1.0; return Math.max(2, Math.min(8, Math.round(m + 2))); };
  s.land((x, y) => x <= 7 ? (y >= 10 ? 2 : h(x, y)) : y <= 1 ? 3 : 2, (x, y, t) => t >= 8 ? 'x' : t >= 6 ? 'e' : 'g', (x, y, z) => z > 3 ? 'e' : 'd');
  s.box(13, 14, 0, 11, 1, 2, null); s.box(13, 14, 0, 11, 0, 0, 'w');
  s.box(0, 17, 6, 8, 2, 9, null); for (let x = 0; x <= 4; x++) for (let y = 5; y <= 9; y++) { s.box(x, x, y, y, 2, 7, 'e'); s.set(x, y, 7, 'g'); } s.box(4, 4, 5, 9, 2, 7, 's'); s.box(0, 4, 6, 8, 2, 6, null); s.box(1, 4, 5, 5, 8, 8, null); s.set(4, 7, 8, 's');
  for (let x = 0; x < 18; x++) for (let y = 6; y <= 8; y++) s.set(x, y, 2, y === 7 ? (x % 2 ? 't' : 'e') : x % 2 ? 't' : 'm'); s.box(13, 14, 6, 8, 1, 1, 's'); s.box(12, 15, 9, 9, 2, 2, 's'); s.box(12, 15, 5, 5, 2, 2, 's');
  // carriage half out of the tunnel, tender, locomotive
  s.box(3, 7, 6, 8, 3, 3, 'k'); s.box(3, 7, 6, 8, 4, 4, 'r'); s.box(3, 7, 6, 8, 5, 5, 'r'); for (const y of [6, 8]) for (const x of [5, 7]) s.set(x, y, 5, 'b'); s.box(3, 7, 6, 8, 6, 6, 'c');
  s.box(8, 8, 7, 7, 3, 3, 'k'); s.box(9, 16, 6, 8, 3, 3, 'k'); s.box(9, 11, 6, 8, 4, 6, 'u'); for (const y of [6, 8]) s.set(10, y, 6, 'b'); s.box(9, 11, 6, 8, 7, 7, 'r'); s.box(12, 15, 6, 8, 4, 5, 'u'); s.box(13, 13, 6, 8, 4, 5, 'o'); s.box(16, 16, 6, 8, 4, 5, 'k'); s.box(17, 17, 6, 8, 3, 3, 'r'); s.set(12, 7, 6, 'o'); s.box(15, 15, 7, 7, 6, 7, 'k'); s.box(14, 16, 7, 7, 8, 8, 'r'); s.box(15, 15, 6, 8, 8, 8, 'r');
  s.disc('lamp', 17, 7.5, 5, .5, 1); for (const x of [10, 12, 14, 15.9]) { s.disc('hub', x, 9, 3.55, x > 15 ? .5 : .74, 0); s.disc('hub', x, 6, 3.55, x > 15 ? .5 : .74, 2); } for (const x of [5.4, 7.2]) { s.disc('hub', x, 9, 3.5, .5, 0); s.disc('hub', x, 6, 3.5, .5, 2); }
  for (const [x, y, z] of [[14, 7, 10], [13, 7, 10], [13, 7, 11], [12, 7, 11], [12, 6, 11], [11, 7, 11], [11, 7, 12], [10, 7, 12], [10, 6, 12], [9, 7, 12], [13, 8, 11]]) s.set(x, y, z, 'x');
  s.pine(9, 2, false); s.pine(11, 1, false); s.tree(16, 2, 'n', true); s.box(1, 3, 11, 11, 2, 2, 't'); s.box(2, 2, 11, 11, 3, 3, 't'); s.box(16, 17, 11, 11, 2, 2, 's');
  s.flowers([[5, 11, 'R'], [7, 10, 'Y'], [10, 9, 'P'], [11, 11, 'W'], [16, 10, 'R'], [15, 11, 'Y'], [8, 3, 'R'], [10, 4, 'Y'], [12, 3, 'W'], [15, 4, 'P'], [17, 4, 'R'], [0, 10, 'Y'], [8, 5, 'W'], [3, 11, 'P'], [17, 0, 'Y'], [12, 10, 'R']]); S.push(s);
}
{ // ---------------------------------------------------------------- snowy mountain
  const s = new Scene('Ski mountain', 15, 15), h = (x, y) => { const r = Math.hypot(x - 3.5, y - 3.5), w = Math.sin(x * 1.7 + y * .9) * .5; return Math.max(1, Math.min(11, Math.round(11.4 - r * 1.28 + w))); };
  s.land(h, (x, y, t) => x >= 9 && y >= 9 && x + y > 20 && x + y < 26 ? 'b' : 'x', (x, y, z) => (x + y + z) % 5 === 0 ? 's' : 'e');
  s.box(9, 12, 3, 6, 1, 1, 's'); for (let x = 9; x <= 12; x++) for (let y = 3; y <= 6; y++) for (let z = 2; z < 9; z++) s.set(x, y, z, null); s.box(9, 12, 3, 6, 2, 4, 'p'); s.box(11, 11, 6, 6, 2, 3, 't'); s.set(9, 6, 3, 'b'); s.set(12, 4, 3, 'b'); s.set(12, 5, 3, 'b'); s.box(8, 13, 2, 7, 5, 5, 'r'); s.box(9, 12, 2, 7, 6, 6, 'r'); s.box(10, 11, 2, 7, 7, 7, 'x'); s.box(12, 12, 3, 3, 7, 8, 's');
  s.pine(6, 10, true); s.pine(0, 10, true); s.pine(6, 14, true); s.pine(13, 1, true); s.pine(14, 6, true); s.pine(8, 12, true); s.pine(10, 0, true); s.pine(7, 8, true);
  // ski lift
  const p = [[4, 3], [3, 8], [3, 13]]; const zs = [15, 11, 7]; p.forEach(([x, y], i) => { const z = s.top(x, y) + 1; s.box(x, x, y, y, z, zs[i], 'm'); s.set(x, y, zs[i], 'o'); });
  s.dec.push(['cable', 4.5, 3.5, 16, 3.5, 8.5, 12], ['cable', 3.5, 8.5, 12, 3.5, 13.5, 8]);
  for (const [x, y, z, c] of [[3, 6, 10, 'j'], [3, 11, 6, 'a']]) { s.box(x, x + 1, y, y, z, z + 1, c); s.set(x + 1, y, z + 1, 'b'); s.set(x, y, z + 1, 'b'); s.dec.push(['cable', x + .5, y + .5, z + 2, x + .5, y + .5, z + 3.2]); }
  s.box(12, 12, 10, 10, 1, 1, 'x'); s.set(12, 10, 2, 'x'); s.set(12, 10, 3, 'k'); s.disc('eye', 12.5, 11, 2.5, .16, 0); s.disc('eye', 13, 10.5, 2.5, .16, 1); s.set(14, 14, 1, 's'); s.set(0, 14, 1, 's'); S.push(s);
}
{ // ---------------------------------------------------------------- lighthouse
  const s = new Scene('Lighthouse', 16, 15);
  s.land((x, y) => y <= 3 ? 2 : x >= 9 && y >= 7 && Math.hypot(x - 12, y - 10.5) < 3.6 ? (Math.hypot(x - 12, y - 10.5) < 2.6 ? 4 : 2) : 1, (x, y, t) => y <= 3 ? (y === 3 ? 's' : 'g') : t === 4 ? 'g' : t === 2 ? 'e' : y === 4 || Math.hypot(x - 12, y - 10.5) < 4.7 ? 'f' : (x * 5 + y * 3) % 13 === 0 ? 'f' : 'w', (x, y) => y <= 3 ? 's' : 'e');
  for (let z = 4; z <= 12; z++) { const r = z < 8 ? 2.3 : 1.5; for (let x = 10; x <= 14; x++) for (let y = 8; y <= 13; y++) if (Math.hypot(x - 12, y - 10) < r) s.set(x, y, z, Math.floor(z / 2) % 2 ? 'c' : 'r'); }
  s.box(12, 12, 12, 12, 4, 5, 't'); s.set(12, 11, 9, 'b'); s.set(13, 10, 9, 'b'); s.set(14, 10, 6, 'b');
  for (let x = 10; x <= 14; x++) for (let y = 8; y <= 12; y++) if (Math.hypot(x - 12, y - 10) < 2.4) s.set(x, y, 13, 'k'); s.box(11, 13, 9, 11, 14, 15, 'b'); s.box(12, 12, 10, 10, 14, 15, 'z'); s.box(11, 13, 9, 11, 14, 15, (x, y) => x === 12 && y === 10 ? 'z' : 'b'); s.box(11, 13, 9, 11, 16, 16, 'r'); s.set(12, 10, 17, 'r');
  // harbour houses
  [[0, 'j', 'r', 4], [3, 'i', 'v', 5], [6, 'o', 'q', 4], [9, 'q', 'r', 5], [12, 'a', 'j', 4]].forEach(([x, c, roof, n]) => { s.box(x, x + 2, 0, 2, 2, n + 1, c); s.set(x + 1, 2, 2, 't'); s.set(x + 1, 2, 3, 't'); for (const z of n > 4 ? [3, 5] : [3]) { s.set(x, 2, z, 'b'); s.set(x + 2, 2, z, 'b'); } s.box(x, x + 2, 0, 2, n + 2, n + 2, roof); s.box(x, x + 2, 1, 1, n + 3, n + 3, roof); }); s.set(2, 0, 7, 's'); s.set(8, 0, 7, 's');
  // pier and boats
  s.box(4, 5, 4, 11, 1, 1, 'p'); for (const y of [6, 9, 11]) { s.set(4, y, 1, 't'); s.set(4, y, 2, 't'); } s.box(4, 6, 10, 11, 1, 1, 'p'); s.set(5, 10, 2, 'o'); s.set(6, 11, 2, 'p'); s.set(4, 11, 2, 't');
  s.box(0, 2, 6, 8, 1, 1, 'r'); s.set(0, 6, 1, null); s.set(2, 6, 1, null); s.box(0, 2, 7, 9, 2, 2, 'c'); s.box(1, 1, 7, 9, 2, 2, 'p'); s.box(0, 2, 9, 9, 1, 1, 'r'); s.set(1, 10, 1, 'r'); s.set(1, 10, 2, 'c'); s.box(1, 1, 7, 7, 3, 7, 't'); s.box(1, 1, 8, 8, 4, 7, 'c'); s.box(1, 1, 9, 9, 4, 5, 'c');
  s.box(1, 4, 13, 13, 1, 1, 'j'); s.box(2, 2, 13, 13, 2, 2, 'p'); s.set(1, 13, 2, 'c'); s.set(4, 13, 2, 'c'); s.box(8, 8, 6, 6, 1, 2, 'a'); s.set(8, 6, 2, 'c'); s.box(7, 7, 13, 13, 1, 1, 'a'); s.set(7, 13, 2, 'c'); s.set(9, 5, 1, 'e');
  s.flowers([[15, 1, 'R'], [15, 2, 'Y'], [11, 13, 'P'], [10, 12, 'Y'], [13, 12, 'R'], [10, 9, 'W'], [14, 12, 'Y']]); S.push(s);
}
const out = 'const SCENES=' + JSON.stringify(S.map(s => s.data())) + ';\n'; fs.writeFileSync(new URL('../app/src/main/assets/scenes.js', import.meta.url), out); console.log((out.length / 1024 | 0) + ' KB');
