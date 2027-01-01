/** Flies the plane without a world to look at and checks that it forgives. `node tests/flight.test.ts` */
import { Vector3 } from 'three';
import { across, EDGE_LATITUDE, scaleAt, WORLD, zOf } from '../src/planet/chart.ts';
import type { Stick } from '../src/plane/controls.ts';
import { Flight } from '../src/plane/flight.ts';

const STILL: Stick = { pitch: 0, roll: 0, yaw: 0, throttle: 0, boost: false };
const Z = zOf(40), SEA = (): number => -10;
type Land = (x: number, z: number) => number;
let failed = 0;
function check(what: string, ok: boolean, flight: Flight, more = ''): void {
  if (!ok) failed++;
  const { y, speed, pitch, bank, yaw, afloat } = flight;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : { y, speed, pitch, bank, yaw, afloat, more });
}
const make = (land: Land, water: (x: number, z: number) => boolean = (x, z) => land(x, z) < 0.2): Flight => new Flight({ height: land, isWater: water, top: () => 0 });
function run(flight: Flight, stick: Partial<Stick>, seconds: number, each?: (f: Flight) => void, rate = 60): void {
  for (let k = 0; k < seconds * rate; k++) { flight.step({ ...STILL, ...stick }, 1 / rate); each?.(flight); }
}
const level = (f: Flight): boolean => Math.abs(f.pitch) < 0.06 && Math.abs(f.bank) < 0.06;

const f = make(SEA);
f.place(1000, 100, Z, 0); run(f, {}, 10);
check('hands off, it flies level', level(f) && Math.abs(f.y - 100) < 3, f);
{
  const start = f.yaw; run(f, { roll: 1 }, 0.8);
  check('a roll to the right leans and keeps its course', f.bank > 0.6 && Math.abs(f.yaw - start) < 0.01, f);
  run(f, {}, 8); check('and comes back by itself', level(f) && Math.abs(f.yaw - start) < 0.01, f);
  run(f, { yaw: 1 }, 2.5); check('the rudder turns right and leans into it', f.yaw < start - 0.8 && f.bank > 0.35 && f.bank < 0.7, f);
  run(f, {}, 8); check('and comes back by itself too', level(f), f);
}
{
  const thumb = { banks: true };
  f.place(1000, 300, Z, 0); run(f, { ...thumb, yaw: 1 }, 1); check('for a thumb it goes over at once', f.bank > 0.75 && f.bank < 1.1, f);
  const start = f.yaw, high = f.y; run(f, { ...thumb, yaw: 1 }, 2); check('and the bank makes the turn, without falling', start - f.yaw > 1.2 && Math.abs(f.y - high) < 6, f, `${start - f.yaw}`);
  run(f, { ...thumb, yaw: 1, pitch: 0.7 }, 1.5); check('pulled as well, it stays banked', f.bank > 0.7, f);
  run(f, thumb, 2.5); check('let go, its wings are level again soon', Math.abs(f.bank) < 0.06, f);
  const course = f.yaw; run(f, thumb, 4); check('and holds its course', Math.abs(f.yaw - course) < 0.03, f);
  for (const pitch of [1, -1]) {
    let most = 0; const was = f.turn.clone(), nose = f.forward(new Vector3()), now = new Vector3(); f.place(1000, 900, Z, 0); was.copy(f.turn);
    run(f, { ...thumb, pitch }, 9, g => { g.forward(now); const turned = was.angleTo(g.turn), swung = now.angleTo(nose); most = Math.max(most, Math.sqrt(Math.max(turned ** 2 - swung ** 2, 0)) * 60); was.copy(g.turn); nose.copy(now); });
    check(`held ${pitch > 0 ? 'back' : 'forward'} through the vertical it does not whip round`, most < 2.6, f, `${most}`);
  }
}
for (const roll of [1, -1]) {
  let turned = 0, was = 0, off = 0; f.place(1000, 300, Z, 0.4);
  run(f, { roll }, 8, g => { let d = g.bank - was; d -= Math.round(d / 6.2832) * 6.2832; turned += d; was = g.bank; off = Math.max(off, Math.abs(g.yaw - 0.4)); });
  check(`rolling ${roll > 0 ? 'right' : 'left'} goes on, round and round and straight ahead`, turned * roll > 11 && off < 0.02 && Math.abs(f.y - 300) < 4, f, `${turned} ${off}`);
}
{
  const back = (g: Flight): boolean => Math.abs(Math.abs(g.bank) - Math.PI) < 0.12;
  f.place(1000, 300, Z, 0.4); while (Math.abs(f.bank) < 2.5) run(f, { roll: 1 }, 1 / 60);
  run(f, {}, 2.5); check('let go on its back, it stays there', back(f) && Math.abs(f.pitch) < 0.06, f);
  const start = f.yaw; run(f, { yaw: 1 }, 5); check('for as long as it is flown', back(f) && f.yaw < start - 2, f);
  let backwards = 0, was = f.bank; run(f, {}, 9, g => { let d = g.bank - was; d -= Math.round(d / 6.2832) * 6.2832; was = g.bank; backwards = Math.min(backwards, d); });
  check('left alone it ends the roll the way it began', level(f) && backwards > -0.004, f, `${backwards}`);
  f.place(1000, 30, Z, 0.4); while (Math.abs(f.bank) < 2.5) run(f, { roll: 1 }, 1 / 60);
  run(f, {}, 2.2); check('low down it does not wait', Math.abs(f.bank) < 0.9 && f.y > 15, f);
  let lowest = 99; f.place(1000, 60, Z, 0); run(f, { roll: 1, pitch: -1 }, 12, g => { lowest = Math.min(lowest, g.y); });
  run(f, {}, 8); check('rolled down into the sea it comes to no harm', lowest > -1 && level(f), f, `${lowest}`);
  f.place(1000, 300, Z, 0); run(f, { roll: 1 }, 0.75); const from = f.yaw; run(f, { pitch: 1 }, 3);
  check('a pull in a bank is a steep turn', from - f.yaw > 0.9 && f.bank > 0.5, f, `${from - f.yaw}`);
}
f.place(1000, 400, Z, 0); run(f, { pitch: 1 }, 9); run(f, {}, 9);
check('out of a loop it finds the horizon', level(f) && f.y > 0, f);
f.place(1000, 200, Z, 0); run(f, { roll: 1 }, 4); run(f, {}, 6);
check('out of a roll it finds the horizon', level(f), f);
f.place(1000, 100, Z, 0); run(f, { pitch: 1, boost: true }, 90);
check('the sky has a ceiling', f.y < 3400, f);

