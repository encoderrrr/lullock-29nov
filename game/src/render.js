// Everything Lullock shows, drawn in code on one canvas: a dusk sky that deepens into
// night as the pieces settle, stars that wake one by one, a wooden ring of eight pieces
// around a quiet moon, and at the end a slow breathing circle. No images, no fonts
// fetched anywhere: the art is all geometry and the letters are the system's own serif.
import { BREATH_COUNT, PIECES, RING_CY, RING_INNER, RING_OUTER, SKY_END, SKY_START } from './config.js';
import { breathPhase, progressOf, SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './puzzle.js';

const FULL_CIRCLE = Math.PI * 2;
const WEDGE = FULL_CIRCLE / PIECES;
/** A wedge leaves this much of its 45 degrees open, so the pieces read as pieces. */
const WEDGE_GAP = 0.028;

function mixChannel(start, end, t) {
  return Math.round(start + (end - start) * t);
}

function skyColor(progress) {
  const top = SKY_START.top.map((c, i) => mixChannel(c, SKY_END.top[i], progress));
  const bottom = SKY_START.bottom.map((c, i) => mixChannel(c, SKY_END.bottom[i], progress));
  return { top: `rgb(${top[0]}, ${top[1]}, ${top[2]})`, bottom: `rgb(${bottom[0]}, ${bottom[1]}, ${bottom[2]})` };
}

/** One star, placed by its index so the sky is the same every time. */
function starPosition(index, width, height) {
  const hash = (seed) => {
    const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };
  return { x: hash(1) * width, y: hash(2) * height * 0.62, size: 0.8 + hash(3) * 1.6 };
}

function drawSky(ctx, width, height, progress, settledCount) {
  const sky = skyColor(progress);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Stars wake one by one as pieces settle, and the whole sky's stars deepen with night.
  const starAlpha = 0.15 + 0.85 * progress;
  for (let index = 0; index < 90; index += 1) {
    const star = starPosition(index, width, height);
    const lit = index < settledCount * 9;
    const alpha = lit ? starAlpha : starAlpha * 0.25;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, FULL_CIRCLE);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Low hills, darker than the sky, to rest the ring on.
  ctx.fillStyle = `rgba(18, 22, 40, ${0.55 + 0.4 * progress})`;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.86);
  ctx.quadraticCurveTo(width * 0.3, height * 0.78, width * 0.62, height * 0.85);
  ctx.quadraticCurveTo(width * 0.85, height * 0.9, width, height * 0.84);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

/** A small four-point star, the mark each piece carries and must line up. */
function drawStarMark(ctx, x, y, radius, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const angle = (point * Math.PI) / 4 - Math.PI / 2;
    const r = point % 2 === 0 ? radius : radius * 0.38;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMoon(ctx, cx, cy, radius, progress) {
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 2.4);
  const warmth = Math.round(244 - 40 * progress);
  glow.addColorStop(0, `rgba(${warmth}, 232, 200, ${0.5 - 0.2 * progress})`);
  glow.addColorStop(1, 'rgba(244, 232, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 2.4, cy - radius * 2.4, radius * 4.8, radius * 4.8);
  ctx.fillStyle = `rgb(${warmth}, 232, 200)`;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, FULL_CIRCLE);
  ctx.fill();
  // Two quiet craters, so the moon is a moon and not a lamp.
  ctx.fillStyle = 'rgba(190, 180, 150, 0.5)';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.3, cy - radius * 0.15, radius * 0.16, 0, FULL_CIRCLE);
  ctx.arc(cx + radius * 0.25, cy + radius * 0.3, radius * 0.11, 0, FULL_CIRCLE);
  ctx.fill();
}

