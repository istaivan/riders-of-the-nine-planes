// tools/v1183_harness.mjs
// V1183_LEAVE_WINDOW — the Windows saddle can close itself.
// The pad work from the same sitting stays: one scheme, three families.
//
//   node --import ./tools/register_hooks.mjs tools/v1183_harness.mjs
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

const require = createRequire(import.meta.url);
const SCR = await import('../live/src/screens.js');
const MOB = await import('../live/src/mobile.js');
const { Game } = await import('../live/src/game.js');
const steam = require('../desktop/steam_input.js');

// V1184 — a later version is still at or past this one (the 11.82 harness reads it the same way)
const [maj83, min83] = String(SCR.VERSION).split('.').map((n) => Number(n));
check(maj83 > 11 || (maj83 === 11 && min83 >= 83), '1 the version is 11.83 or later');

const padProblems = MOB.selfCheck();
check(padProblems.length === 0, '2 the pad selfCheck is quiet' + (padProblems.length ? ': ' + padProblems.join('; ') : ''));
check(MOB.FACE.tavern === 'T', '3 the tavern key stays T');

const steamProblems = steam.selfCheck();
check(steamProblems.length === 0, '4 Steam Input selfCheck is quiet' + (steamProblems.length ? ': ' + steamProblems.join('; ') : ''));
check(steam.readAppId() === 5538240, '5 the AppID read is 5538240');

const gameSrc = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
const mainSrc = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8');
const preloadSrc = readFileSync(new URL('../desktop/preload.js', import.meta.url), 'utf8');
const quietAt = gameSrc.indexOf("fileCustomsWrit('quiet')");
const leaveAt = gameSrc.indexOf("this.windowsCanQuit() && (k === 'q' || k === 'Q')");
check(quietAt > 0 && leaveAt > quietAt, '6 a Quiet War writ still owns Q before the window closes');
check(/this\.beginMenuHits\(\);\s*this\.drawLeaveControl\(\);/.test(gameSrc), '7 the title registers the exit after the hit clear');
check(gameSrc.includes("h.key === 'quit'"), '8 pause keeps the exit click');
check(mainSrc.includes("ipcMain.handle('dps-quit'"), '9 the main process has dps-quit');
check(!/handle\('dps-quit'[\s\S]{0,180}flushed\s*=\s*true/.test(mainSrc), '10 dps-quit does not skip the save');
check(preloadSrc.includes("invoke('dps-quit')"), '11 the preload can quit');

const browser = Object.create(Game.prototype);
browser._leaveArm = false;
browser._leaveSent = false;
browser.pauseIdx = 0;
delete window.dpsDesktop;
check(browser.windowsCanQuit() === false, '12 a browser saddle cannot quit');
check(browser.armLeaveWindow() === false && browser._leaveArm !== true, '13 a browser press does not arm a close');

window.dpsDesktop = { quit() { window.__left = (window.__left | 0) + 1; } };
const saddle = Object.create(Game.prototype);
saddle._leaveArm = false;
saddle._leaveSent = false;
saddle.pauseIdx = 9;
check(saddle.windowsCanQuit() === true, '14 the Windows saddle can quit');
check(saddle.armLeaveWindow() === true && saddle._leaveArm === true && saddle.pauseIdx === 0, '15 the first press arms and drops an end-run');
check((window.__left | 0) === 0, '16 the first press does not close');
check(saddle.armLeaveWindow() === true && (window.__left | 0) === 1 && saddle._leaveArm === false, '17 the second press closes once');
check(saddle.armLeaveWindow() === true && (window.__left | 0) === 1, '18 a third press does not close again while the first close stands');

const stray = Object.create(Game.prototype);
stray._leaveArm = true;
stray._leaveSent = false;
stray.pauseIdx = 0;
window.__left = 0;
window.dpsDesktop = { quit() { window.__left += 1; } };
check(stray.windowsCanQuit() === true, '19 a fresh saddle can still quit');
stray._leaveArm = false;
check(stray.armLeaveWindow() === true && (window.__left | 0) === 0, '20 an unrelated key would have dropped the arm; a new first press only arms');

console.log(problems.length ? `V1183 FAIL ${problems.length}` : 'V1183 OK');
if (problems.length) process.exit(1);
