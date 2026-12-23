/**
 * Flies a dozen fake pilots through a running relay and checks what each one sees.
 * `node scripts/check-net.ts [ws://localhost:8787]`; start the relay first (`pnpm relay`).
 */
import { createPeers } from '../src/net/peers.ts';
import type { Peers, Pose } from '../src/net/peers.ts';
import { Track } from '../src/net/track.ts';
import { LONGEST, RANGE, WORLD, apart, across, cleanName, cleanText } from '../server/src/wire.ts';

const url = process.argv[2] ?? 'ws://localhost:8787';
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let failed = 0;
function check(what: string, ok: boolean, detail: unknown = ''): void {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : detail);
}
async function until(ok: () => boolean, ms = 8_000): Promise<boolean> {
  for (const end = performance.now() + ms; performance.now() < end; await wait(20)) if (ok()) return true;
  return ok();
}

// The track alone: a curve sampled at 8 Hz, delivered with up to 80 ms of jitter.
{
  const track = new Track();
  const speed = 200;
  const truth = (t: number): Pose => ({
    x: WORLD - 500 + (speed * t) / 1000, z: 400 * Math.sin(t / 2000), alt: 50, yaw: 3.1 + t / 5000, pitch: 0, bank: 0, speed, afloat: false,
  });
  const news: { at: number; t: number }[] = [];
  for (let t = 0; t < 10_000; t += 125) news.push({ at: t + 30 + Math.random() * 80, t });
  let step = 0;
  let error = 0;
  let last: Pose | null = null;
  for (let now = 0; now < 10_000; now += 16) {
    while (news[0] && news[0].at <= now) {
      const { t } = news.shift()!;
      track.push(truth(t), t * 8, now, true);
    }
    if (now < 1_000) continue;
    const pose = { ...track.sample(now) };
    if (last) step = Math.max(step, apart(last.x, last.z, pose.x, pose.z) / 16 * 1000, Math.abs(across(last.yaw, pose.yaw, Math.PI * 2)) * 1000);
    last = pose;
    // The delay is constant but not known exactly: the error is taken off the path, not along it.
    const t = (across(WORLD - 500, pose.x, WORLD) * 1000) / speed;
    error = Math.max(error, Math.abs(pose.z - truth(t).z));
  }
  check('a jittered curve over the date line is drawn smooth', step < 400 && error < 2, { step, error });
}

check('a word is one clean line', cleanText('  a\n\u202E b\u0000 <3 \u3164 ') === 'a b <3' && cleanText('x'.repeat(999)).length === LONGEST && cleanText({}) === '' && cleanName('\u3164') === '');

const pose = (x: number, z = 0): Pose => ({ x, z, alt: 60, yaw: 0, pitch: 0.1, bank: -0.2, speed: 60, afloat: false });
interface Fake { peers: Peers; at: Pose; still: boolean; home?: boolean }
const fakes: Fake[] = [];
const key = (n: number) => `check-net-key-${process.pid}-${String(n).padStart(4, '0')}`;
function join(n: number, x: number, name = `Fake ${n}`): Fake {
  const fake = { peers: createPeers({ url, name, look: `look.${n}`, key: key(n) }), at: pose(x), still: false };
  fakes.push(fake);
  return fake;
}
const clock = setInterval(() => {
  for (const { peers, at, still, home } of fakes) {
    if (home) continue;
    if (!still) at.x = (at.x + 1) % WORLD;
    peers.send(at);
  }
}, 16);

// Nine together either side of the date line, two half a world away, one alone out of range.
const xs = [...Array(9).keys()].map((i) => (WORLD + (i - 4) * 2_000) % WORLD);
for (const [n, x] of [...xs, WORLD / 2, WORLD / 2 + 3_000, RANGE + 60_000].entries()) join(n, x);
const [first, second] = fakes;
const middle = fakes[4].peers;
const idOf = (n: number) => fakes[n].peers.id;

check('twelve join', await until(() => fakes.every(({ peers }) => peers.status === 'online' && peers.count >= 12)), fakes.map((f) => f.peers.count));
check('everybody has a place for everybody', await until(() => fakes.every(({ peers }) => fakes.every((f) => f.peers === peers || peers.others.has(f.peers.id)))));
check('names and looks arrive', middle.others.get(idOf(1))?.name === 'Fake 1' && middle.others.get(idOf(1))?.look === 'look.1');
await wait(3_500);
check('live across the date line', [0, 1, 2, 3, 5, 6, 7, 8].every((n) => middle.others.get(idOf(n))?.live));
check('far pilots come by roster', [9, 10, 11].every((n) => middle.others.get(idOf(n))?.live === false));
check('the far pair see each other live', fakes[9].peers.others.get(idOf(10))?.live === true);

const seen = middle.others.get(first.peers.id)!.sample(performance.now());
check('a live pose is where it should be', Math.abs(across(seen.x, first.at.x, WORLD)) < 40 && Math.abs(seen.bank + 0.2) < 0.001 && seen.alt === 60, { seen, real: first.at });
const far = middle.others.get(idOf(9))!.sample(performance.now());
check('a roster pose is near where it should be', Math.abs(across(far.x, fakes[9].at.x, WORLD)) < 150, { far, real: fakes[9].at });

// Traffic over five seconds.
const before = fakes.map(({ peers }) => ({ ...peers.traffic }));
await wait(5_000);
for (const [n, label] of [[4, 'near eight others'], [9, 'near one'], [11, 'near nobody']] as const) {
  const now = fakes[n].peers.traffic;
  const rate = (field: keyof typeof now) => ((now[field] - before[n][field]) / 5).toFixed(1);
  console.log(`     ${label}: up ${rate('sent')} msg/s ${rate('sentBytes')} B/s, down ${rate('received')} msg/s ${rate('receivedBytes')} B/s`);
}
const upRate = (fakes[4].peers.traffic.sent - before[4].sent) / 5;
check('at most 8 poses a second', upRate <= 8.4 && upRate > 6, upRate);
check('few when nobody is near', fakes[11].peers.traffic.sent - before[11].sent <= 3);

