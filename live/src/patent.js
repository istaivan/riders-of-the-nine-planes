// ============================================================================
// LETTERS PATENT — the Surveyor speaks like a grant, not a loot toast.
//
// Genuine openings. The Crown Office still uses "To all to whom these
// Presents shall come Greeting." Colonial patents add "and singular."
// Peerage patents add Lords Spiritual and Temporal. Land grants close
// "to have and to hold." The welcome is ours, and it is the joke.
// Twin of go/peerage.go LettersPatent.
// ============================================================================

export const PATENT = [
  {
    id: 'singular',
    open: 'To all and singular to whom these presents shall come, welcome!',
    close: 'Witness ourself. These letters are made patent.',
  },
  {
    id: 'greeting',
    open: 'To all to whom these presents shall come, greeting.',
    close: 'To have and to hold, and the heirs of the body.',
  },
  {
    id: 'letters',
    open: 'To all to whom these letters patent shall come, greeting.',
    close: 'In witness whereof these letters have been made patent.',
  },
  {
    id: 'known',
    open: 'Be it known unto all men by these presents.',
    close: 'Given under the Surveyor\'s hand, and made patent.',
  },
  {
    id: 'knowye',
    open: 'Know ye that of especial grace, certain knowledge and mere motion these presents are made.',
    close: 'Willing and by these presents granting the same.',
  },
  {
    id: 'lords',
    open: 'To all Lords Spiritual and Temporal and all other subjects whatsoever to whom these presents shall come, greeting.',
    close: 'Witness ourself. Let all take due notice.',
  },
  {
    id: 'advance',
    open: 'Now know ye that by these presents we advance, create and prefer.',
    close: 'To have and to hold the said name, state, degree and dignity.',
  },
];

function pickPatent(salt) {
  const i = Math.abs(salt | 0) % PATENT.length;
  return PATENT[i];
}

function ofWhat(kind, subject) {
  const s = String(subject || '').trim();
  if (kind === 'throne') return 'the Imperial Seat of the Known Multiverse is entered';
  if (kind === 'major') return s
    ? `${s} is entered, and the Surveyor will call you a House Major`
    : 'the Surveyor will call you a House Major';
  // v6.67 — THE PLANE ITSELF. A whole plane entered is bigger than a parcel:
  // the stanchion answers to one hall, and the Surveyor says so in the same
  // register as the Seat. A Marcher is a House Major that reaches across.
  if (kind === 'stanchiar') return s
    ? `${s} is entered whole. The stanchion answers to one hall, and it is yours`
    : 'a whole plane is entered. The stanchion answers to you';
  if (kind === 'marcher') return s
    ? `${s} — the Surveyor files a Marcher, holding across the planes`
    : 'the Surveyor files a Marcher, holding across the planes';
  if (kind === 'parcel') return s
    ? `Parcel ${s} is granted, to have and to hold`
    : 'a sitting is granted, to have and to hold';
  if (kind === 'town') return s
    ? `the writ of ${s} is entered`
    : 'a writ is entered';
  return s ? s : 'these presents are entered';
}

/**
 * One line the Surveyor can speak. Twin of go/peerage.go LettersPatent.
 * kind: town | parcel | major | throne
 */
export function lettersPatent(kind, subject, salt) {
  const p = pickPatent(salt);
  const wantLords = kind === 'throne' || kind === 'major';
  const form = wantLords
    ? (PATENT.find((x) => x.id === 'lords') || p)
    : p;
  return `${form.open} ${ofWhat(kind, subject)}. ${form.close}`;
}
