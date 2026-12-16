// The names the player is shown for the game's own creations, in one place: a rename is a change of one line here.
// Everything that shows one of these reads it from here (SPELLS[i].name, BOSSES[id].name, his bar, his words, the
// credits). Ids, file names, stat keys, addresses and kept keys never do: they stay 'mahoraga', 'time', 'domain', 'shrine', 'rose'.
const GENERAL = 'Varuun', EPITHET = 'the Wheel General';

export const NAMES = {
  /** The summoned general (mahoraga.js): his name, what he is called after it, the two together where a title is shown, and the line that calls him. */
  mahoraga: { name: GENERAL, epithet: EPITHET, title: `${GENERAL}, ${EPITHET}`, call: 'I call the wheel.' },
  /** The sun that walks (sun.js, hyperion.js): his name, and what he is called after it. */
  hyperion: { name: 'Hyperion', epithet: 'the Sun That Walks' },
  /** blendi's night that walks after the day (night-boss.js, erebus.js, erebus-meadow.js): his name, and what he is called after it. */
  erebus: { name: 'Erebus', epithet: 'the Night That Follows' },
  /** Time, stopped (time.js, stand.js). */
  time: { name: 'Time Stop' },
  /** The black barrier (domain.js), and its short form on the small chips. */
  domain: { name: 'The Abyss', short: 'Abyss' },
  /** The dome of cuts (shrine.js), and its short form on the small chips. */
  shrine: { name: 'Thousand Cuts', short: 'Cuts' },
  /** The frozen garden (rose.js): the whole of it, and what its first half is called; and its short form on the small chips. */
  rose: { name: 'Blue Rose', first: 'Frostbriar', bloom: 'Full Bloom', short: 'Roses' },
};
/** What a barrier spell that shuts a place in is called, as a kind of spell. */
export const DOMAIN = 'Domain';