f.place(1000, 100, Z, 0); run(f, { pitch: -1 }, 8);
check('a dive into the sea floats', f.y >= f.waterline - 0.1 && f.y < 60, f);
f.place(1000, 0, Z, 0, true);
let left = 0; run(f, { throttle: 1 }, 12, g => { if (g.touch === 'leave') left++; });
check('full throttle leaves the water once', left === 1 && !f.afloat && f.y > f.waterline, f, `${left}`);

/** The throttle back over water at some height over the sea, at a frame rate. */
for (const [name, high, rate] of [['the sea', -0.5, 60], ['a lake in the Andes', 811, 60], ['a lake at 25 frames a second', 100, 25], ['the sea at 144', -0.5, 144]] as const) {
  const g = make(() => high, () => true); let splashes = 0;
  g.place(1000, Math.max(high, 0) + 60, Z, 0); run(g, { throttle: -1 }, 40, h => { if (h.touch === 'splash') splashes++; }, rate);
  check(`throttle back over ${name}, it lands`, g.afloat && splashes === 1 && Math.abs(g.y - Math.max(high, 0) - g.waterline) < 0.05, g, `${splashes}`);
}

for (const [name, land] of [
  ['a ridge at boost', (_x, z) => Math.max(0.5, 600 * Math.exp(-(((z - (Z - 4000)) / 900) ** 2)))],
  ['a sheer cliff', (_x, z) => Math.max(0.5, Math.min(250, (Z - 1500 - z) * 6))],
] as [string, Land][]) {
  const g = make(land); let low = Infinity;
  g.place(1000, 60, Z, 0); run(g, { boost: name.includes('boost') }, 40, h => { low = Math.min(low, h.y - land(h.x, h.z)); });
  check(`${name} is flown over`, low > 2 && g.z < Z - 2000, g, `${low}`);
}

{
  const beach = make((_x, z) => (z < Z - 100 ? 3 : -5));
  beach.place(1000, 0, Z, 0, true); run(beach, { throttle: 0.02 }, 24);
  check('a beach only stops it', beach.afloat && beach.speed < 1.5 && Math.abs(beach.y - beach.waterline) < 0.05, beach);
  beach.place(1000, 0, Z, 0, true); run(beach, { throttle: 1 }, 15);
  check('and at speed it is a ramp', !beach.afloat && beach.y > 8 && beach.y < 80, beach);
}
for (const [name, stick, along] of [['head on', { throttle: 0.2 }, 0], ['at a slant', { throttle: 0.3 }, 0.9], ['turning', { throttle: 0.1, yaw: 0.4 }, 0]] as const) {
  // A ragged shore with sand well over the water, as the tiles have it.
  const shore = make((x, z) => (z < Z - 120 + 25 * Math.sin(x * 0.11) ? 6 : -5)); let jolt = 0, y = 0, high = 0, count = 0;
  shore.place(1000, 0, Z, along, true);
  run(shore, stick, 40, h => { if (!h.afloat) return; if (count++ > 2) jolt = Math.max(jolt, Math.abs(h.y - y)); y = h.y; high = Math.max(high, h.y); });
  check(`along a ragged shore, ${name}, the plane lies still`, jolt < 0.05 && high < shore.waterline + 0.1, shore, `${jolt} ${high}`);
}
{
  const g = make((_x, z) => (z < Z - 60 ? 6 : -5));
  g.place(1000, 0, Z, 0, true); run(g, { throttle: 0.1 }, 14); const stuck = g.z; run(g, { throttle: -1 }, 8);
  check('off a beach it backs away', g.afloat && g.z > stuck + 20 * 0.8, g, `${stuck - g.z}`);
}
{
  const g = make(SEA); let gone = 0, most = 0;
  g.place(WORLD - 400, 100, Z, -Math.PI / 2);
  run(g, {}, 20, h => { gone += h.moved.x; most = Math.max(most, Math.abs(h.moved.x)); }, 47);
  check('over the date line nothing jumps', g.x < WORLD / 2 && most < 3 && Math.abs(gone / scaleAt(g.z) - across(g.x, WORLD - 400)) < 1, g, `${gone} ${most}`);
}
for (const south of [false, true]) {
  const g = make(SEA), end = zOf(south ? -EDGE_LATITUDE : EDGE_LATITUDE);
  g.place(1000, 100, end + (south ? -500 : 500), south ? Math.PI : 0); run(g, { boost: true }, 20);
  check(`the ${south ? 'south' : 'north'} ends quietly`, Math.abs(g.z - end) < 1, g);
}
{
  let broken = false;
  const g = make(() => (broken ? NaN : -10));
  g.place(1000, 100, Z, 0.3); run(g, {}, 1); broken = true; run(g, {}, 1); broken = false; run(g, {}, 2);
  check('ground that is not a number does not break it', Number.isFinite(g.x + g.y + g.z + g.turn.w) && g.y > 50, g);
}
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
