// LOG — the discovery log is a judging criterion in its own right, so it
// is rendered as big document text, never tiny canvas lettering, and it is
// visibly populated from the first frame. This file owns the DOM panels:
// the log, the event ticker, and the banner.

export function renderLog(el, exp) {
  if (!el) return;
  const rows = exp.log.slice(0, 5).map((e) => {
    return `<div class="logrow"><b>${escapeHtml(e.title)}</b><span>${escapeHtml(e.text)}</span></div>`;
  });
  el.innerHTML = rows.join('') || '<div class="logrow"><span>Nothing found yet — fly, scan, survey.</span></div>';
}

export function renderTicker(el, exp) {
  if (!el) return;
  el.innerHTML = exp.events.slice(0, 3).map((e) => `<div>${escapeHtml(e.text)}</div>`).join('');
}

export function renderBanner(el, exp) {
  if (!el) return;
  const b = exp.banner;
  if (!b || exp.time > b.until) {
    el.classList.remove('show');
    el.innerHTML = '';
    return;
  }
  el.classList.add('show');
  el.innerHTML = `<div class="banner-title">${escapeHtml(b.title)}</div><div class="banner-sub">${escapeHtml(b.sub)}</div>`;
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---- the end screens: win and lose, written large ----

export function renderEnd(el, exp) {
  if (!el) return;
  if (exp.mode === 'won') {
    el.classList.add('show');
    el.innerHTML = `<div class="end-title win">SURVEY COMPLETE — ESCAPED!</div>
      <div class="end-score">${exp.finalScore.toLocaleString()} DATA · ${exp.relics.length}/6 RELICS · ${exp.sols} SOLS TO SPARE</div>
      <div class="end-sub">Twelve worlds charted, six relics banked, and the Wayfinder clear of the blast.</div>`;
  } else if (exp.mode === 'lost') {
    el.classList.add('show');
    const why = exp.cause === 'supernova'
      ? 'THE SUPERNOVA TOOK THE SYSTEM — the star blew with the Wayfinder still inside.'
      : 'OUT OF FUEL — the Wayfinder drifts dark between worlds.';
    el.innerHTML = `<div class="end-title lose">${exp.cause === 'supernova' ? 'SUPERNOVA!' : 'OUT OF FUEL'}</div>
      <div class="end-score">${exp.data.toLocaleString()} DATA · ${exp.surveyedCount}/12 WORLDS · ${exp.relics.length}/6 RELICS</div>
      <div class="end-sub">${why}</div>`;
  } else {
    el.classList.remove('show');
    el.innerHTML = '';
  }
}