function drawRing(ctx, state, cx, cy, size) {
  const inner = size * RING_INNER;
  const outer = size * RING_OUTER;
  const mid = (inner + outer) / 2;

  // The faint guide marks on the rim: where each star belongs — the centre of its wedge.
  for (let index = 0; index < PIECES; index += 1) {
    const angle = (index * WEDGE + WEDGE / 2) - Math.PI / 2;
    const x1 = cx + Math.cos(angle) * (outer + 6);
    const y1 = cy + Math.sin(angle) * (outer + 6);
    const x2 = cx + Math.cos(angle) * (outer + 18);
    const y2 = cy + Math.sin(angle) * (outer + 18);
    ctx.strokeStyle = state.pieces[index].settled ? 'rgba(232, 205, 140, 0.95)' : 'rgba(232, 205, 140, 0.45)';
    ctx.lineWidth = state.pieces[index].settled ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (const piece of state.pieces) {
    const start = (piece.angle * Math.PI) / 180 - Math.PI / 2 + WEDGE_GAP;
    const end = start + WEDGE - WEDGE_GAP * 2;
    const light = 34 + piece.index * 2.2 + (piece.settled ? 10 : 0);
    const sat = piece.settled ? 42 : 34;
    ctx.fillStyle = `hsl(28, ${sat}%, ${light}%)`;
    ctx.beginPath();
    ctx.arc(cx, cy, outer, start, end);
    ctx.arc(cx, cy, inner, end, start, true);
    ctx.closePath();
    ctx.fill();
    // Wood grain: two arcs following the wedge.
    ctx.strokeStyle = 'rgba(60, 40, 22, 0.35)';
    ctx.lineWidth = 1.2;
    for (const fraction of [0.35, 0.68]) {
      const radius = inner + (outer - inner) * fraction;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start + 0.05, end - 0.05);
      ctx.stroke();
    }
    // The piece's star is drawn in a second pass below, so every star stays visible
    // even where one turned wedge lies over another.
    // A settled piece glows softly at its edges.
    if (piece.glow > 0) {
      ctx.save();
      ctx.globalAlpha = piece.glow * 0.5;
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, start, end);
      ctx.arc(cx, cy, inner, end, start, true);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    // The chosen piece wears a soft ring, so the arrow keys have a visible home.
    if (state.selected === piece.index && !piece.settled && state.screen === SCREEN_PLAY) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = '#f4ead2';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, outer + 5, start, end);
      ctx.arc(cx, cy, inner - 5, end, start, true);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Second pass: every piece's star, above all the wedges, so a piece stays findable
  // and clickable even where another turned wedge lies over it.
  for (const piece of state.pieces) {
    const starAngle = (piece.angle * Math.PI) / 180 - Math.PI / 2 + WEDGE / 2;
    const sx = cx + Math.cos(starAngle) * mid;
    const sy = cy + Math.sin(starAngle) * mid;
    drawStarMark(ctx, sx, sy, 9, piece.settled ? '#ffe9b0' : '#e8d9b8', piece.settled ? 1 : 0.85);
  }
}

function drawText(ctx, text, x, y, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBreathing(ctx, state, width, height) {
  const phase = breathPhase(state);
  const size = Math.min(width, height);
  const cx = width / 2;
  const cy = height * 0.44;
  // The circle breathes with the player: out on the in-breath, back on the out-breath.
  const eased = phase.breathingIn
    ? 0.5 - 0.5 * Math.cos(Math.PI * phase.t)
    : 0.5 + 0.5 * Math.cos(Math.PI * phase.t);
  const radius = size * (0.1 + 0.13 * eased);
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 1.6);
  glow.addColorStop(0, 'rgba(190, 210, 255, 0.28)');
  glow.addColorStop(1, 'rgba(190, 210, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 1.6, cy - radius * 1.6, radius * 3.2, radius * 3.2);
  ctx.strokeStyle = 'rgba(220, 228, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, FULL_CIRCLE);
  ctx.stroke();
  const words = phase.breathingIn ? 'breathe in…' : 'breathe out…';
  drawText(ctx, words, cx, cy, 30, '#e8ecff');
  drawText(ctx, `slow breath ${phase.index + 1} of ${BREATH_COUNT}`, cx, cy + radius + 44, 17, '#b9c2dd', 0.9);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, width, height) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const progress = progressOf(state);
      const size = Math.min(width, height);
      const cx = width / 2;
      const cy = height * RING_CY;

      drawSky(ctx, width, height, progress, state.settledCount);

      if (state.screen === SCREEN_BREATH) {
        drawBreathing(ctx, state, width, height);
        drawText(ctx, 'the ring is whole', cx, height * 0.86, 18, '#c9cfE6', 0.85);
        return;
      }
      if (state.screen === SCREEN_NIGHT) {
        drawMoon(ctx, cx, cy, size * 0.09, 1);
        drawRing(ctx, state, cx, cy, size);
        drawText(ctx, 'Good night.', cx, height * 0.16, 40, '#eef1ff');
        drawText(ctx, 'press R to wind down again', cx, height * 0.86, 17, '#b9c2dd', 0.9);
        return;
      }

      drawMoon(ctx, cx, cy, size * 0.085, progress);
      drawRing(ctx, state, cx, cy, size);

      if (state.screen === SCREEN_TITLE) {
        drawText(ctx, 'Lullock', cx, height * 0.075, 54, '#f4ead2');
        drawText(ctx, 'a slow puzzle for winding down', cx, height * 0.075 + 42, 19, '#d8cdb2', 0.95);
        drawText(ctx, 'turn each wooden piece until its star meets the golden mark', cx, height * 0.84, 18, '#e6ddc4', 0.95);
        drawText(ctx, 'drag a piece · or click one and use ← → · press any key to begin', cx, height * 0.84 + 28, 16, '#c9bfa4', 0.85);
      } else {
        const remaining = PIECES - state.settledCount;
        const line = remaining === 0
          ? 'the ring is whole'
          : remaining === 1
            ? 'one piece left to settle'
            : `${remaining} pieces still to settle`;
        drawText(ctx, line, cx, height * 0.1, 20, '#e6ddc4', 0.9);
        drawText(ctx, 'drag a piece to turn it · ← → turns the chosen piece · R starts over', cx, height * 0.92, 15, '#b9b09a', 0.8);
      }
    },
  };
}
