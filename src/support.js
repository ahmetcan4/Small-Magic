// The ask for support: the one card that says what a tip is for (a page of the menu, main.js), and the one line under a
// boss beaten that leads to it (boss-ui.js). Never under a duel, where it was too much; at most once a day.
export const SUPPORT_URL = 'https://oddava.gumroad.com/l/tip';
const AT = 'oddava.gumroad.com/l/tip';

// (SUPPORT_URL as a QR code, level M, 29 modules a side; Patch's window opens no tabs, so a phone is the shortest way
// there. Made again whenever the address changes: any QR maker's matrix, a row at a time)
const QR = 'M0 0h7v1h-7zM9 0h2v1h-2zM13 0h3v1h-3zM17 0h3v1h-3zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h1v1h-1zM11 1h1v1h-1zM13 1h5v1h-5zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h2v1h-2zM12 2h2v1h-2zM15 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM12 3h1v1h-1zM14 3h2v1h-2zM17 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM10 4h2v1h-2zM15 4h2v1h-2zM18 4h3v1h-3zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM17 5h2v1h-2zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h3v1h-3zM14 7h1v1h-1zM16 7h1v1h-1zM0 8h1v1h-1zM2 8h5v1h-5zM9 8h3v1h-3zM16 8h2v1h-2zM22 8h5v1h-5zM1 9h1v1h-1zM4 9h2v1h-2zM8 9h1v1h-1zM12 9h4v1h-4zM17 9h4v1h-4zM22 9h3v1h-3zM28 9h1v1h-1zM1 10h3v1h-3zM6 10h2v1h-2zM9 10h2v1h-2zM13 10h5v1h-5zM20 10h1v1h-1zM23 10h2v1h-2zM4 11h1v1h-1zM7 11h1v1h-1zM9 11h1v1h-1zM13 11h1v1h-1zM15 11h1v1h-1zM19 11h4v1h-4zM24 11h2v1h-2zM27 11h1v1h-1zM2 12h2v1h-2zM6 12h2v1h-2zM10 12h1v1h-1zM12 12h1v1h-1zM14 12h2v1h-2zM17 12h1v1h-1zM19 12h1v1h-1zM25 12h2v1h-2zM1 13h2v1h-2zM4 13h1v1h-1zM9 13h1v1h-1zM12 13h1v1h-1zM15 13h10v1h-10zM28 13h1v1h-1zM0 14h3v1h-3zM4 14h1v1h-1zM6 14h1v1h-1zM8 14h3v1h-3zM21 14h1v1h-1zM24 14h3v1h-3zM2 15h1v1h-1zM4 15h1v1h-1zM7 15h5v1h-5zM14 15h1v1h-1zM16 15h1v1h-1zM19 15h1v1h-1zM23 15h2v1h-2zM27 15h1v1h-1zM4 16h1v1h-1zM6 16h2v1h-2zM9 16h1v1h-1zM11 16h1v1h-1zM17 16h2v1h-2zM20 16h2v1h-2zM25 16h2v1h-2zM0 17h3v1h-3zM4 17h1v1h-1zM7 17h2v1h-2zM10 17h6v1h-6zM17 17h8v1h-8zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM3 18h5v1h-5zM10 18h1v1h-1zM12 18h4v1h-4zM17 18h1v1h-1zM20 18h1v1h-1zM22 18h1v1h-1zM24 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM2 19h1v1h-1zM4 19h2v1h-2zM13 19h1v1h-1zM15 19h1v1h-1zM20 19h5v1h-5zM27 19h1v1h-1zM0 20h1v1h-1zM3 20h1v1h-1zM5 20h4v1h-4zM12 20h1v1h-1zM14 20h4v1h-4zM19 20h6v1h-6zM26 20h3v1h-3zM8 21h1v1h-1zM12 21h1v1h-1zM16 21h3v1h-3zM20 21h1v1h-1zM24 21h5v1h-5zM0 22h7v1h-7zM11 22h2v1h-2zM15 22h2v1h-2zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h5v1h-5zM14 23h2v1h-2zM18 23h3v1h-3zM24 23h1v1h-1zM27 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h1v1h-1zM11 24h2v1h-2zM17 24h2v1h-2zM20 24h5v1h-5zM26 24h2v1h-2zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h2v1h-2zM13 25h2v1h-2zM16 25h4v1h-4zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h2v1h-2zM12 26h1v1h-1zM14 26h2v1h-2zM17 26h1v1h-1zM19 26h1v1h-1zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM12 27h1v1h-1zM14 27h3v1h-3zM19 27h2v1h-2zM23 27h1v1h-1zM25 27h1v1h-1zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h1v1h-1zM10 28h3v1h-3zM14 28h4v1h-4zM19 28h1v1h-1zM22 28h2v1h-2zM26 28h1v1h-1z';
// (four modules of plain paper all round, without which a phone does not find it)
const qr = `<svg class="sup-qr" viewBox="-4 -4 37 37" role="img" aria-label="QR code for ${AT}" shape-rendering="crispEdges"><path d="${QR}"/></svg>`;

/** The card. */
export const supportText = () => `<p>hey, i&rsquo;m oddava. i make small magic: eclipse.</p><p>tips go straight toward the ai tools i use to build it and keep updates coming. even $1 helps a ton! i&rsquo;ll add your name to the credits if you want. either way, thanks for playing!</p>${qr}<p class="sup-at"><span class="sup-scan">scan with your phone, or </span>click to copy: <b class="sup-copy" role="button" tabindex="0" title="Copy the link">${AT}</b></p>`;

// Those who tipped and asked to be named (Gumroad's "Name for the credits"), as they wrote it: added by hand with each
// update, as the game cannot ask Gumroad itself. Until there is one, Credits says nothing of them.
export const SUPPORTERS = [];
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
/** Their line in Credits, or nothing. */
export const supportersHtml = () => (SUPPORTERS.length ? `<p><b>Supporters:</b> ${SUPPORTERS.map(esc).join(', ')}. Thank you!</p>` : '');

/** The line under a win; what leads to the card is the page's own button, after it. */
export const ASK = 'gg!! Enjoying it? Drop a tip to support future updates.';
export const SUPPORT = 'Support';

const KEEP = 'small-magic.asked', REST = 30; // (days it is left alone once they have taken the link)
const day = (d = 0) => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) + d;
let next = 0; // (the first day it may be asked again; here too, for a browser that keeps nothing)
const until = (d) => { next = Math.max(next, d); try { localStorage.setItem(KEEP, String(next)); } catch { /* nowhere to keep it */ } };
/** A win is being shown: whether to ask under it. If so, it is not asked again today. */
export function mayAsk() {
  try { next = Math.max(next, Number(localStorage.getItem(KEEP)) || 0); } catch { /* nothing kept */ }
  // (a window too short for one line more is not asked, and not counted as asked)
  if (day() < next || innerHeight < 440) return false;
  until(day(1)); return true;
}
/** The link was taken. */
export const askedEnough = () => until(day(REST));
