// Procedural fish portraits. Every species is drawn from its silhouette,
// fins and markings so a Sun Perch never reads as a Moon Koi, at log-icon
// size or leaping full-frame on the end of the line.
// Fish face right, centred on (x, y), `len` pixels nose to tail tip.

const BODY = {
  perch:   { depth: 0.52, back: '#e8862e', belly: '#ffd98a', fin: '#c25e1e', tail: 'fork' },
  trout:   { depth: 0.30, back: '#5d7d6a', belly: '#e8e4d2', fin: '#47624f', tail: 'fork' },
  catfish: { depth: 0.34, back: '#4a3a2e', belly: '#8a7460', fin: '#38291f', tail: 'round' },
  pike:    { depth: 0.22, back: '#4d7d3a', belly: '#d8e6b8', fin: '#3a6128', tail: 'fork' },
  bass:    { depth: 0.40, back: '#5d7038', belly: '#e6e8c8', fin: '#43531f', tail: 'round' },
  koi:     { depth: 0.33, back: '#f4efe4', belly: '#fffaf0', fin: '#f0d8c8', tail: 'flow' },
  carp:    { depth: 0.46, back: '#e8a81c', belly: '#ffe9a8', fin: '#c47f10', tail: 'fork' },
};

function bodyPath(ctx, len, depth, snout) {
  const h = len * depth;
  const nose = len * 0.5;
  const tailBase = -len * 0.34;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(nose - len * snout, -h * 0.52, len * 0.05, -h * 0.58, tailBase, -h * 0.16);
  ctx.lineTo(tailBase, h * 0.16);
  ctx.bezierCurveTo(len * 0.05, h * 0.58, nose - len * snout, h * 0.5, nose, 0);
  ctx.closePath();
}

function tailFin(ctx, len, depth, kind, color, wag) {
  const h = len * depth;
  const bx = -len * 0.34;
  const sway = Math.sin(wag) * len * 0.03;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx, -h * 0.14);
  if (kind === 'flow') {
    ctx.bezierCurveTo(-len * 0.58, -h * 0.62 + sway, -len * 0.7, -h * 0.16 + sway, -len * 0.6, sway);
    ctx.bezierCurveTo(-len * 0.7, h * 0.2 + sway, -len * 0.56, h * 0.66 + sway, bx, h * 0.14);
  } else if (kind === 'round') {
    ctx.bezierCurveTo(-len * 0.58, -h * 0.55 + sway, -len * 0.6, h * 0.55 + sway, bx, h * 0.14);
  } else {
    ctx.lineTo(-len * 0.56, -h * 0.62 + sway);
    ctx.lineTo(-len * 0.47, sway);
    ctx.lineTo(-len * 0.56, h * 0.62 + sway);
    ctx.lineTo(bx, h * 0.14);
  }
  ctx.closePath();
  ctx.fill();
}

