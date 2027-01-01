/** Takes the picture, prints the poster, and hands it over. */
import type { Game } from '../game.ts';
import { handheld } from '../plane/touch.ts';
import { calm, h, icon } from './dom.ts';
import { LAYOUTS, print, suggest } from './poster.ts';
import { choice } from './widgets.ts';
import { placeUnder, plain } from './words.ts';

/** A phone has less room to paint in. */
const LONG = handheld ? 1800 : 2400, SHORT = handheld ? 1200 : 1600;
export interface Photo { element: HTMLElement; open: boolean; /** The picture is being taken. */ readonly busy: boolean; take(): Promise<void>; hide(): void; key(e: KeyboardEvent): boolean }

export function createPhoto(game: Game): Photo {
  const { sound } = game, flash = h('div', { class: 'flash' }), poster = h('div', { class: 'print' }), word = h('p', { class: 'word', 'aria-live': 'polite' });
  let pictures: Promise<ImageBitmap>[] = [], sheet = 0 as 0 | 1, layout = 0, title = '', under = '', printed: OffscreenCanvas | null = null, proof: Promise<Blob> | null = null, busy = false, turn = 0;
  const sheets = choice('Sheet', [{ value: 0, label: 'Upright' }, { value: 1, label: 'Wide' }], v => { sound.ui('press'); sheet = v; void run(true); });
  const layouts = choice('Layout', LAYOUTS.map((label, value) => ({ value, label, face: h('i', { class: `mini m${value}` }) })), v => { sound.ui('press'); layout = v; void run(); }, 'minis');
  const save = h('button', { type: 'button', class: 'stamp', onclick: () => void keep() }, icon('save'), handheld ? 'Share' : 'Save'), copy = h('button', { type: 'button', class: 'plain', onclick: () => void lend() }, icon('copy'), 'Copy');
  const element = h('div', { class: 'over photo', hidden: true, onpointerdown: (e: Event) => { if (e.target === element || e.target === poster) api.hide(); } }, poster,
    h('section', { class: 'desk', role: 'dialog', 'aria-label': 'Your poster' }, h('div', { class: 'leaf lined' }, h('h2', {}, 'Your poster'), sheets.element, layouts.element, save, handheld ? null : copy, word, h('button', { type: 'button', class: 'quiet', onclick: () => api.hide() }, 'Fly on'))));

  /** The picture of a sheet, taken when it is first wanted. */
  const shot = (of: 0 | 1): Promise<ImageBitmap> => pictures[of] ??= of ? game.picture(LONG, Math.round(LONG * 0.625)) : game.picture(SHORT, Math.round(SHORT * 1.331));
  async function run(choose = false): Promise<void> {
    const mine = ++turn, picture = await shot(sheet);
    if (mine !== turn) return;
    if (choose) layout = suggest(picture, title);
    sheets.set(sheet); layouts.set(layout); word.textContent = '';
    const made = await print({ picture, title, under, layout }, sheet ? LONG : SHORT, sheet ? SHORT : LONG);
    if (mine !== turn) return;
    printed = made; proof = null;
    // The file is made ahead, once the choice has rested, so that saving is at once.
    setTimeout(() => { if (api.open && printed === made) void file(); }, 1500);
    const view = h('canvas', { role: 'img', 'aria-label': `Poster of ${title}` });
    view.width = made.width; view.height = made.height; view.getContext('2d')!.drawImage(made, 0, 0);
    poster.className = `print ${sheet ? 'wide' : 'upright'}`;
    poster.replaceChildren(view);
  }
  const file = (): Promise<Blob> => proof ??= printed!.convertToBlob({ type: 'image/png' });
  async function keep(): Promise<void> {
    if (!printed) return;
    const name = `planeteer-${plain(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'poster'}.png`, link = h('a', { download: name });
    word.textContent = 'Printing…';
    const made = await file(), files = [new File([made], name, { type: 'image/png' })];
    // A phone has its own sheet for where a picture goes, its album first.
    if (handheld && navigator.canShare?.({ files })) {
      try { await navigator.share({ files }); word.textContent = ''; return; } catch (error) { if ((error as Error).name === 'AbortError') { word.textContent = ''; return; } }
    }
    link.href = URL.createObjectURL(made); link.click(); sound.ui('press');
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    word.textContent = 'Saved with your downloads.';
  }
  async function lend(): Promise<void> {
    if (!printed) return;
    word.textContent = 'Printing…';
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file() })]); sound.ui('press'); word.textContent = 'Copied. Paste it anywhere.'; }
    catch { word.textContent = 'This browser cannot copy pictures. Save it instead.'; }
  }
  const drop = (): void => { for (const picture of pictures) void picture?.then(p => p.close()); pictures = []; printed = null; proof = null; poster.replaceChildren(); };

  const api: Photo = {
    element: h('div', { class: 'studio' }, flash, element), open: false,
    get busy() { return busy; },
    async take() {
      if (busy || api.open) return;
      busy = true;
      sound.ui('shutter');
      if (!calm()) flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      const { flight, atlas, landmarks } = game, place = placeUnder(atlas, landmarks, flight.x, flight.z);
      title = place?.title ?? 'The open sea'; under = place?.under ?? '';
      try {
        await run(true);
        api.open = true; element.hidden = false; void element.offsetWidth; element.classList.add('shown'); save.focus({ preventScroll: true });
        // The other sheet is taken behind this one, where its hitch is not seen.
        setTimeout(() => { if (api.open) void shot(sheet ? 0 : 1); }, 700);
      } finally { busy = false; }
    },
    hide() {
      if (!api.open) return;
      api.open = false; sound.ui('close'); element.classList.remove('shown'); (document.activeElement as HTMLElement | null)?.blur();
      setTimeout(() => { if (!api.open) { element.hidden = true; drop(); } }, 260);
    },
    key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); void lend(); return true; }
      return false;
    },
  };
  return api;
}