first.peers.rename('  New\u202E  <b>Name</b> that goes on and on ');
first.peers.relook('red-2');
check('rename and new look', await until(() => {
  const peer = middle.others.get(first.peers.id);
  return peer?.name === cleanName('  New\u202E  <b>Name</b> that goes on and on ') && peer.look === 'red-2';
}), middle.others.get(first.peers.id)?.name);

// Words: to everybody, the one who says them too, until it is too much.
const heard = (peers: Peers) => peers.said.at(-1);
check('a word is said', await second.peers.say(' Hello,\n <b>sky</b> ') === 'said');
check('and heard by all, as it was written', await until(() => fakes.every(({ peers }) => heard(peers)?.text === 'Hello, <b>sky</b>' && heard(peers)?.id === second.peers.id && heard(peers)?.name === 'Fake 1' && heard(peers)?.look === 'look.1')), fakes.map((f) => heard(f.peers)));
check('not twice in a row', await second.peers.say('Hello, <b>sky</b>') === 'hushed');
check('an empty one goes nowhere', await second.peers.say(' \n ') === 'lost');
const many = await Promise.all([...Array(7).keys()].map((i) => fakes[5].peers.say(`One, two, ${i}`)));
check('nor too many from one address', many.filter((how) => how === 'said').length === 4 && many.at(-1) === 'hushed', many);

const [, , , gone] = fakes;
gone.home = true;
gone.peers.home();
check('one in the hangar has no place in the sky', await until(() => fakes.every(({ peers }) => peers === gone.peers || (!peers.others.has(gone.peers.id) && peers.pilots.has(gone.peers.id)))));
gone.home = false;
check('and has it again in flight', await until(() => middle.others.has(gone.peers.id)));

for (const fake of fakes) fake.still = true;
await wait(1_000);
const quiet = fakes[4].peers.traffic.sent;
await wait(3_000);
check('still pilots say nothing', fakes[4].peers.traffic.sent - quiet <= 1, fakes[4].peers.traffic.sent - quiet);
const at = second.at;
const stopped = middle.others.get(second.peers.id)!.sample(performance.now());
check('a stopped pilot rests in place', Math.abs(across(stopped.x, at.x, WORLD)) < 0.05, { stopped, at });
for (const fake of fakes) fake.still = false;

// Raw sockets that misbehave.
async function raw(n: number, messages: (string | Uint8Array<ArrayBuffer>)[]): Promise<number> {
  const socket = new WebSocket(`${url}/sky?key=${key(n)}&name=Bad&look=${encodeURIComponent('<script>')}`);
  let code = 0;
  socket.onclose = (event) => (code = event.code);
  await until(() => socket.readyState === WebSocket.OPEN);
  for (const message of messages) socket.send(message);
  await until(() => code !== 0, 1_500);
  const open = code === 0;
  socket.close();
  return open ? 0 : code;
}
const high = new Uint8Array(25);
new DataView(high.buffer).setInt32(12, 2 ** 31 - 1);
let placed = 0;
const watch = middle.onChange(() => (placed += [...middle.others.values()].filter((peer) => peer.name === 'Bad').length));
check('a few bad messages are ignored', (await raw(100, ['{', '[]', '{"t":"me","name":5}', new Uint8Array(24), high])) === 0 && placed === 0, placed);
check('so are words that are not', (await raw(105, ['{"t":"say"}', '{"t":"say","text":["x"]}', '{"t":"say","text":"\\u200b"}', 'null', '5'])) === 0 && !heard(middle)?.text.includes('x'));
check('a good one among them is not', (await raw(104, ['{', new Uint8Array(25)])) === 0 && placed > 0);
check('many bad messages close the socket', (await raw(101, Array(80).fill('nonsense'))) === 1008);
check('a flood closes the socket', (await raw(102, Array(120).fill(new Uint8Array(25)))) === 1008);
check('a long message closes the socket', (await raw(103, ['x'.repeat(2_000)])) === 1009);
watch();
check('a bad key is refused', (await fetch(`${url.replace(/^ws/, 'http')}/sky?key=x`, { headers: { upgrade: 'websocket' } }).catch(() => ({ ok: false }))).ok === false);
check('the others are still online', fakes.every(({ peers }) => peers.status === 'online'));

const id = second.peers.id;
let left = false;
const undo = middle.onChange(() => (left ||= !middle.others.has(id)));
second.peers.close();
check('a pilot leaves', await until(() => left));
undo();
fakes.splice(1, 1);
const back = join(1, at.x);
check('a reload is the same pilot', await until(() => back.peers.id === id && middle.others.has(id)), [back.peers.id, id]);
check('who arrives is told the last words', back.peers.said.some((word) => word.text === 'Hello, <b>sky</b>' && performance.now() - word.at > 5_000), back.peers.said);
const usurper = join(1, at.x);
check('a second page with the same key takes the place', await until(() => usurper.peers.id === id));
check('and the first comes back as somebody else', await until(() => back.peers.status === 'online' && back.peers.id !== id));

const count = await (await fetch(`${url.replace(/^ws/, 'http')}/count`)).json() as { online: number };
check('/count', count.online >= 13, count);

clearInterval(clock);
for (const { peers } of fakes) peers.close();
const nobody = createPeers({ url: 'ws://localhost:9', name: 'Nobody', look: 'x', key: key(200) });
check('an absent relay is only away', await until(() => nobody.status === 'away'));
nobody.close();
console.log(failed === 0 ? 'all good' : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
