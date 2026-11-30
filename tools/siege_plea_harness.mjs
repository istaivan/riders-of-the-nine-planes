import { selfCheck, HAVE, FIZZLE, GRACE, BEAM_DARK } from '../live/src/portals.js';

const problems = selfCheck();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`PORTAL OK have ${HAVE} causes ${FIZZLE.length} grace ${GRACE} beam ${BEAM_DARK}`);
