// =====================================================================
//  Escenarios en pixel art detrás de cada pantalla (con animaciones
//  suaves: estrellas, luciérnagas, antorchas...) y efectos de chispas.
//  No hace falta tocar este archivo para cambiar textos ni fotos.
// =====================================================================
'use strict';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const Escena = (() => {
  let cv = null, g = null, w = 0, h = 0, P = 3, nombre = '', fondo = null;
  let actores = [], t = 0, ultimo = 0, rnd = Math.random;
  let colX0 = 0, colW = 0; // la columna del juego, en pixeles de la escena

  function azarFijo(semilla) { let x = (semilla % 2147483646) + 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

  function iniciar(cont) {
    cv = document.createElement('canvas');
    cv.id = 'escena'; cv.className = 'pixelado';
    cont.innerHTML = ''; cont.appendChild(cv);
    g = cv.getContext('2d');
    cv.addEventListener('contextrestored', () => pintar()); // si el navegador borró el lienzo en segundo plano
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); });
    medir();
    let espera = null;
    window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medir(); pintar(); }, 120); });
    requestAnimationFrame(cuadro);
  }
  function medir() {
    const W = window.innerWidth, H = window.innerHeight;
    P = Math.max(3, Math.round(Math.min(W, 480) / 125));
    w = Math.ceil(W / P); h = Math.ceil(H / P);
    cv.width = w; cv.height = h;
    cv.style.width = w * P + 'px'; cv.style.height = h * P + 'px';
    colW = Math.min(w, Math.ceil(480 / P)); colX0 = Math.floor((w - colW) / 2);
  }
  function escenaDe(clase) {
    const c = ` ${clase} `;
    if (c.includes(' inicio ')) return 'noche';
    if (c.includes(' clave ')) return 'tesoro';
    if (c.includes(' mapa ')) return 'reino';
    if (c.includes('nivel-memoria')) return 'bosque';
    if (c.includes('nivel-borrosa')) return 'torre';
    if (c.includes('nivel-ketchup')) return 'atardecer';
    if (c.includes('nivel-cine')) return 'cine';
    if (c.includes('nivel-navidad') || c.includes(' postal ')) return 'invierno';
    if (c.includes('nivel-puzzle')) return 'castillo';
    if (c.includes(' fragmento ')) return 'magia';
    if (c.includes(' carta-pantalla ')) return 'velada';
    if (c.includes(' constelacion ')) return 'cosmos';
    return 'nocheSimple';
  }
  function poner(clase) {
    if (!g) return;
    const n = escenaDe(clase);
    if (n === nombre && n !== 'reino') return;
    nombre = n; pintar();
  }
  function pintar() {
    if (!g) return;
    const f = document.createElement('canvas'); f.width = w; f.height = h;
    const c = f.getContext('2d');
    rnd = azarFijo(1712 + nombre.length * 97);
    actores = [];
    try { (ESCENAS[nombre] || ESCENAS.nocheSimple)(c); } catch (e) { console.warn('Escena', nombre, e); }
    fondo = f;
    g.drawImage(fondo, 0, 0);
    for (const a of actores) a(g, t, 0);
  }
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    if (ultimo && ahora - ultimo < 50) return; // ~20 fps: suficiente para pixel art y ahorra batería
    const dt = ultimo ? Math.min(0.1, (ahora - ultimo) / 1000) : 0;
    ultimo = ahora; t += dt;
    if (!fondo) return;
    g.drawImage(fondo, 0, 0);
    for (const a of actores) a(g, t, dt);
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------
  //  Pinceles
  // ---------------------------------------------------------------
  function px(c, x, y, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  function rect(c, x, y, ww, hh, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); }

  // cielo: antes eran franjas de color; ahora un degradado suave con tramado (ver «degradado»)
  function franjas(c, cols, y0, y1) { degradado(c, cols, y0, y1); }
  // evita(x, y): opcional, para no poner estrellas delante de algo (p. ej. el castillo)
  function estrellas(c, n, y1, titilan = 14, evita = null) {
    const lista = [];
    for (let i = 0; i < n; i++) {
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * y1);
      if (evita && evita(x, y)) continue;
      c.globalAlpha = 0.3 + rnd() * 0.7;
      px(c, x, y, rnd() < 0.25 ? '#ffcd75' : '#f4f4f4');
      if (i < titilan) lista.push({ x, y, f: rnd() * 6, v: 0.8 + rnd() * 1.8 });
    }
    c.globalAlpha = 1;
    actores.push((g, t) => {
      for (const s of lista) {
        const a = Math.sin(t * s.v + s.f);
        if (a < 0.55) continue;
        g.fillStyle = '#ffffff'; g.fillRect(s.x, s.y, 1, 1);
        g.globalAlpha = (a - 0.55) * 1.6;
        g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3);
        g.globalAlpha = 1;
      }
    });
  }
  function luna(c, x, y, r) {
    x = Math.round(x); y = Math.round(y);
    for (let j = -r - 3; j <= r + 3; j++) for (let i = -r - 3; i <= r + 3; i++) {
      const d = Math.hypot(i, j);
      if (d <= r) px(c, x + i, y + j, d > r - 1.2 ? '#ffe9a8' : '#fff3b0');
      else if (d <= r + 3 && BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < (r + 3 - d) * 3) { c.globalAlpha = 0.18; px(c, x + i, y + j, '#fff3b0'); c.globalAlpha = 1; }
    }
    const k = Math.max(1, Math.round(r / 5));
    rect(c, x - r * 0.45, y - r * 0.15, k * 2, k * 2, '#ffe9a8');
    rect(c, x + r * 0.25, y + r * 0.3, k * 2, k, '#ffe9a8');
    rect(c, x + r * 0.05, y - r * 0.6, k, k, '#ffe9a8');
  }
  function relieve(c, base, amp, frec, fase, col, borde) {
    for (let x = 0; x < w; x++) {
      const y = Math.round(base - amp * (Math.sin(x * frec + fase) * 0.6 + Math.sin(x * frec * 2.3 + fase * 2) * 0.4));
      rect(c, x, y, 1, h - y, col);
      if (borde) px(c, x, y, borde);
    }
  }
  function pino(c, x, base, alto, col, luz) {
    x = Math.round(x); base = Math.round(base); alto = Math.round(alto);
    const pisos = Math.max(2, Math.round(alto / 7));
    for (let y = 0; y < alto; y++) {
      const enPiso = (y % Math.ceil(alto / pisos)) / Math.ceil(alto / pisos);
      const a = Math.round((y / alto) * alto * 0.28 + enPiso * alto * 0.08);
      rect(c, x - a, base - alto + y, a * 2 + 1, 1, col);
      if (luz && a > 0) px(c, x - a, base - alto + y, luz);
    }
    rect(c, x, base, 1, Math.max(1, Math.round(alto * 0.1)), col);
  }
  function ladrillos(c, x0, y0, x1, y1, col, linea, luz) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    rect(c, x0, y0, x1 - x0, y1 - y0, col);
    const lh = 4, lw = 9;
    for (let y = y0, fila = 0; y < y1; y += lh, fila++) {
      rect(c, x0, y, x1 - x0, 1, linea);
      for (let x = x0 - (fila % 2) * 4; x < x1; x += lw) {
        rect(c, x, y, 1, lh, linea);
        if (luz) rect(c, x + 1, y + 1, lw - 2, 1, luz);
      }
    }
  }
  // resplandor redondo con tramado (para antorchas, ventanas, etc.)
  function resplandor(c, x, y, r, col, fuerza = 0.5) {
    c.fillStyle = col;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = Math.hypot(i, j) / r;
      if (d > 1) continue;
      if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < (1 - d) * 16 * fuerza) c.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
    }
  }
  // oscurece los bordes de la pantalla con tramado
  function vineta(c, col, desde = 0.6) {
    c.fillStyle = col;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2);
      const d = Math.sqrt(dx * dx * 0.8 + dy * dy * 0.6);
      if ((d - desde) / (1 - desde) * 16 > BAYER[(y & 3) * 4 + (x & 3)]) c.fillRect(x, y, 1, 1);
    }
  }

  // degradado suave en pixel art: entre cada par de colores, un tramado ordenado
  // solo en la zona de paso (así no queda todo «granulado»)
  function degradado(c, cols, y0, y1) {
    const n = cols.length - 1;
    for (let y = Math.max(0, Math.floor(y0)); y < h; y++) {
      const f = Math.max(0, Math.min(0.9999, (y - y0) / (y1 - y0))) * n;
      const i = Math.floor(f), paso = Math.max(0, Math.min(1, ((f - i) - 0.3) / 0.4));
      if (paso <= 0 || paso >= 1 || i >= n) { rect(c, 0, y, w, 1, cols[Math.min(n, paso >= 1 ? i + 1 : i)]); continue; }
      rect(c, 0, y, w, 1, cols[i]);
      c.fillStyle = cols[i + 1];
      for (let x = 0; x < w; x++) if (paso * 16 > BAYER[(y & 3) * 4 + (x & 3)]) c.fillRect(x, y, 1, 1);
    }
  }
  // imágenes de Aseprite (img/) para pintarlas dentro de la escena; al cargar se repinta
  const _imgs = {};
  function imagen(src) {
    if (!_imgs[src]) {
      const im = new Image();
      im.onload = () => { if (fondo) pintar(); };
      im.src = src; _imgs[src] = im;
    }
    const im = _imgs[src];
    return im.complete && im.naturalWidth ? im : null;
  }
  // dónde está el ojo del sprite (los pixeles negros), para hacerlo parpadear.
  // Si el navegador no deja leer la imagen (abierta como archivo), no parpadea y ya.
  function ojoDe(im) {
    if (im._ojo !== undefined) return im._ojo;
    im._ojo = null;
    try {
      const k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight;
      const kc = k.getContext('2d'); kc.drawImage(im, 0, 0);
      const d = kc.getImageData(0, 0, k.width, k.height).data, negro = [];
      const es = (x, y, f) => { const o = (y * k.width + x) * 4; return d[o + 3] > 0 && f(d[o] + d[o + 1] + d[o + 2]); };
      for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) if (es(x, y, v => v < 60)) negro.push([x, y]);
      if (!negro.length || negro.length > 80) return null;
      const xs = negro.map(p => p[0]), ys = negro.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const pix = [];                                   // el ojo: lo negro y su brillo blanco
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (es(x, y, v => v < 60 || v > 700)) pix.push([x, y]);
      const o = (Math.round((y0 + y1) / 2) * k.width + Math.max(0, x0 - 1)) * 4;   // color de alrededor del ojo
      im._ojo = { pix, medio: Math.round((y0 + y1) / 2) + 1, piel: `rgb(${d[o]},${d[o + 1]},${d[o + 2]})` };
    } catch (e) { /* imagen «contaminada» (file://): sin parpadeo */ }
    return im._ojo;
  }

  // Stitch (el dibujo de Aseprite «bluMira») sentado en lo alto de una colina, mirando las estrellas:
  // respira despacio y parpadea. «frente» es la colina, que se pinta encima de él.
  function stitchMirando(cx, cima, escala, frente) {
    const src = (typeof IMAGENES !== 'undefined' && IMAGENES.bluMira) || null;
    actores.push((g, t) => {
      const im = src && imagen(src);
      if (im) {
        const e = escala, sw = im.naturalWidth * e, sh = im.naturalHeight * e;
        const x = Math.round(cx - sw / 2), y = Math.round(cima) - Math.round(im.naturalHeight * 0.95) * e - (Math.floor(t / 0.9) % 2);
        g.imageSmoothingEnabled = false;
        g.drawImage(im, x, y, sw, sh);
        const ciclo = t % 4.6, ojo = ojoDe(im);
        if (ojo && (ciclo < 0.14 || (Math.floor(t / 4.6) % 3 === 2 && ciclo > 0.3 && ciclo < 0.42))) {
          g.fillStyle = ojo.piel;
          for (const [ox, oy] of ojo.pix) g.fillRect(x + ox * e, y + oy * e, e, e);
          g.fillStyle = '#1b4b7e';
          for (const [ox, oy] of ojo.pix) if (oy === ojo.medio) g.fillRect(x + ox * e, y + oy * e, e, e);
        }
      }
      if (frente) g.drawImage(frente, 0, 0);
    });
  }
  // nebulosa: nubes de color con tramado (ruido suave hecho con senos)
  function nebulosa(c, cx, cy, rx, ry, cols, semilla = 1) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(h, cy + ry); y++) for (let x = 0; x < w; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      const ruido = Math.sin(x * 0.09 + semilla) * Math.cos(y * 0.11 - semilla) * 0.5 + Math.sin((x + y) * 0.05 + semilla * 2) * 0.5;
      const v = (1 - d) * (0.75 + ruido * 0.45);
      const um = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      if (v > 0.55 && v * 0.9 > um + 0.3) px(c, x, y, cols[2]);
      else if (v > 0.3 && v > um * 0.8 + 0.15) px(c, x, y, cols[1]);
      else if (v > um * 0.6) px(c, x, y, cols[0]);
    }
  }

  // ---------------------------------------------------------------
  //  Cosas animadas
  // ---------------------------------------------------------------
  const LLAMA = [
    ['..Y..', '.YyY.', 'oyYyo', 'oyYyo', 'roooR'],
    ['.Y...', '.yY..', 'oyYyo', 'oYYyo', 'roooR'],
    ['...Y.', '..Yy.', 'oyYyo', 'oyYYo', 'roooR'],
  ];
  const COL_LLAMA = { Y: '#fff3b0', y: '#ffcd75', o: '#ef7d57', r: '#e43b44', R: '#a22633' };
  function antorcha(c, x, y) {
    x = Math.round(x); y = Math.round(y);
    resplandor(c, x, y - 3, 14, '#ef7d57', 0.14);
    resplandor(c, x, y - 3, 8, '#ffcd75', 0.12);
    rect(c, x - 1, y, 3, 8, '#5c3a1e'); rect(c, x, y, 1, 8, '#7a4419');
    rect(c, x - 2, y - 1, 5, 2, '#566c86'); rect(c, x - 2, y - 1, 5, 1, '#94b0c2');
    rect(c, x - 1, y + 8, 3, 1, '#1a1c2c');
    const fase = rnd() * 10;
    actores.push((g, t) => {
      const f = LLAMA[Math.floor(t * 9 + fase) % 3];
      f.forEach((fila, j) => [...fila].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = COL_LLAMA[ch]; g.fillRect(x - 2 + i, y - 6 + j, 1, 1); } }));
    });
    // chispas que suben
    const brasas = Array.from({ length: 4 }, () => ({ v: 0, y: 0, x: 0, vida: 0 }));
    actores.push((g, t, dt) => {
      for (const b of brasas) {
        if (b.vida <= 0) { if (Math.random() < dt * 0.8) { b.vida = 1; b.x = x + (Math.random() - 0.5) * 3; b.y = y - 6; b.v = 6 + Math.random() * 8; } continue; }
        b.vida -= dt * 0.9; b.y -= b.v * dt; b.x += Math.sin(t * 5 + b.v) * dt * 4;
        g.globalAlpha = b.vida; g.fillStyle = '#ffcd75'; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); g.globalAlpha = 1;
      }
    });
  }
  function fugaces(y1) {
    let s = null, espera = 1.5;
    actores.push((g, t, dt) => {
      if (!s) {
        espera -= dt;
        if (espera <= 0) { s = { x: w * (0.3 + Math.random() * 0.7), y: Math.random() * y1, v: 70 + Math.random() * 50, vida: 0 }; espera = 3 + Math.random() * 5; }
        return;
      }
      s.vida += dt; s.x -= s.v * dt; s.y += s.v * 0.45 * dt;
      for (let k = 0; k < 7; k++) {
        g.globalAlpha = (1 - k / 7) * Math.min(1, (0.9 - s.vida) * 3);
        g.fillStyle = k < 2 ? '#ffffff' : '#ffe9a8';
        g.fillRect(Math.round(s.x + k * 2), Math.round(s.y - k), 1, 1);
      }
      g.globalAlpha = 1;
      if (s.vida > 0.9) s = null;
    });
  }
  function luciernagas(n, y0, y1) {
    const L = Array.from({ length: n }, () => ({ x: rnd() * w, y: y0 + rnd() * (y1 - y0), f: rnd() * 6, v: 0.6 + rnd() }));
    actores.push((g, t, dt) => {
      for (const l of L) {
        l.x += Math.sin(t * 0.7 * l.v + l.f) * dt * 5;
        l.y += Math.cos(t * 0.9 * l.v + l.f) * dt * 4;
        const a = (Math.sin(t * 2 * l.v + l.f) + 1) / 2;
        if (a < 0.25) continue;
        const x = Math.round(l.x), y = Math.round(l.y);
        g.globalAlpha = a * 0.3; g.fillStyle = '#a7f070'; g.fillRect(x - 1, y - 1, 3, 3);
        g.globalAlpha = a; g.fillStyle = '#f2ffb0'; g.fillRect(x, y, 1, 1);
      }
      g.globalAlpha = 1;
    });
  }
  function chispasSuben(n, colores, velocidad = 5) {
    const C = Array.from({ length: n }, () => ({ x: rnd() * w, y: rnd() * h, v: velocidad * (0.5 + rnd()), f: rnd() * 6, c: colores[Math.floor(rnd() * colores.length)] }));
    actores.push((g, t, dt) => {
      for (const p of C) {
        p.y -= p.v * dt;
        if (p.y < -2) { p.y = h + 2; p.x = Math.random() * w; }
        const a = (Math.sin(t * 2.5 + p.f) + 1) / 2;
        const x = Math.round(p.x + Math.sin(t * 0.8 + p.f) * 2), y = Math.round(p.y);
        g.globalAlpha = 0.25 + a * 0.75; g.fillStyle = p.c; g.fillRect(x, y, 1, 1);
        if (a > 0.85) { g.globalAlpha = 0.5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      }
      g.globalAlpha = 1;
    });
  }
  function nubes(n, y0, y1, alfa = 0.8, sombra = false) {
    const sp = sprite('nube');
    const N = Array.from({ length: n }, () => ({ x: rnd() * w, y: y0 + rnd() * (y1 - y0), v: 1.5 + rnd() * 2.5, e: rnd() < 0.5 ? 1 : 2 }));
    actores.push((g, t, dt) => {
      for (const k of N) {
        k.x += k.v * dt;
        const nw = sp.width * k.e, nh = sp.height * k.e;
        if (k.x > w + 2) k.x = -nw;
        if (sombra) { g.globalAlpha = 0.18; g.fillStyle = '#1a1c2c'; g.fillRect(Math.round(k.x) + 6, Math.round(k.y) + 10, nw - 2, nh - 1); }
        g.globalAlpha = alfa; g.drawImage(sp, Math.round(k.x), Math.round(k.y), nw, nh);
      }
      g.globalAlpha = 1;
    });
  }
  function murcielagos(n) {
    const B = Array.from({ length: n }, () => ({ x: rnd() * w, y: h * (0.08 + rnd() * 0.3), v: 7 + rnd() * 8, f: rnd() * 6 }));
    actores.push((g, t, dt) => {
      g.fillStyle = '#0b0d1c';
      for (const b of B) {
        b.x += b.v * dt;
        if (b.x > w + 4) { b.x = -4; b.y = h * (0.08 + Math.random() * 0.3); }
        const x = Math.round(b.x), y = Math.round(b.y + Math.sin(t * 3 + b.f) * 2);
        g.fillRect(x, y, 1, 2);
        if (Math.floor(t * 8 + b.f) % 2) { g.fillRect(x - 2, y - 1, 2, 1); g.fillRect(x + 1, y - 1, 2, 1); }
        else { g.fillRect(x - 2, y + 1, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); g.fillRect(x - 3, y + 2, 1, 1); g.fillRect(x + 3, y + 2, 1, 1); }
      }
    });
  }

  // ---------------------------------------------------------------
  //  Escenarios
  // ---------------------------------------------------------------
  const NOCHE = ['#0b0d1c', '#10142b', '#161d3d', '#1d2650', '#243063', '#2c3a74', '#36437c'];

  // Castillo de cuento sobre su propia colina: muros con la luz de la luna arriba,
  // tejados picudos, ventanas solo dentro de los muros (algunas se apagan y encienden)
  // y una bandera que ondea. Se pinta así: colinaCastillo → las demás colinas → castilloCuento
  const CAST = { muro: '#252e5e', luz: '#3d4c8c', sombra: '#1b2250', tejado: '#6b2f63', tejadoLuz: '#9a4373', tejadoSombra: '#45204a', hueco: '#0d1126' };
  function colinaCastillo(c, x, cima, col, borde) {
    x = Math.round(x); cima = Math.round(cima);
    for (let i = -48; i <= 48; i++) {
      const d = Math.max(0, Math.abs(i) - 20);              // meseta de ±20 donde se apoya
      const y = cima + Math.round(d * d * 0.05);
      if (y > h) continue;
      rect(c, x + i, y, 1, h - y, col);
      px(c, x + i, y, borde);
    }
  }
  // la torre de la fotógrafa: piedra iluminada por la luna (a la izquierda),
  // balcón con fotos colgadas, cuarto con una ventana redonda como un objetivo
  // y, de vez en cuando, ¡un flash!
  const TORRE = {
    muro: '#2e2050', luz: '#4b3878', sombra: '#1d1438', junta: '#211638', piedra: '#382863',
    tejado: '#7a2f6b', tejadoLuz: '#b04a86', tejadoSombra: '#4a1d48', hueco: '#100a20',
  };
  function dibujarTorre(c, tx, base, cuarto) {
    const T = TORRE;
    colinaCastillo(c, tx, base, '#1a1030', '#2a1846');
    // cuerpo: un poco más ancho abajo, con hileras de piedra
    const arriba = cuarto + 3, alto = base - arriba;
    const mitad = y => 6 + (y - arriba > alto * 0.45 ? 1 : 0);
    const muro = (y0, y1, m0) => {
      for (let y = y0; y < y1; y++) {
        const m = m0(y), fila = Math.floor((y - y0) / 3), enFila = (y - y0) % 3;
        for (let x = tx - m; x <= tx + m; x++) {
          const k = x - tx + 20 + (fila % 2) * 2;
          let col = T.muro;
          if (enFila === 0 || k % 5 === 0) col = T.junta;
          else if (((fila * 31 + Math.floor(k / 5)) * 2654435761 >>> 0) % 5 === 0) col = T.piedra;
          if (x === tx - m) col = col === T.junta ? T.piedra : T.luz;
          else if (x === tx - m + 1 && col !== T.junta && (x + y) % 2 === 0) col = T.luz;
          else if (x >= tx + m - 1) col = T.sombra;
          else if (x === tx + m - 2 && (x + y) % 2 === 0) col = T.sombra;
          px(c, x, y, col);
        }
      }
    };
    muro(arriba, base, mitad);
    // cornisa donde la torre se ensancha
    const paso = arriba + Math.floor(alto * 0.45) + 1;
    rect(c, tx - 8, paso, 17, 1, T.luz); rect(c, tx - 8, paso + 1, 17, 1, T.junta); px(c, tx + 8, paso, T.sombra);
    // enredadera subiendo por la izquierda
    for (let k = 0; k < 16; k++) {
      const y = base - 2 - k * 1.6, x = tx - mitad(y) + Math.round(Math.sin(k * 1.3) * 1.2) + 1;
      px(c, x, y, k % 3 ? '#257179' : '#38b764');
      if (k % 4 === 1) px(c, x + 1, y + 1, '#257179');
    }
    // zócalo, escalón y puerta en arco con luz cálida
    rect(c, tx - 9, base - 3, 19, 3, T.muro); rect(c, tx - 9, base - 3, 19, 1, T.luz); rect(c, tx + 8, base - 2, 2, 2, T.sombra);
    rect(c, tx - 2, base - 9, 5, 9, T.hueco); rect(c, tx - 1, base - 10, 3, 1, T.hueco);
    rect(c, tx - 1, base - 6, 3, 6, '#a8503c'); rect(c, tx - 1, base - 8, 3, 2, '#7a3a3a'); px(c, tx, base - 4, '#ef7d57');
    px(c, tx - 3, base - 9, T.luz); px(c, tx - 3, base - 8, T.luz); px(c, tx + 3, base - 9, T.sombra);
    c.globalAlpha = 0.5; rect(c, tx - 2, base, 5, 1, '#ffcd75'); c.globalAlpha = 0.25; rect(c, tx - 3, base + 1, 7, 1, '#ffcd75'); c.globalAlpha = 1;
    // ventanas en arco, en espiral como la escalera de dentro
    const ventanas = [];
    for (const [vx, f] of [[-3, 0.18], [1, 0.42], [-2, 0.66]]) {
      const x = tx + vx, y = Math.round(arriba + alto * f);
      if (y + 5 > base - 10) continue;
      rect(c, x, y, 3, 4, '#ffcd75'); rect(c, x + 2, y + 1, 1, 3, '#e8a04a');
      px(c, x, y, T.junta); px(c, x + 2, y, T.junta);
      rect(c, x, y + 4, 3, 1, T.luz);
      ventanas.push([x, y, 3, 4]);
    }
    // cuarto de la fotógrafa, encima del balcón
    const cTop = cuarto - 13;
    muro(cTop, cuarto, () => 6);
    // ventana redonda como un objetivo de cámara
    const ox = tx, oy = cuarto - 6;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const d = Math.hypot(i, j);
      const col = d <= 1.5 ? '#41a6f6' : d <= 2.6 ? '#3b5dc9' : d <= 3.6 ? '#1a1c2c' : d <= 4.6 ? (i + j < 0 ? '#94b0c2' : '#566c86') : null;
      if (col) px(c, ox + i, oy + j, col);
    }
    px(c, ox - 1, oy - 1, '#f4f4f4'); px(c, ox + 1, oy + 1, '#73eff7');
    // balcón: repisa con ménsulas y barandilla
    rect(c, tx - 9, cuarto, 19, 2, T.muro); rect(c, tx - 9, cuarto, 19, 1, T.luz); rect(c, tx + 9, cuarto + 1, 1, 1, T.sombra);
    for (let x = tx - 8; x <= tx + 8; x += 3) { rect(c, x, cuarto + 2, 2, 1, T.muro); px(c, x, cuarto + 3, T.muro); px(c, x + 1, cuarto + 2, T.sombra); }
    rect(c, tx - 9, cuarto - 4, 19, 1, '#5a3a5a');
    for (let x = tx - 9; x <= tx + 9; x += 2) rect(c, x, cuarto - 3, 1, 3, '#3d2440');
    // tejado cónico con tejas, alero y remate dorado
    const tAbajo = cTop - 1, tAlto = 18, tMitad = 9;
    for (let k = 0; k < tAlto; k++) {
      const m = Math.round(tMitad * Math.pow(1 - k / tAlto, 0.9));
      const y = tAbajo - k, teja = k % 3 === 0;
      for (let i = -m; i <= m; i++) {
        let col = i > m * 0.25 ? T.tejadoSombra : T.tejado;
        if (i <= -m + 1 && m > 1) col = T.tejadoLuz;
        if (teja && col === T.tejado && (i + k) % 2 === 0) col = T.tejadoSombra;
        px(c, tx + i, y, col);
      }
    }
    rect(c, tx - tMitad - 1, tAbajo + 1, tMitad * 2 + 3, 1, T.tejadoSombra);
    px(c, tx - tMitad - 1, tAbajo + 1, T.tejado);
    const tope = tAbajo - tAlto;
    px(c, tx, tope, '#ffcd75'); px(c, tx, tope - 1, '#ffcd75');
    rect(c, tx, tope - 7, 1, 6, '#94b0c2');
    // cuerda con fotos colgando bajo el balcón
    const fotos = [];
    for (let i = -8; i <= 8; i++) {
      const y = cuarto + 4 + Math.round(2.2 * (1 - (i / 8) ** 2));
      px(c, tx + i, y, '#8b6a8b');
      if (i === -5 || i === 0 || i === 5) fotos.push([tx + i, y + 1]);
    }
    const colFoto = ['#73eff7', '#ff77a8', '#ffcd75'];
    // animación: bandera, ventanas que se apagan, fotos que se mecen y el flash
    const ondas = [['xxxx', 'xxx.'], ['xxx.', '.xxxx']];
    const apagadas = new Set();
    let espera = 2, flash = 0, proximo = 3 + Math.random() * 3;
    actores.push((g, t, dt) => {
      ondas[Math.floor(t * 2.5) % 2].forEach((fila, j) => [...fila].forEach((ch, i) => {
        if (ch === 'x') { g.fillStyle = j === 0 && i < 2 ? '#ff77a8' : '#b13e8a'; g.fillRect(tx + 1 + i, tope - 7 + j, 1, 1); }
      }));
      espera -= dt;
      if (espera <= 0) {
        espera = 1.5 + Math.random() * 2.5;
        const k = Math.floor(Math.random() * ventanas.length);
        if (apagadas.has(k)) apagadas.delete(k); else if (apagadas.size < 1) apagadas.add(k);
      }
      g.fillStyle = T.hueco;
      for (const k of apagadas) { const [vx, vy, an, al] = ventanas[k]; g.fillRect(vx, vy, an, al); }
      fotos.forEach(([fx, fy], n) => {
        const dx = Math.sin(t * 1.6 + n * 2) > 0.6 ? 1 : 0;
        g.fillStyle = '#f4f4f4'; g.fillRect(fx - 1 + dx, fy, 3, 4);
        g.fillStyle = colFoto[n]; g.fillRect(fx + dx, fy + 1, 1, 2);
      });
      proximo -= dt;
      if (proximo <= 0) { flash = 0.35; proximo = 4 + Math.random() * 5; }
      if (flash > 0) {
        flash -= dt;
        const f = Math.max(0, flash / 0.35);
        g.fillStyle = '#ffffff';
        g.globalAlpha = 0.9 * f;
        for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) <= 3.6) g.fillRect(ox + i, oy + j, 1, 1);
        for (const [r, a] of [[9, 0.28], [16, 0.13], [26, 0.06]]) {
          g.globalAlpha = a * f;
          g.beginPath(); g.arc(ox + 0.5, oy + 0.5, r, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
      }
    });
  }
  function castilloCuento(c, x, base) {
    x = Math.round(x); base = Math.round(base);
    const B = base;
    const bloque = (x0, x1, arriba, almenas) => {
      rect(c, x0, arriba, x1 - x0 + 1, B - arriba, CAST.muro);
      rect(c, x0, arriba, x1 - x0 + 1, 1, CAST.luz);
      rect(c, x1, arriba + 1, 1, B - arriba - 1, CAST.sombra);
      if (almenas) for (let i = x0; i <= x1; i += 2) px(c, i, arriba - 1, CAST.luz);
    };
    const tejado = (cx, abajo, mitad, alto) => {
      for (let k = 0; k < alto; k++) {
        const m = Math.round(mitad * (1 - k / alto));
        rect(c, cx - m, abajo - k, m * 2 + 1, 1, CAST.tejado);
        if (m > 0) { rect(c, cx + 1, abajo - k, m, 1, CAST.tejadoSombra); px(c, cx - m, abajo - k, CAST.tejadoLuz); }
      }
      rect(c, cx - mitad - 1, abajo + 1, mitad * 2 + 3, 1, CAST.tejadoSombra);     // alero
    };
    const ventanas = [];
    const ventana = (vx, vy, an, al) => { rect(c, vx, vy, an, al, '#ffcd75'); ventanas.push([vx, vy, an, al]); };

    bloque(x - 13, x + 13, B - 8, true);                    // muralla
    for (const tx of [x - 15, x + 15]) {                     // torres de los lados
      bloque(tx - 2, tx + 2, B - 17, false);
      tejado(tx, B - 18, 3, 8);
      ventana(tx, B - 14, 1, 2); ventana(tx, B - 8, 1, 2);
    }
    ventana(x - 10, B - 5, 1, 2); ventana(x + 10, B - 5, 1, 2);
    bloque(x - 7, x + 7, B - 15, true);                      // torre del homenaje
    ventana(x - 5, B - 12, 2, 2); ventana(x + 4, B - 12, 2, 2);
    bloque(x - 3, x + 3, B - 26, false);                     // torre central
    tejado(x, B - 27, 4, 10);
    ventana(x - 1, B - 22, 3, 3); px(c, x - 1, B - 22, CAST.muro); px(c, x + 1, B - 22, CAST.muro);   // ventana con arco
    // puerta en arco, con luz cálida dentro, y un poco de luz en el suelo
    rect(c, x - 1, B - 6, 3, 1, CAST.hueco); rect(c, x - 2, B - 5, 5, 5, CAST.hueco);
    rect(c, x - 1, B - 3, 3, 3, '#a8503c'); px(c, x, B - 4, '#ef7d57');
    c.globalAlpha = 0.5; rect(c, x - 2, B, 5, 1, '#ffcd75'); c.globalAlpha = 0.25; rect(c, x - 3, B + 1, 7, 1, '#ffcd75'); c.globalAlpha = 1;
    // mástil y bandera (ondea), y ventanas que a ratos se apagan
    const tope = B - 37;
    rect(c, x, tope - 4, 1, 5, '#94b0c2');
    const ondas = [['xxxx', 'xxx.'], ['xxx.', '.xxxx']];
    const apagadas = new Set();
    let espera = 2;
    actores.push((g, t, dt) => {
      ondas[Math.floor(t * 2.5) % 2].forEach((fila, j) => [...fila].forEach((ch, i) => {
        if (ch === 'x') { g.fillStyle = j === 0 && i < 2 ? '#e43b44' : '#a22633'; g.fillRect(x + 1 + i, tope - 4 + j, 1, 1); }
      }));
      espera -= dt;
      if (espera <= 0) {
        espera = 1.5 + Math.random() * 2.5;
        const k = Math.floor(Math.random() * ventanas.length);
        if (apagadas.has(k)) apagadas.delete(k); else if (apagadas.size < 2) apagadas.add(k);
      }
      g.fillStyle = CAST.hueco;
      for (const k of apagadas) { const [vx, vy, an, al] = ventanas[k]; g.fillRect(vx, vy, an, al); }
    });
  }


  // ---------------------------------------------------------------
  //  El mapa cambia con el progreso (window.MAPA_PROGRESO lo pone el mapa):
  //   • zonas superadas: flores alrededor y brillitos dorados en el camino
  //   • zonas bloqueadas: niebla que se disipa al completar cada nivel
  //   • todo completado: el castillo brilla y hay fuegos artificiales
  // ---------------------------------------------------------------
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  function progresoReino(c, pts, cerca) {
    const prog = window.MAPA_PROGRESO || { antes: 0, ahora: 0 };
    const { antes, ahora } = prog;
    const N = pts.length;
    const animar = antes < ahora && !prog.animado;
    prog.animado = true;                       // si se repinta (girar el móvil...), ya sin animación
    const tIni = t;

    // flores alrededor de los lugares superados
    const FLORES = ['#ff77a8', '#ffcd75', '#f4f4f4', '#73eff7', '#ef7d57'];
    for (let i = 0; i < Math.min(ahora, N); i++) {
      const [nx, ny] = pts[i];
      for (let k = 0; k < 34; k++) {
        const a = rnd() * Math.PI * 2, r = 12 + rnd() * 12;
        const x = Math.round(nx + Math.cos(a) * r), y = Math.round(ny + Math.sin(a) * r * 0.8);
        if (cerca(x, y, 4) && Math.hypot(x - nx, y - ny) > 10) continue;
        const col = FLORES[Math.floor(rnd() * FLORES.length)];
        if (rnd() < 0.45) {                    // florcita en cruz con centro amarillo
          px(c, x - 1, y, col); px(c, x + 1, y, col); px(c, x, y - 1, col); px(c, x, y + 1, col);
          px(c, x, y, col === '#ffcd75' ? '#ef7d57' : '#ffcd75'); px(c, x, y + 2, '#1e7a3c');
        } else px(c, x, y, col);
      }
    }
    // brillitos: alrededor de los lugares superados y polvo de estrellas en el camino recorrido
    const brillos = [];
    for (let i = 0; i < Math.min(ahora, N); i++) {
      const [nx, ny] = pts[i];
      for (let k = 0; k < 6; k++) brillos.push({ x: nx + (rnd() - 0.5) * 34, y: ny + (rnd() - 0.5) * 28, f: rnd() * 6, v: 1.5 + rnd() * 2 });
      const q = pts[i + 1];
      if (q && i + 1 <= ahora) {
        const n = Math.ceil(Math.hypot(q[0] - nx, q[1] - ny) / 5);
        for (let k = 1; k < n; k++) {
          const x = nx + (q[0] - nx) * k / n + (rnd() - 0.5) * 4, y = ny + (q[1] - ny) * k / n + (rnd() - 0.5) * 4;
          px(c, x, y, '#ffcd75');
          if (k % 2) brillos.push({ x, y, f: rnd() * 6, v: 1 + rnd() * 2 });
        }
      }
    }
    actores.push((g, tt) => {
      for (const b of brillos) {
        const a = Math.sin(tt * b.v + b.f);
        if (a < 0.6) continue;
        const x = Math.round(b.x), y = Math.round(b.y);
        g.fillStyle = '#fff3b0'; g.fillRect(x, y, 1, 1);
        if (a > 0.85) { g.globalAlpha = 0.7; g.fillStyle = '#ffcd75'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.globalAlpha = 1; }
      }
    });

    // niebla sobre lo que falta por desbloquear
    const borde = n => n >= N ? -30 : pts[n][1] - 16;   // la niebla tapa lo que está por encima de esta línea
    const ANCHO_BORDE = 26, M = 8;
    const nw = w + M * 2, nh = h + ANCHO_BORDE + 40;
    const niebla = document.createElement('canvas'); niebla.width = nw; niebla.height = nh;
    const nc = niebla.getContext('2d'), img = nc.createImageData(nw, nh), d = img.data;
    const OSC = [0x10, 0x14, 0x2b], VELO = [0x24, 0x30, 0x63];
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const ondula = Math.sin(x * 0.13) * 4 + Math.sin(x * 0.047 + 1.3) * 6;
      const fondo = nh - ANCHO_BORDE + ondula;           // por debajo de aquí, sin niebla
      const dens = Math.max(0, Math.min(1, (fondo - y) / ANCHO_BORDE));
      if (!dens) continue;
      const i = (y * nw + x) * 4, umbral = BAYER[(y & 3) * 4 + (x & 3)];
      const jirones = Math.sin(x * 0.09 + y * 0.05) + Math.sin(x * 0.031 - y * 0.08 + 2);
      let col, a;
      if (umbral < dens * 9) { col = jirones > 0.9 && umbral < 5 ? VELO : OSC; a = 255; }
      else { col = OSC; a = Math.round(dens * 120); }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = a;
    }
    nc.putImageData(img, 0, 0);
    const y0 = borde(animar ? antes : ahora), y1 = borde(ahora);
    if (y0 > -30 || y1 > -30) {
      actores.push((g, tt) => {
        let k = animar ? Math.max(0, Math.min(1, (tt - tIni - 0.55) / 1.7)) : 1;
        const yb = y0 + (y1 - y0) * easeOut(k);
        if (yb <= -30) return;
        g.drawImage(niebla, Math.round(-M + Math.sin(tt * 0.35) * 3), Math.round(yb - nh + 4));
      });
    }

    // ¡todo completado!: el castillo brilla y hay fuegos artificiales
    if (ahora >= N) {
      const [cx, cy] = pts[N - 1].map(Math.round);
      resplandor(c, cx, cy, 30, '#ffcd75', 0.22);
      resplandor(c, cx, cy, 18, '#fff3b0', 0.18);
      chispasSuben(14, ['#ffcd75', '#fff3b0', '#ff77a8'], 5);
      const cohetes = [];
      let espera = animar ? 2.4 : 0.8;
      actores.push((g, tt, dt) => {
        espera -= dt;
        if (espera <= 0) {
          espera = 1.6 + Math.random() * 1.8;
          const x = w * (0.15 + Math.random() * 0.7), y = h * (0.06 + Math.random() * 0.3);
          const cols = [['#ff77a8', '#fff3b0'], ['#73eff7', '#f4f4f4'], ['#ffcd75', '#ef7d57'], ['#a7f070', '#f4f4f4']][Math.floor(Math.random() * 4)];
          for (let k = 0; k < 22; k++) {
            const a = k / 22 * Math.PI * 2, v = 14 + Math.random() * 10;
            cohetes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 + Math.random() * 0.4, col: cols[k % 2] });
          }
        }
        for (const p of cohetes) {
          p.vy += 18 * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 1.2;
          p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt;
          g.globalAlpha = Math.max(0, Math.min(1, p.vida * 1.5)); g.fillStyle = p.col;
          g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        }
        g.globalAlpha = 1;
        for (let k = cohetes.length - 1; k >= 0; k--) if (cohetes[k].vida <= 0) cohetes.splice(k, 1);
      });
    }
  }

  const ESCENAS = {
    // Pantalla de inicio: Stitch sentado en una colina mirando el cielo,
    // con la vía láctea, 19 estrellas que brillan más que las demás y el castillo al fondo
    noche(c) {
      degradado(c, ['#070916', '#0b0d1c', '#10142b', '#161d3d', '#1d2650', '#29366f', '#3b3a7a'], 0, h * 0.82);
      // vía láctea: una franja en diagonal, de abajo a la izquierda hacia arriba a la derecha
      const ax = colX0 - colW * 0.1, ay = h * 0.7, bx = colX0 + colW * 1.1, by = h * 0.02;
      const lx = bx - ax, ly = by - ay, largo = Math.hypot(lx, ly), ancho = colW * 0.24;
      for (let y = 0; y < h * 0.78; y++) for (let x = 0; x < w; x++) {
        const dist = Math.abs((x - ax) * ly - (y - ay) * lx) / largo;
        const ola = Math.sin(x * 0.11 + y * 0.07) * 0.18 + Math.sin(x * 0.031 - y * 0.05) * 0.22;
        const v = 1 - dist / (ancho * (1 + ola));
        if (v <= 0) continue;
        const um = BAYER[(y & 3) * 4 + (x & 3)];
        if (v * 22 > um) px(c, x, y, v > 0.62 && v * 30 > um + 12 ? '#3e3a80' : '#2b2f6b');
      }
      const castX = colX0 + colW * 0.8, castY = h * 0.73 - 10;
      const tapaCastillo = (x, y) => Math.abs(x - castX) < 22 && y > castY - 44;
      estrellas(c, Math.round(w * h / 110), h * 0.74, 18, (x, y) => tapaCastillo(x, y) || y > h * 0.66);
      // más polvo de estrellas dentro de la vía láctea
      for (let i = 0; i < w * 0.9; i++) {
        const k = rnd(), x = ax + lx * k + (rnd() - 0.5) * ancho * 1.2, y = ay + ly * k + (rnd() - 0.5) * ancho * 0.6;
        c.globalAlpha = 0.3 + rnd() * 0.5; px(c, x, y, rnd() < 0.3 ? '#ffcd75' : '#c7dcea');
      }
      c.globalAlpha = 1;
      const lunaX = colX0 + colW * 0.8, lunaY = h * 0.37;
      luna(c, lunaX, lunaY, Math.max(6, Math.round(colW * 0.075)));
      // las 19 estrellas: crucecitas que laten despacio, cada una a su ritmo
      const diecinueve = [];
      // con límite de intentos: si la ventana aún no tiene tamaño (al abrir el enlace), no cabe todo y no hay que colgarse
      for (let intento = 0; diecinueve.length < 19 && intento < 2000; intento++) {
        const x = Math.round(colX0 + 4 + rnd() * (colW - 8)), y = Math.round(3 + rnd() * h * 0.55);
        if (Math.hypot(x - lunaX, y - lunaY) < colW * 0.14 || tapaCastillo(x, y)) continue;   // lejos de la luna y del castillo
        if (diecinueve.some(e => Math.hypot(e.x - x, e.y - y) < 9)) continue;
        diecinueve.push({ x, y, f: rnd() * 6, v: 0.6 + rnd() * 0.9 });
      }
      actores.push((g, t) => {
        for (const e of diecinueve) {
          const a = (Math.sin(t * e.v + e.f) + 1) / 2;
          g.globalAlpha = 0.35 + a * 0.4; g.fillStyle = '#ffcd75';
          g.fillRect(e.x - 1, e.y, 3, 1); g.fillRect(e.x, e.y - 1, 1, 3);
          if (a > 0.8) { g.globalAlpha = (a - 0.8) * 4; g.fillStyle = '#fff3b0'; g.fillRect(e.x - 2, e.y, 5, 1); g.fillRect(e.x, e.y - 2, 1, 5); }
          g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(e.x, e.y, 1, 1);
        }
      });
      fugaces(h * 0.45);
      // colinas lejanas con el castillo
      colinaCastillo(c, castX, castY, '#1b2350', '#2c3a74');
      relieve(c, h * 0.73, 7, 0.045, 1, '#1b2350', '#2c3a74');
      castilloCuento(c, castX, castY);
      relieve(c, h * 0.79, 4, 0.08, 3, '#131938', '#1d2650');
      for (let i = 0; i < w / 7; i++) pino(c, rnd() * w, h * 0.8 + rnd() * 2, 5 + rnd() * 5, '#0d1129');
      luciernagas(7, h * 0.66, h * 0.86);

      // delante: la colina de Stitch (se pinta después de él, para que se siente detrás del borde)
      const fr = document.createElement('canvas'); fr.width = w; fr.height = h;
      const f = fr.getContext('2d');
      const cx = Math.round(colX0 + colW * 0.42), cima = Math.round(h * 0.8), rx = colW * 0.55;
      const suelo = x => Math.round(h * 0.875 + Math.sin(x * 0.07) * 1.5 + Math.sin(x * 0.19) * 0.8);
      const borde = [];
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) / rx, y = Math.min(suelo(x), Math.round(cima + dx * dx * 26));
        borde.push(y);
        rect(f, x, y, 1, h - y, '#0d1126');
        px(f, x, y, x > cx ? '#36437c' : '#2c3a74');              // la luna (a la derecha) ilumina el borde
        px(f, x, y + 1, '#1a2148');
      }
      // hierbitas y florecitas en el borde
      for (let x = 1; x < w - 1; x++) {
        if (rnd() < 0.45) { const a = 1 + Math.floor(rnd() * 3); rect(f, x, borde[x] - a, 1, a, rnd() < 0.5 ? '#2c3a74' : '#1d2650'); }
        if (rnd() < 0.05) px(f, x, borde[x] - 1 - Math.floor(rnd() * 2), ['#ff77a8', '#ffcd75', '#73eff7', '#f4f4f4'][Math.floor(rnd() * 4)]);
      }
      // pinos oscuros a los lados, sin tapar a Stitch
      for (let i = 0; i < w / 9; i++) {
        const x = rnd() * w;
        if (Math.abs(x - cx) < colW * 0.38) continue;
        pino(f, x, suelo(Math.round(x)) + 3, 9 + rnd() * 9, '#070914');
      }
      relieve(f, h * 0.93, 2, 0.06, 5, '#070914', '#10142b');

      stitchMirando(cx, cima, Math.max(1, Math.round(h * 0.26 / 67)), fr);
    },
    // detrás de la carta: noche tranquila, luna, estrellas fugaces y brillitos que suben despacio
    velada(c) {
      franjas(c, ['#0b0d1c', '#10142b', '#161d3d', '#1d2650', '#29366f', '#3b3a7a', '#5d275d'], 0, h);
      estrellas(c, Math.round(w * h / 90), h * 0.85, 20);
      luna(c, colX0 + colW * 0.15, h * 0.08, Math.max(6, Math.round(colW * 0.07)));
      relieve(c, h * 0.9, 4, 0.05, 2, '#1d1535', '#33224d');
      for (let i = 0; i < w / 7; i++) pino(c, rnd() * w, h * 0.93 + rnd() * 3, 5 + rnd() * 5, '#0b0d1c');
      fugaces(h * 0.5);
      chispasSuben(18, ['#ffcd75', '#fff3b0', '#ff77a8', '#73eff7'], 2.5);
    },
    nocheSimple(c) {
      franjas(c, NOCHE, 0, h);
      estrellas(c, Math.round(w * h / 150), h * 0.9, 16);
      relieve(c, h * 0.94, 3, 0.05, 2, '#141a33', '#1d2650');
      fugaces(h * 0.5);
    },
    tesoro(c) {
      ladrillos(c, 0, 0, w, h, '#2f3552', '#1a1c2c', '#3a4466');
      // suelo de madera
      const sy = Math.round(h * 0.88);
      rect(c, 0, sy, w, h - sy, '#5c3a1e');
      for (let y = sy; y < h; y += 3) { rect(c, 0, y, w, 1, '#3d2714'); }
      for (let x = 0; x < w; x += 11) rect(c, x + (x % 3), sy, 1, h - sy, '#3d2714');
      rect(c, 0, sy, w, 1, '#7a4419');
      // alfombra roja
      const aw = Math.round(colW * 0.5);
      rect(c, colX0 + (colW - aw) / 2, sy + 2, aw, h - sy - 2, '#a22633');
      rect(c, colX0 + (colW - aw) / 2 + 1, sy + 3, aw - 2, 1, '#ffcd75');
      antorcha(c, colX0 + colW * 0.1, h * 0.3);
      antorcha(c, colX0 + colW * 0.9, h * 0.3);
      vineta(c, '#0b0d1c', 0.68);
      chispasSuben(8, ['#ffcd75', '#ef7d57'], 3);
    },
    reino(c) {
      // pasto con textura
      rect(c, 0, 0, w, h, '#38b764');
      for (let i = 0; i < w * h / 10; i++) px(c, rnd() * w, rnd() * h, rnd() < 0.5 ? '#2fa35a' : '#45c46f');
      for (let i = 0; i < w * h / 60; i++) { const x = rnd() * w, y = rnd() * h; px(c, x, y, '#a7f070'); px(c, x + 1, y - 1, '#a7f070'); }

      // posiciones reales de los nodos del mapa (en pixeles de la escena)
      const zona = document.querySelector('.mapa-zona');
      const pts = [];
      if (zona && typeof POS_MAPA !== 'undefined') {
        const r = zona.getBoundingClientRect();
        for (const [xp, yp] of POS_MAPA) pts.push([(r.left + r.width * xp / 100) / P, (r.top + r.height * yp / 100) / P]);
      }
      const cerca = (x, y, d) => pts.some((p, i) => {
        if (Math.hypot(p[0] - x, p[1] - y) < d + 6) return true;
        const q = pts[i + 1]; if (!q) return false;
        const vx = q[0] - p[0], vy = q[1] - p[1], L = vx * vx + vy * vy;
        const k = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / L));
        return Math.hypot(p[0] + vx * k - x, p[1] + vy * k - y) < d;
      });

      // río que cruza entre el 2º y el 3er lugar, con puente
      let puente = null;
      if (pts.length >= 3) puente = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
      const ry = x => puente ? puente[1] + Math.sin((x - puente[0]) * 0.06) * 6 : h * 0.6 + Math.sin(x * 0.06) * 6;
      const brillos = [];
      for (let x = 0; x < w; x++) {
        const y = Math.round(ry(x));
        rect(c, x, y - 4, 1, 9, '#41a6f6');
        px(c, x, y - 4, '#a7f070'); px(c, x, y - 3, '#3b5dc9'); px(c, x, y + 4, '#3b5dc9'); px(c, x, y + 5, '#257179');
        if (x % 7 === 0) brillos.push([x, y + Math.round(rnd() * 4 - 2), rnd() * 6]);
      }
      actores.push((g, t) => {
        for (const [x, y, f] of brillos) if (Math.sin(t * 2 + f) > 0.4) { g.fillStyle = '#73eff7'; g.fillRect(x, y, 2, 1); }
      });

      // camino de tierra entre los lugares
      if (pts.length) {
        const pisar = (x, y, r, col) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) px(c, x + i, y + j, col); };
        for (const [col, r] of [['#7a4419', 4], ['#e0a463', 3]]) {
          for (let i = 0; i < pts.length - 1; i++) {
            const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
            for (let k = 0; k <= n; k++) pisar(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), r, col);
          }
        }
        for (let i = 0; i < pts.length - 1; i++) {                    // piedritas
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
          for (let k = 2; k < n; k += 4) px(c, x0 + (x1 - x0) * k / n + (rnd() * 4 - 2), y0 + (y1 - y0) * k / n + (rnd() * 4 - 2), '#b86f32');
        }
      }
      if (puente) {
        const [bx, by] = puente.map(Math.round);
        rect(c, bx - 6, by - 7, 13, 15, '#1a1c2c');
        rect(c, bx - 5, by - 6, 11, 13, '#b86f32');
        for (let y = by - 6; y < by + 7; y += 2) rect(c, bx - 5, y, 11, 1, '#7a4419');
        rect(c, bx - 6, by - 7, 1, 15, '#5c3a1e'); rect(c, bx + 6, by - 7, 1, 15, '#5c3a1e');
      }
      // árboles y flores, lejos del camino
      const arboles = [];
      for (let i = 0; i < w * h / 260; i++) {
        const x = rnd() * w, y = rnd() * h;
        if (cerca(x, y, 9) || Math.abs(y - ry(x)) < 9) continue;
        arboles.push([x, y]);
      }
      arboles.sort((a, b) => a[1] - b[1]);
      for (const [x, y] of arboles) {
        rect(c, x - 3, y + 1, 7, 2, '#257179');                         // sombra
        pino(c, x, y, 9 + rnd() * 5, '#1e7a3c', '#a7f070');
      }
      for (let i = 0; i < w * h / 120; i++) {
        const x = rnd() * w, y = rnd() * h;
        if (cerca(x, y, 6) || Math.abs(y - ry(x)) < 7) continue;
        px(c, x, y, ['#ff77a8', '#ffcd75', '#f4f4f4', '#73eff7'][Math.floor(rnd() * 4)]);
      }
      // la Aldea de la Navidad: un parche de nieve con pinitos nevados (solo cuando ya llegó hasta ahí)
      const iNav = typeof NIVELES !== 'undefined' ? NIVELES.findIndex(n => n.id === 'navidad') : -1;
      if (iNav >= 0 && pts[iNav] && (window.MAPA_PROGRESO || {}).ahora >= iNav) {
        const [sx, sy] = pts[iNav].map(Math.round), R = 30;
        for (let j = -R; j <= R; j++) for (let i = -R - 8; i <= R + 8; i++) {
          const d = Math.hypot(i / 1.25, j) / R + Math.sin(i * 0.5 + j * 0.3) * 0.05;
          if (d > 1) continue;
          const x = sx + i, y = sy + j;
          if (d > 0.82 && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d) * 90) px(c, x, y, '#dfe9f2');
          else if (d <= 0.82) px(c, x, y, (x * 7 + y * 13) % 11 === 0 ? '#c7dcea' : '#f4f4f4');
        }
        if (pts.length) {                                  // el camino sigue viéndose sobre la nieve
          for (const k of [iNav - 1, iNav]) {
            const a = pts[k], b = pts[k + 1];
            if (!a || !b) continue;
            const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
            for (let q = 0; q <= n; q++) {
              const x = Math.round(a[0] + (b[0] - a[0]) * q / n), y = Math.round(a[1] + (b[1] - a[1]) * q / n);
              if (Math.hypot((x - sx) / 1.25, y - sy) > R) continue;
              for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 9) px(c, x + i, y + j, i * i + j * j > 4 ? '#94b0c2' : '#c7dcea');
            }
          }
        }
        for (const [dx, dy] of [[-30, -8], [-24, 10], [27, -12], [31, 6], [-12, 22], [16, 20]]) {
          const x = sx + dx, y = sy + dy;
          rect(c, x - 3, y + 1, 7, 2, '#94b0c2');
          pino(c, x, y, 10, '#1e7a3c', '#f4f4f4');
          px(c, x, y - 10, '#ffcd75');
        }
      }
      vineta(c, '#257179', 0.78);
      nubes(4, 0, h, 0.55, true);
      if (pts.length > 1 && pts.length === POS_MAPA.length) progresoReino(c, pts, cerca);
    },
    bosque(c) {
      franjas(c, ['#081418', '#0b1d20', '#0e2a2c', '#12383a', '#174645', '#1d5450'], 0, h * 0.72);
      estrellas(c, Math.round(w * h / 150), h * 0.45, 10);
      luna(c, colX0 + colW * 0.22, h * 0.11, Math.max(5, Math.round(colW * 0.06)));
      const capas = [
        [h * 0.62, 16, 10, '#2a6b55', '#3d8a6b'],
        [h * 0.76, 26, 14, '#174a3c', '#1e5a4a'],
        [h * 0.93, 40, 22, '#0a2019', null],
      ];
      for (const [base, alto, var_, col, luz] of capas) {
        for (let x = -6; x < w + 6; x += 5 + rnd() * 6) pino(c, x, base + rnd() * 4, alto + rnd() * var_, col, luz);
        rect(c, 0, Math.round(base) + 2, w, h, col);
      }
      // niebla
      for (let y = Math.round(h * 0.66); y < h * 0.72; y++) for (let x = (y % 2); x < w; x += 3) { c.globalAlpha = 0.25; px(c, x, y, '#73eff7'); }
      c.globalAlpha = 1;
      luciernagas(16, h * 0.3, h * 0.97);
    },
    torre(c) {
      const tx = Math.round(Math.min(colX0 + colW * 0.88, w - 9)), base = Math.round(h * 0.84);   // pegada a la derecha en móviles estrechos
      const cuarto = Math.round(h * 0.36);                  // altura del balcón
      const fuera = (x, y) => x > tx - 14 && x < tx + 14 && y > cuarto - 40;
      franjas(c, ['#140b26', '#1d1035', '#2a1846', '#3d1f5c', '#55265f', '#6e2c62'], 0, h * 0.8);
      estrellas(c, Math.round(w * h / 100), h * 0.6, 14, fuera);
      luna(c, colX0 + colW * 0.2, h * 0.15, Math.max(7, Math.round(colW * 0.1)));
      relieve(c, h * 0.8, 4, 0.05, 2, '#2a1846', '#3d1f5c');
      dibujarTorre(c, tx, base, cuarto);
      relieve(c, h * 0.9, 3, 0.07, 4, '#1a1030', '#2a1846');
      murcielagos(3);
      chispasSuben(10, ['#ff77a8', '#ffcd75', '#73eff7'], 3);
    },
    atardecer(c) {
      franjas(c, ['#1a1c2c', '#33224d', '#5d275d', '#86305a', '#b13e53', '#d65a4f', '#ef7d57'], 0, h);
      estrellas(c, Math.round(w * h / 200), h * 0.3, 6);
    },
    cine(c) {
      rect(c, 0, 0, w, h, '#1a0d16');
      for (let x = 0; x < w; x += 4) rect(c, x, 0, 1, h, '#20101b');
      // haz del proyector
      const cx = colX0 + colW / 2;
      for (let y = 0; y < h * 0.6; y++) {
        const a = colW * 0.08 + (y / (h * 0.6)) * colW * 0.42;
        for (let x = Math.round(cx - a); x < cx + a; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < 3) px(c, x, y, '#4a2a30');
      }
      // cortinas a los lados
      const cw = Math.max(9, Math.round(colW * 0.13));
      const pliegue = ['#6e1423', '#a22633', '#e43b44', '#ff7b7b', '#e43b44', '#a22633'];
      for (const [x0, x1] of [[0, colX0 + cw], [colX0 + colW - cw, w]]) {
        for (let x = x0; x < x1; x++) {
          rect(c, x, 0, 1, h, pliegue[((x - x0) % 6 + 6) % 6]);
        }
      }
      rect(c, colX0 + cw, 0, 1, h, '#1a0d16'); rect(c, colX0 + colW - cw - 1, 0, 1, h, '#1a0d16');
      // cenefa arriba con flecos dorados y bombillitas
      rect(c, 0, 0, w, 7, '#a22633'); rect(c, 0, 1, w, 1, '#e43b44');
      for (let x = 0; x < w; x += 8) for (let j = 0; j < 3; j++) rect(c, x + j, 7 + j, 8 - j * 2, 1, '#a22633');
      for (let x = 0; x < w; x += 2) px(c, x, 6, '#ffcd75');
      const focos = [];
      for (let x = 3; x < w; x += 6) focos.push(x);
      actores.push((g, t) => {
        const fase = Math.floor(t * 3) % 2;
        focos.forEach((x, i) => { g.fillStyle = (i % 2 === fase) ? '#fff3b0' : '#a85a12'; g.fillRect(x, 3, 2, 2); });
      });
      // butacas con público
      for (let fila = 0; fila < 2; fila++) {
        const y = Math.round(h - 8 - fila * 7);
        for (let x = (fila * 4) - 2; x < w; x += 8) {
          rect(c, x, y, 7, 8, fila ? '#4a1426' : '#3a0f1f'); rect(c, x, y, 7, 1, '#6e1423');
          if (rnd() < 0.45) { rect(c, x + 2, y - 4, 3, 4, '#0b0d1c'); rect(c, x + 1, y - 3, 5, 2, '#0b0d1c'); }
        }
      }
      // polvo en el haz de luz
      const polvo = Array.from({ length: 22 }, () => ({ x: cx + (rnd() - 0.5) * colW * 0.5, y: rnd() * h * 0.6, f: rnd() * 6 }));
      actores.push((g, t, dt) => {
        for (const p of polvo) {
          p.y += dt * 2; p.x += Math.sin(t + p.f) * dt * 2;
          if (p.y > h * 0.6) p.y = 0;
          g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + p.f); g.fillStyle = '#fff3b0'; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        }
        g.globalAlpha = 1;
      });
    },
    castillo(c) {
      franjas(c, ['#0b0d1c', '#111633', '#18204a', '#202c63', '#29366f'], 0, h * 0.72);
      estrellas(c, Math.round(w * h / 90), h * 0.6);
      luna(c, colX0 + colW * 0.82, h * 0.1, Math.max(5, Math.round(colW * 0.06)));
      // muralla con almenas
      const my = Math.round(h * 0.74);
      ladrillos(c, 0, my, w, h, '#3a4466', '#1a1c2c', '#4a5577');
      for (let x = 0; x < w; x += 10) { rect(c, x, my - 5, 6, 5, '#3a4466'); rect(c, x, my - 5, 6, 1, '#566c86'); rect(c, x + 6, my - 5, 1, 5, '#1a1c2c'); }
      rect(c, 0, my, w, 1, '#566c86');
      // estandartes
      for (const bx of [colX0 + colW * 0.14, colX0 + colW * 0.86].map(Math.round)) {
        rect(c, bx - 5, my + 2, 11, 1, '#7a4419');
        rect(c, bx - 4, my + 3, 9, 16, '#a22633');
        rect(c, bx - 4, my + 3, 1, 16, '#ffcd75'); rect(c, bx + 4, my + 3, 1, 16, '#ffcd75');
        for (let k = 0; k < 4; k++) rect(c, bx - 4 + k, my + 19 + k, 9 - k * 2, 1, '#a22633');
        px(c, bx, my + 8, '#ffcd75'); rect(c, bx - 1, my + 9, 3, 1, '#ffcd75'); px(c, bx, my + 10, '#ffcd75');
      }
      antorcha(c, colX0 + colW * 0.33, my + 8);
      antorcha(c, colX0 + colW * 0.67, my + 8);
      fugaces(h * 0.4);
    },
    // La Aldea de la Navidad: noche de nieve, casitas con luz y una guirnalda arriba
    invierno(c) {
      franjas(c, ['#0b0d1c', '#10183a', '#16224d', '#1d2d5e', '#26396e', '#30477d', '#3b5587'], 0, h * 0.72);
      estrellas(c, Math.round(w * h / 110), h * 0.55);
      luna(c, colX0 + colW * 0.8, h * 0.13, Math.max(6, Math.round(colW * 0.07)));
      relieve(c, h * 0.64, 6, 0.045, 1, '#94b0c2', '#c7dcea');
      for (let x = -4; x < w + 4; x += 4 + rnd() * 5) pino(c, x, h * 0.66 + rnd() * 3, 8 + rnd() * 6, '#1d4a4a', '#c7dcea');
      relieve(c, h * 0.7, 4, 0.07, 3, '#c7dcea', '#f4f4f4');
      // casitas con ventanas encendidas y humo
      const casa = (x, base, ancho, alto, pared, techo) => {
        x = Math.round(x); base = Math.round(base);
        rect(c, x - ancho / 2, base - alto, ancho, alto, pared);
        rect(c, x - ancho / 2, base - alto, ancho, 1, '#00000033');
        for (let k = 0; k <= ancho / 2 + 1; k++) rect(c, x - ancho / 2 - 1 + k, base - alto - k, ancho + 2 - k * 2, 1, k < 2 ? '#f4f4f4' : techo);
        rect(c, x + ancho / 4, base - alto - ancho / 2, 2, 4, '#5c3a1e');
        const vx = x - Math.round(ancho / 4) - 1, vy = base - alto + 2;
        rect(c, vx, vy, 3, 3, '#ffcd75'); px(c, vx + 1, vy, '#ef7d57'); px(c, vx + 1, vy + 2, '#ef7d57');
        resplandor(c, vx + 1, vy + 1, 6, '#ffcd75', 0.14);
        rect(c, x + 1, base - 4, 3, 4, '#5c3a1e'); px(c, x + 3, base - 2, '#ffcd75');
        rect(c, x - ancho / 2 - 1, base, ancho + 2, 1, '#f4f4f4');
        const hx = x + ancho / 4 + 1, hy = base - alto - ancho / 2 - 1;
        const humo = Array.from({ length: 4 }, (_, k) => ({ f: k / 4 }));
        actores.push((g, t) => {
          for (const p of humo) {
            const k = (t * 0.25 + p.f) % 1;
            g.globalAlpha = (1 - k) * 0.5; g.fillStyle = '#c7dcea';
            g.fillRect(Math.round(hx + Math.sin(t + p.f * 6) * 2 + k * 4), Math.round(hy - k * 14), 2, 2);
          }
          g.globalAlpha = 1;
        });
      };
      casa(colX0 + colW * 0.12, h * 0.75, 12, 7, '#a22633', '#5d275d');
      casa(colX0 + colW * 0.88, h * 0.76, 14, 8, '#3b5dc9', '#29366f');
      if (w > colW + 30) { casa(colX0 - 14, h * 0.74, 10, 6, '#38b764', '#1e7a3c'); casa(colX0 + colW + 14, h * 0.74, 10, 6, '#ef7d57', '#a22633'); }
      relieve(c, h * 0.8, 3, 0.05, 5, '#dfe9f2', '#f4f4f4');
      for (let y = Math.round(h * 0.8); y < h; y++) for (let x = 0; x < w; x++) if ((x * 5 + y * 3) % 23 === 0) px(c, x, y, '#c7dcea');
      // guirnalda de lucecitas arriba, de lado a lado
      const focos = [];
      for (let x = 0; x < w; x++) {
        const y = 3 + Math.round(Math.abs(Math.sin(x * Math.PI / 24)) * 5);
        px(c, x, y, '#1e4a2c');
        if (x % 6 === 3) focos.push([x, y + 1]);
      }
      const COLS = ['#e43b44', '#ffcd75', '#41a6f6', '#a7f070', '#ff77a8'];
      actores.push((g, t) => {
        const fase = Math.floor(t * 2.5);
        focos.forEach(([x, y], i) => {
          const on = (i + fase) % 3 !== 0;
          g.fillStyle = on ? COLS[i % COLS.length] : '#2b3150';
          g.fillRect(x, y, 2, 2);
          if (on) { g.globalAlpha = 0.35; g.fillRect(x - 1, y - 1, 4, 4); g.globalAlpha = 1; }
        });
      });
      // copos de nieve cayendo
      const copos = Array.from({ length: Math.round(w * h / 180) }, () => ({ x: rnd() * w, y: rnd() * h, v: 4 + rnd() * 8, f: rnd() * 6, g: rnd() < 0.2 }));
      actores.push((g, t, dt) => {
        g.fillStyle = '#f4f4f4';
        for (const p of copos) {
          p.y += p.v * dt;
          if (p.y > h + 2) { p.y = -2; p.x = Math.random() * w; }
          const x = Math.round(p.x + Math.sin(t * 0.9 + p.f) * 3), y = Math.round(p.y);
          g.globalAlpha = p.g ? 1 : 0.75;
          g.fillRect(x, y, 1, 1);
          if (p.g) { g.globalAlpha = 0.5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
        }
        g.globalAlpha = 1;
      });
    },
    // Al ganar un fragmento: rayos que giran, más claros en el centro, con un brillo
    // dorado que late detrás del trozo de carta
    magia(c) {
      rect(c, 0, 0, w, h, '#161d3d');
      const img = c.createImageData(w, h), d = img.data;
      const cx = w / 2, cy = h * 0.3, R = Math.hypot(w, h) * 0.6;   // el centro, detrás del trozo de carta
      const ang = new Float32Array(w * h), dist = new Float32Array(w * h), um = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; ang[i] = Math.atan2(y - cy, x - cx); dist[i] = Math.hypot(x - cx, y - cy); um[i] = BAYER[(y & 3) * 4 + (x & 3)];
      }
      const hex = s => [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16));
      const RAYO = ['#5b74d6', '#3b4fa8', '#2c3a80', '#222d63', '#1a2350'].map(hex);   // del centro hacia fuera
      const HUECO = ['#3b4fa8', '#2c3a80', '#222d63', '#1a2350', '#141b40'].map(hex);
      const ORO = hex('#ffcd75'), ORO2 = hex('#fff3b0');
      const radioOro = colW * 0.4;
      actores.push((g, t) => {
        const pulso = 1 + Math.sin(t * 2.2) * 0.08;
        for (let i = 0; i < w * h; i++) {
          const rayo = Math.floor((ang[i] + t * 0.12) / (Math.PI / 9) + 100) % 2;
          const v = Math.min(3.999, dist[i] / R * 4);
          let k = Math.floor(v);
          if ((v - k) * 16 > um[i]) k++;
          let col = (rayo ? RAYO : HUECO)[Math.min(4, k)];
          // brillo dorado, solo en los rayos y cerca del centro (el trozo tapa lo más fuerte)
          const o = 1 - dist[i] / (radioOro * pulso);
          if (o > 0 && rayo) { if (o > 0.55 && o * 16 > um[i] + 8) col = ORO2; else if (o * 12 > um[i] + 4) col = ORO; }
          d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      });
      chispasSuben(30, ['#ffcd75', '#fff3b0', '#f4f4f4', '#73eff7'], 7);
    },
    // El 19 de estrellas: cielo profundo con nebulosas, vía láctea y, abajo a la izquierda,
    // Stitch sentado en su colina mirando cómo se forma
    cosmos(c) {
      degradado(c, ['#05060f', '#0b0d1c', '#120f2b', '#1d1640', '#29366f', '#3b3a7a'], 0, h * 0.95);
      nebulosa(c, colX0 + colW * 0.25, h * 0.22, colW * 0.55, h * 0.2, ['#1d1640', '#33224d', '#5d275d'], 2);
      nebulosa(c, colX0 + colW * 0.8, h * 0.5, colW * 0.5, h * 0.22, ['#14214a', '#1f3a6e', '#257179'], 5);
      estrellas(c, Math.round(w * h / 70), h * 0.85, 26, (x, y) => y > h * 0.8);
      fugaces(h * 0.4);
      chispasSuben(10, ['#ff77a8', '#73eff7', '#fff3b0'], 3);
      // la colina con Stitch, en la esquina
      const fr = document.createElement('canvas'); fr.width = w; fr.height = h;
      const f = fr.getContext('2d');
      const cx = Math.round(colX0 + Math.max(36, colW * 0.29)), cima = Math.round(h * 0.95), rx = colW * 0.35;
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) / rx, y = Math.min(Math.round(h * 0.98 + Math.sin(x * 0.08) * 1.2), Math.round(cima + dx * dx * 14));
        rect(f, x, y, 1, h - y, '#0b0d1c');
        px(f, x, y, '#2c3a74'); px(f, x, y + 1, '#161d3d');
        if (rnd() < 0.4) rect(f, x, y - 1 - Math.floor(rnd() * 2), 1, 1, '#1d2650');
      }
      stitchMirando(cx, cima, 1, fr);
    },
  };

  return { iniciar, poner, tamPixel: () => P };
})();

