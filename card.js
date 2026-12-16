// Result card: an image of the model you picked, made in the browser to save or post.
// The job and the answers are never drawn on it. pickText() has no page access (see test/card.test.mjs).

const joinNames = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1));

function pickText({ winner, others, blind }) {
  const first = blind ? `I picked ${winner} without seeing its name.` : `I picked ${winner} on AgenFork.`;
  const end = 'https://www.agenfork.com';
  const full = [first, others.length && `Also in the running: ${joinNames(others)}.`, end].filter(Boolean).join('\n\n');
  return full.length <= 270 ? full : first.slice(0, 200) + '\n\n' + end;
}

function wrapWords(ctx, text, width) {
  const lines = [];
  for (const word of text.split(' ')) {
    const next = lines.length ? lines.at(-1) + ' ' + word : word;
    if (lines.length && ctx.measureText(next).width <= width) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

// One bundle of lines per model. They all meet on the right, and the picked one is lit.
function drawStrands(ctx, count, lit) {
  const X = 930, W = 1600 - X, END = 450;
  const order = [...Array(count).keys()].filter((i) => i !== lit).concat(lit);
  for (const i of order) {
    const on = i === lit, y0 = END + (i - (count - 1) / 2) * 165, lift = i < count / 2 ? -60 : 60;
    ctx.shadowColor = '#FF5B1F';
    ctx.shadowBlur = on ? 16 : 0;
    for (let k = 0; k < 15; k++) {
      const spread = (k - 7) * 4.2, lead = Math.abs(k - 7) * 9;
      ctx.beginPath();
      for (let s = 0; s <= 70; s++) {
        const t = s / 70, ease = t * t * (3 - 2 * t), wave = Math.sin(Math.PI * t);
        ctx.lineTo(X + lead * (1 - t) + (W + 6) * t, y0 + (END - y0) * ease + wave * (lift + spread) + spread * 0.12);
      }
      ctx.strokeStyle = on ? (k % 3 ? '#FF6A1F' : '#FFC26B') : '#4A2A1C';
      ctx.lineWidth = on ? 2 : 1.4;
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
}

async function drawCard(canvas, { winner, others, agent, blind, lit, count }) {
  const font = (weight, size) => `${weight} ${size}px Geist, system-ui, sans-serif`;
  await Promise.all([document.fonts.load(font(500, 100)), document.fonts.load(font(600, 32))]).catch(() => {});
  const ctx = canvas.getContext('2d');
  canvas.width = 1600;
  canvas.height = 900;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1600, 900);
  drawStrands(ctx, count, lit);

  const write = (text, y, color) => { ctx.fillStyle = color; ctx.fillText(text, 90, y); };
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '-2px';
  ctx.font = font(500, 62);
  write(blind ? 'I picked it blind.' : 'My pick.', 140, '#F8EAE2');

  let size = 138, lines;
  ctx.letterSpacing = '-5px';
  do {
    size -= 6;
    ctx.font = font(500, size);
    lines = wrapWords(ctx, winner, 800);
  } while (size > 54 && (lines.length > 2 || lines.some((l) => ctx.measureText(l).width > 800)));
  lines = lines.slice(0, 3);
  let y = 450 - ((lines.length - 1) * size) / 2 + size * 0.2;
  for (const line of lines) { write(line, y, '#FF5B1F'); y += size; }

  ctx.letterSpacing = '-0.6px';
  ctx.font = font(500, 34);
  y += 4;
  if (others.length) for (const line of wrapWords(ctx, 'Over ' + joinNames(others), 760).slice(0, 3)) { write(line, y, '#C2A99D'); y += 46; }
  ctx.font = font(600, 32);
  write('agenfork.com', 834, '#F8EAE2');
  ctx.font = font(500, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#C2A99D';
  ctx.fillText('Agent: ' + agent, 1510, 834);
  ctx.textAlign = 'left';
}