function markings(ctx, id, len, depth) {
  const h = len * depth;
  ctx.save();
  bodyPath(ctx, len, depth, id === 'pike' ? 0.34 : 0.2);
  ctx.clip();
  if (id === 'perch') {
    ctx.fillStyle = 'rgba(146,64,16,0.55)';
    for (let i = 0; i < 5; i++) {
      const x = len * 0.28 - i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.55, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'trout') {
    ctx.fillStyle = 'rgba(232,120,140,0.75)';
    ctx.fillRect(-len * 0.34, -h * 0.1, len * 0.8, h * 0.2);
    ctx.fillStyle = 'rgba(40,50,40,0.7)';
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.3 + ((i * 37) % 70) / 100 * len;
      const y = -h * 0.42 + ((i * 53) % 80) / 100 * h;
      ctx.beginPath(); ctx.arc(x, y, len * 0.012 + 1, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === 'pike') {
    ctx.fillStyle = 'rgba(230,240,190,0.8)';
    for (let i = 0; i < 18; i++) {
      const x = -len * 0.3 + ((i * 41) % 72) / 100 * len;
      const y = -h * 0.35 + ((i * 29) % 70) / 100 * h;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.03, h * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === 'bass') {
    ctx.fillStyle = 'rgba(38,48,20,0.75)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, -h * 0.06);
    ctx.quadraticCurveTo(0, h * 0.06, len * 0.42, -h * 0.02);
    ctx.lineTo(len * 0.42, h * 0.12);
    ctx.quadraticCurveTo(0, h * 0.2, -len * 0.34, h * 0.1);
    ctx.closePath(); ctx.fill();
  } else if (id === 'koi') {
    ctx.fillStyle = '#d63a2e';
    const patches = [[0.3, -0.18, 0.13], [0.02, 0.14, 0.16], [-0.24, -0.12, 0.11], [0.16, 0.3, 0.08]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h, pr * len, pr * h * 1.15, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'carp') {
    ctx.strokeStyle = 'rgba(160,96,8,0.55)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -len * 0.28 + col * len * 0.11 + (row % 2) * len * 0.05;
        const y = -h * 0.34 + row * h * 0.22;
        ctx.beginPath();
        ctx.arc(x, y, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (id === 'catfish') {
    ctx.fillStyle = 'rgba(30,22,16,0.35)';
    for (let i = 0; i < 12; i++) {
      const x = -len * 0.28 + ((i * 43) % 66) / 100 * len;
      const y = -h * 0.3 + ((i * 31) % 60) / 100 * h;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.05, h * 0.12, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // wet sheen along the back
  const sheen = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.1);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len * 0.4, -h * 0.6, len * 0.95, h * 0.7);
  ctx.restore();
}

function drawTrash(ctx, id, len, silhouette) {
  if (id === 'boot') {
    ctx.fillStyle = silhouette || '#5a4632';
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -len * 0.42);
    ctx.lineTo(len * 0.08, -len * 0.42);
    ctx.lineTo(len * 0.08, len * 0.08);
    ctx.quadraticCurveTo(len * 0.42, len * 0.14, len * 0.44, len * 0.3);
    ctx.lineTo(len * 0.44, len * 0.42);
    ctx.lineTo(-len * 0.18, len * 0.42);
    ctx.closePath(); ctx.fill();
    if (silhouette) return;
    ctx.fillStyle = '#3d2f21';
    ctx.fillRect(-len * 0.2, len * 0.34, len * 0.66, len * 0.1);
    ctx.fillStyle = '#7a6248';
    ctx.fillRect(-len * 0.2, -len * 0.46, len * 0.3, len * 0.09);
  } else if (silhouette) {
    ctx.fillStyle = silhouette;
    ctx.fillRect(-len * 0.2, -len * 0.34, len * 0.4, len * 0.68);
  } else {
    const g = ctx.createLinearGradient(-len * 0.2, 0, len * 0.2, 0);
    g.addColorStop(0, '#8a939c'); g.addColorStop(0.5, '#d4dbe0'); g.addColorStop(1, '#7c868f');
    ctx.fillStyle = g;
    ctx.fillRect(-len * 0.2, -len * 0.34, len * 0.4, len * 0.68);
    ctx.fillStyle = '#b8452e';
    ctx.fillRect(-len * 0.2, -len * 0.12, len * 0.4, len * 0.26);
    ctx.strokeStyle = 'rgba(60,66,72,0.8)';
    ctx.lineWidth = Math.max(1, len * 0.02);
    ctx.strokeRect(-len * 0.2, -len * 0.34, len * 0.4, len * 0.68);
  }
}

// opts: { flip, wag (radians of tail sway), shadow (css colour or null), alpha }
export function drawFish(ctx, id, x, y, len, angle, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const wag = opts.wag || 0;

  if (id === 'boot' || id === 'can') {
    drawTrash(ctx, id, len, opts.shadow || null);
    ctx.restore();
    return;
  }

  const spec = BODY[id] || BODY.perch;
  const depth = spec.depth;
  const h = len * depth;
  const snout = id === 'pike' ? 0.34 : id === 'catfish' ? 0.26 : 0.2;

  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    tailFin(ctx, len, depth, spec.tail, opts.shadow, wag);
    bodyPath(ctx, len, depth, snout);
    ctx.fill();
    ctx.restore();
    return;
  }

  // flowing / forked tail first, then dorsal fin behind the body
  tailFin(ctx, len, depth, spec.tail, spec.fin, wag);
  ctx.fillStyle = spec.fin;
  ctx.beginPath();
  if (id === 'perch') {
    // spiny dorsal: a comb of triangles
    const baseY = -h * 0.42;
    ctx.moveTo(len * 0.3, baseY);
    for (let i = 0; i < 7; i++) {
      const x0 = len * 0.3 - i * len * 0.085;
      ctx.lineTo(x0 - len * 0.04, baseY - h * (0.34 - i * 0.025));
      ctx.lineTo(x0 - len * 0.085, baseY - h * 0.04);
    }
    ctx.closePath();
  } else if (id === 'koi') {
    ctx.moveTo(len * 0.22, -h * 0.44);
    ctx.bezierCurveTo(-len * 0.05, -h * 0.95, -len * 0.3, -h * 0.7, -len * 0.3, -h * 0.2);
    ctx.bezierCurveTo(-len * 0.1, -h * 0.42, len * 0.08, -h * 0.4, len * 0.22, -h * 0.44);
    ctx.closePath();
  } else {
    ctx.moveTo(len * 0.18, -h * 0.46);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.85, -len * 0.24, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.44, len * 0.18, -h * 0.46);
    ctx.closePath();
  }
  ctx.globalAlpha *= id === 'koi' ? 0.75 : 0.95;
  ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

  // body with a back-to-belly gradient
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, spec.back);
  grad.addColorStop(0.55, spec.back);
  grad.addColorStop(1, spec.belly);
  bodyPath(ctx, len, depth, snout);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,30,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.006);
  ctx.stroke();

  markings(ctx, id, len, depth);

  // pectoral fin, flowing for the koi
  ctx.fillStyle = spec.fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  if (id === 'koi') {
    ctx.moveTo(len * 0.24, h * 0.18);
    ctx.bezierCurveTo(len * 0.05, h * 0.75, -len * 0.18, h * 0.85, -len * 0.26, h * 0.6);
    ctx.bezierCurveTo(-len * 0.05, h * 0.42, len * 0.1, h * 0.3, len * 0.24, h * 0.18);
  } else {
    ctx.moveTo(len * 0.26, h * 0.12);
    ctx.quadraticCurveTo(len * 0.08, h * 0.55, -len * 0.04, h * 0.5);
    ctx.quadraticCurveTo(len * 0.08, h * 0.2, len * 0.26, h * 0.12);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

  // gill curve and eye
  ctx.strokeStyle = 'rgba(20,24,30,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.008);
  ctx.beginPath();
  ctx.arc(len * 0.34, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  const eyeR = Math.max(1.6, len * 0.028);
  ctx.fillStyle = '#14181e';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.14, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(len * 0.38 + eyeR * 0.35, -h * 0.14 - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2); ctx.fill();

  // mouth; the bass gapes, the pike shows teeth
  ctx.strokeStyle = 'rgba(20,24,30,0.65)';
  ctx.lineWidth = Math.max(1.2, len * 0.01);
  ctx.beginPath();
  if (id === 'bass') {
    ctx.arc(len * 0.42, h * 0.08, h * 0.2, -0.5, 1.5);
  } else {
    ctx.moveTo(len * 0.5, h * 0.02);
    ctx.quadraticCurveTo(len * 0.42, h * 0.1, len * 0.36, h * 0.06);
  }
  ctx.stroke();
  if (id === 'pike' && len > 60) {
    ctx.fillStyle = '#f4f6ee';
    for (let i = 0; i < 5; i++) {
      const tx = len * 0.5 - i * len * 0.045;
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.03);
      ctx.lineTo(tx - len * 0.012, h * 0.14);
      ctx.lineTo(tx - len * 0.026, h * 0.03);
      ctx.closePath(); ctx.fill();
    }
  }
  // barbels for catfish, whiskers for koi
  if (id === 'catfish' || id === 'koi') {
    ctx.strokeStyle = id === 'catfish' ? 'rgba(30,22,16,0.85)' : 'rgba(120,90,70,0.8)';
    ctx.lineWidth = Math.max(1.2, len * 0.009);
    const reach = id === 'catfish' ? 0.34 : 0.16;
    for (const s of [1, -0.4]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, h * 0.05);
      ctx.quadraticCurveTo(len * (0.47 + reach * 0.6), h * 0.05 + s * h * 0.3, len * (0.47 + reach), h * 0.05 + s * h * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}
