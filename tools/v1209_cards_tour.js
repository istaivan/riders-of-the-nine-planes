// tools/v1209_cards_tour.js - V1209_MOUNT_CARDS browser proof. A scene script for desktop/main.js's RNP_SHOTS_SCRIPT:
//   set RNP_SHOTS=_out\v1209\cards && set RNP_SHOTS_SCRIPT=tools\v1209_cards_tour.js && node node_modules\electron\cli.js . --mute-audio
// Stills: the title shuffle (24 slots, mountArt through getImg), then one 4x3 contact sheet per silhouette class of the
// painted cards for mounts WITHOUT a bespoke portrait, drawn straight onto the game canvas. The still's name carries its
// status: BLANK- when a card resolved to no canvas, SHARED- when two carded mounts resolved to the same art path.
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS } = await import('./src/data.js');
  const ARC = await import('./src/arcscenes.js');
  const MC = await import('./src/mountcards.js');
  const steps = [];
  const carded = MC.cardedMounts(MOUNTS);
  // 1. the title as the player sees it (its own shuffle)
  steps.push({ wait: 900, run: () => {
    const paths = (g.titleMounts || []).map((m) => g.mountArt(m));
    const distinct = new Set(paths).size;
    const blank = paths.filter((p) => !g.getImg(p)).length;
    return `${blank ? 'BLANK-' : ''}${distinct < paths.length ? 'SHARED-' : ''}title-${paths.length}slots-${distinct}distinct`;
  } });
  // 2. a contact sheet per class
  for (const cls of ARC.CLASSES) {
    const ms = carded.filter((m) => ARC.classOf(m) === cls).slice(0, 12);
    if (!ms.length) continue;
    steps.push({ wait: 320, run: () => {
      if (!g.__origRender) g.__origRender = g.render;
      const sheet = () => {
      const dpr = window.devicePixelRatio || 1; const ctx = g.ctx, W = g.canvas.width / dpr, H = g.canvas.height / dpr;
      ctx.save(); ctx.fillStyle = '#14101a'; ctx.fillRect(0, 0, W, H);
      const cols = 4, rows = 3, cw = W / cols, ch = H / rows;
      let blank = 0; const seen = new Set();
      ms.forEach((m, i) => {
        const p = g.mountArt(m); seen.add(p);
        const img = g.getImg(p);
        if (!img) { blank++; return; }
        const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
        g.drawContain(img, x + 8, y + 8, cw - 16, ch - 16);
      });
      ctx.restore();
      return { blank, seen };
      };
      const { blank, seen } = sheet();
      g.render = function () { g.__origRender.call(this); sheet(); };   // the sheet rides every frame until the next step
      return `${blank ? 'BLANK-' : ''}${seen.size < ms.length ? 'SHARED-' : ''}cards-${cls}-${ms.length}of${carded.filter((m) => ARC.classOf(m) === cls).length}`;
    } });
  }
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