// ---------------------------------------------------------------------
//  Efectos: estallidos de chispas encima de todo
// ---------------------------------------------------------------------
const Efectos = (() => {
  let cv = null, g = null, P = 3, parts = [], activo = false, ultimo = 0;
  const DORADO = ['#ffcd75', '#fff3b0', '#f4f4f4', '#ef7d57'];
  const FIESTA = ['#ffcd75', '#ff77a8', '#73eff7', '#a7f070', '#f4f4f4'];

  function iniciar() {
    cv = document.createElement('canvas');
    cv.id = 'efectos'; cv.className = 'pixelado';
    document.body.appendChild(cv);
    g = cv.getContext('2d');
    medir();
    window.addEventListener('resize', medir);
  }
  function medir() {
    P = Escena.tamPixel();
    cv.width = Math.ceil(window.innerWidth / P); cv.height = Math.ceil(window.innerHeight / P);
    cv.style.width = cv.width * P + 'px'; cv.style.height = cv.height * P + 'px';
  }
  function estallido(x, y, n = 18, colores = FIESTA, fuerza = 1) {
    if (!g) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (25 + Math.random() * 45) * fuerza;
      parts.push({ x: x / P, y: y / P, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20 * fuerza, vida: 0.7 + Math.random() * 0.6,
        color: colores[Math.floor(Math.random() * colores.length)], estrella: Math.random() < 0.3 });
    }
    if (!activo) { activo = true; ultimo = 0; requestAnimationFrame(cuadro); }
  }
  function en(el, n, colores, fuerza) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    estallido(r.left + r.width / 2, r.top + r.height / 2, n, colores, fuerza);
  }
  function cuadro(ahora) {
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 0;
    ultimo = ahora;
    g.clearRect(0, 0, cv.width, cv.height);
    for (const p of parts) {
      p.vy += 70 * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt;
      const x = Math.round(p.x), y = Math.round(p.y);
      g.globalAlpha = Math.min(1, p.vida * 2.5); g.fillStyle = p.color;
      if (p.estrella) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#fff'; g.fillRect(x, y, 1, 1); }
      else g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
    parts = parts.filter(p => p.vida > 0);
    if (parts.length) requestAnimationFrame(cuadro);
    else { activo = false; g.clearRect(0, 0, cv.width, cv.height); }
  }
  return { iniciar, estallido, en, DORADO, FIESTA };
})();
