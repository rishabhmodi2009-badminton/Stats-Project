const PACKETS = {
  1: [['47 + 38', 85], ['72 − 29', 43], ['7 × 8', 56], ['56 + 27', 83], ['54 ÷ 6', 9], ['91 − 46', 45], ['12 + 25 + 18', 55], ['14 × 6', 84], ['83 − 37', 46], ['96 ÷ 8', 12]],
  2: [['58 + 34', 92], ['83 − 47', 36], ['6 × 9', 54], ['65 + 28', 93], ['56 ÷ 7', 8], ['92 − 57', 35], ['15 + 23 + 17', 55], ['13 × 7', 91], ['74 − 28', 46], ['84 ÷ 7', 12]],
};

const $ = id => document.getElementById(id);
const state = { consent: false, rounds: [], at: 0, started: 0, results: {} };

function show(id) {
  document.querySelectorAll('.step').forEach(s => (s.hidden = s.id !== id));
  window.scrollTo(0, 0);
}

const roll = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294967292); return (a[0] % 6) + 1; };

document.querySelector('[data-try]').addEventListener('click', () => {
  $('consent').hidden = false;
  $('consent').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
document.querySelectorAll('[data-consent]').forEach(b => b.addEventListener('click', () => {
  state.consent = b.dataset.consent === 'yes';
  show('setup');
}));

function spin(el, final) {
  return new Promise(res => {
    let n = 0;
    const t = setInterval(() => {
      el.textContent = n < 10 ? Math.ceil(Math.random() * 6) : final;
      if (n++ >= 10) { clearInterval(t); el.classList.add('landed'); res(); }
    }, 70);
  });
}

$('roll').addEventListener('click', async () => {
  $('roll').disabled = true;
  const a = roll(), b = roll();
  await Promise.all([spin($('die1'), a), spin($('die2'), b)]);
  const musicFirst = a <= 3, packetFirst = b <= 3 ? 1 : 2;
  $('out1').textContent = musicFirst ? 'Music first' : 'Silence first';
  $('out2').textContent = `Packet ${packetFirst} first`;
  state.first = musicFirst ? 'music' : 'none';
  state.packet = packetFirst;
  state.rounds = [
    { music: musicFirst, packet: packetFirst },
    { music: !musicFirst, packet: packetFirst === 1 ? 2 : 1 },
  ];
  $('roll').hidden = true;
  $('toRound').hidden = false;
});

$('toRound').addEventListener('click', () => startRound(0));

$('songOn').addEventListener('change', e => { $('startPacket').disabled = !e.target.checked; });

function startRound(i) {
  state.at = i;
  const r = state.rounds[i];
  $('roundKicker').textContent = `Step 2 of 3 · Round ${i + 1} of 2 · Packet ${r.packet}`;
  $('roundTitle').textContent = r.music ? 'Round with music' : 'Round in silence';
  $('roundLede').textContent = r.music
    ? 'Put your headphones on and start the song. Once it is playing, start the packet. The timer starts when the problems appear.'
    : `${i === 1 ? 'Pause the song. ' : ''}Keep your headphones on with nothing playing. Start the packet when you are ready. The timer starts when the problems appear.`;
  $('music').hidden = !r.music;
  $('startPacket').hidden = false;
  $('startPacket').disabled = r.music && !$('songOn').checked;
  $('packet').hidden = true;
  show('round');
}

$('startPacket').addEventListener('click', () => {
  const r = state.rounds[state.at];
  $('problems').innerHTML = PACKETS[r.packet].map(([q], n) =>
    `<li><label for="a${n}">${q} =</label><input id="a${n}" inputmode="numeric" pattern="-?[0-9]*" aria-label="Answer to problem ${n + 1}"></li>`).join('');
  $('startPacket').hidden = true;
  $('packet').hidden = false;
  $('a0').focus();
  state.started = performance.now();
});

$('problems').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  const next = e.target.closest('li').nextElementSibling;
  if (next) next.querySelector('input').focus();
  else $('packet').requestSubmit();
});

$('packet').addEventListener('submit', e => {
  e.preventDefault();
  const secs = Math.round((performance.now() - state.started) / 100) / 10;
  const r = state.rounds[state.at];
  const correct = PACKETS[r.packet].filter(([, ans], n) => $('a' + n).value.trim() !== '' && Number($('a' + n).value) === ans).length;
  if (r.music) { state.results.tm = secs; state.results.cm = correct; }
  else { state.results.tn = secs; state.results.cn = correct; }
  if (state.at === 0) startRound(1);
  else finish();
});

async function finish() {
  const r = state.results;
  $('r-tm').textContent = r.tm.toFixed(1) + ' s';
  $('r-tn').textContent = r.tn.toFixed(1) + ' s';
  $('r-cm').textContent = r.cm + ' / 10';
  $('r-cn').textContent = r.cn + ' / 10';
  const dt = r.tm - r.tn, dc = r.cm - r.cn;
  const speed = Math.abs(dt) < 0.5 ? 'You took about the same time either way'
    : `You were ${Math.abs(dt).toFixed(1)} s ${dt > 0 ? 'slower' : 'faster'} with music`;
  const acc = dc === 0 ? 'got the same number right' : `got ${Math.abs(dc)} ${dc > 0 ? 'more' : 'fewer'} right`;
  $('yourTake').textContent = `${speed}, and ${acc}.`;
  show('done');

  if (!state.consent) { $('saveMsg').textContent = "You chose not to share, so your results weren't saved. Here's how you did."; return; }
  $('saveMsg').textContent = 'Saving your anonymous results…';
  try {
    const res = await fetch('/api/results', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...r, first: state.first, packet: state.packet }),
    });
    if (!res.ok) throw new Error();
    $('saveMsg').textContent = "Your anonymous results were saved and are now part of the website's data. Here's how you did.";
  } catch {
    $('saveMsg').textContent = "Your results couldn't be saved, but here's how you did.";
  }
}
