// ============================================================================
// GREAT GAME CONTRACTS — a patron asks for something on a specific plane.
// Additive. The 4X still ticks without you; this is the loop-closer.
// ============================================================================

import { PG, lore } from './polyglot.js';
import { principalCoat, reasonForArms, chargeTags } from './heraldry.js';

const AGENDAS = ['expand', 'hoard', 'study', 'war', 'keep', 'break'];

export function offerContract(greatGame, planeDef, depth, seed) {
  if (!greatGame || !planeDef) return null;
  const lord = (greatGame.lordFor && greatGame.lordFor(planeDef.id))
    || (greatGame.patron && greatGame.patron())
    || (greatGame.leader && greatGame.leader());
  if (!lord) return null;

  const agendaId = typeof lord.agenda === 'string'
    ? lord.agenda
    : (lord.agenda && lord.agenda.id) || 'expand';
  const agendaIdx = Math.max(0, AGENDAS.indexOf(agendaId));
  const power = lord.power | 0;
  const influence = lord.favour | 0;
  const value = PG.contractValue(power, agendaIdx, depth | 0, influence) | 0;
  const tags = chargeTags(lord.faction && lord.faction.arms);
  const coat = principalCoat(lord.faction && lord.faction.arms);
  const charge = coat && coat.chargeName;
  const goal = agendaIdx === 3 ? 'warden'
    : agendaIdx === 5 ? 'stanchion'
    : (agendaIdx === 2 || tags.indexOf('bureau') >= 0) && ((depth | 0) % 3 === 1) ? 'jest'
    : 'clear';
  const ruler = lord.faction && lord.faction.ruler && lord.faction.ruler.fullName
    ? lord.faction.ruler.fullName()
    : lord.name;

  let text;
  if (goal === 'jest') {
    text = charge
      ? `File the joke under ${charge}. The Surveyor will not look up.`
      : 'File the joke on this landing. The Surveyor will not look up.';
  } else if (charge) {
    const why = lord.faction ? reasonForArms(lord.faction) : '';
    text = goal === 'warden'
      ? `Fell the warden. Ride as if you bore ${charge}. ${why}`
      : goal === 'stanchion'
        ? `Loosen the stanchion. The hall files it against ${charge}. ${why}`
        : `Clear this plane under ${charge}. ${why}`;
  } else {
    text = lore(seed >>> 0, 5);
  }

  return {
    lordName: ruler || lord.name || 'a house',
    house: lord.name || 'a house',
    lord,
    planeId: planeDef.id,
    planeName: planeDef.name,
    goal,
    value,
    text,
    open: true,
  };
}

export function resolveContract(contract, event) {
  if (!contract || !contract.open) return null;
  const ok = (contract.goal === 'warden' && event === 'warden')
    || (contract.goal === 'stanchion' && (event === 'stanchion' || event === 'warden'))
    || (contract.goal === 'jest' && event === 'jest')
    || (contract.goal === 'clear' && (event === 'clear' || event === 'warden'));
  if (!ok) return null;
  contract.open = false;
  contract.done = true;
  return contract.value | 0;
}

export function dispatchLine(seed) {
  return lore(seed >>> 0, 3);
}
