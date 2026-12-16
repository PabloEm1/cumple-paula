// =====================================================================
//  Los niveles (minijuegos). Cada uno da un fragmento de la carta,
//  menos la Navidad, que es una parada para decorar su árbol.
// =====================================================================
'use strict';

const NIVELES = [
  { id: 'memoria', jugar: nivelMemoria },
  { id: 'borrosa', jugar: nivelBorrosa },
  { id: 'ketchup', jugar: nivelKetchup },
  { id: 'cine', jugar: nivelCine },
  { id: 'navidad', jugar: nivelNavidad, fragmento: false, terminar: postalNavidad },
  { id: 'puzzle', jugar: nivelPuzzle },
];

function pantallaNivel(id, cont, cuerpo, etiquetaPista = '💡 Pista') {
  const s = pantalla(`nivel nivel-${id}`, `
    <div class="hud"><button class="btn-mini btn-volver">◀ MAPA</button>
      <span class="hud-titulo">${esc(txt(cont.lugar).toUpperCase())}</span>${hudEstrellas(estrellasBase())}</div>
    <div class="nivel-cuerpo">${cuerpo}</div>
    ${etiquetaPista ? `<div class="barra-abajo"><button class="btn btn-pista">${etiquetaPista}</button></div>` : ''}`);
  $('.btn-volver', s).onclick = () => { Sonido.sfx('tap'); pantallaMapa(); };
  return s;
}

// Preguntas con opciones (la primera es la correcta). Se usa en niveles 2 y 4.
function jugarOpciones(s, ctl, opciones, pista, alFallar) {
  return new Promise(resolve => {
    const ops = $('.opciones', s), pistaBtn = $('.btn-pista', s);
    const correcta = opciones[0];
    ops.innerHTML = mezclar(opciones).map(o =>
      `<button class="opcion"${o === correcta ? ' data-ok="1"' : ''}>${esc(txt(o))}</button>`).join('');
    let hecho = false;
    ops.onclick = e => {
      const b = e.target.closest('.opcion');
      if (!b || b.disabled || hecho || !ctl.vivo()) return;
      if (b.dataset.ok) {
        hecho = true;
        b.classList.add('bien');
        Efectos.en(b, 20);
        $$('.opcion', ops).forEach(x => { x.disabled = true; });
        Sonido.sfx('bien');
        burbuja(azar(C.bromasAcierto), 1400);
        resolve();
      } else {
        b.classList.add('mal'); b.disabled = true;
        Sonido.sfx('error');
        burbuja(azar(C.bromasFallo), 2600);
        if (alFallar) alFallar();
      }
    };
    pistaBtn.onclick = () => {
      if (hecho) return;
      Sonido.sfx('tap');
      const malas = $$('.opcion:not([data-ok]):not(:disabled)', ops);
      if (malas.length > 1) { const m = azar(malas); m.disabled = true; m.classList.add('descartada'); }
      burbuja(pista || '¡Fíjate bien!', 3200);
    };
  });
}

// ---------------------------------------------------------------------
//  1) MEMORIA
// ---------------------------------------------------------------------
async function nivelMemoria(ctl, cont) {
  await fotosListas();
  const fotos = cont.fotos.slice(0, 8);
  const pares = fotos.length;
  const mazo = mezclar([...fotos.keys(), ...fotos.keys()]);
  const cols = pares <= 6 ? 3 : 4;
  const s = pantallaNivel('memoria', cont, `
    <div class="memoria-grid" style="--cols:${cols};--filas:${Math.ceil(mazo.length / cols)}">
      ${mazo.map((f, k) => `<button class="carta-mem" data-k="${k}"><span class="interior">
        <span class="cara dorso"></span><span class="cara frente" style="background-image:url('${esc(foto(fotos[f]))}')"></span>
      </span></button>`).join('')}
    </div>
    <p class="info">PAREJAS: <b id="pares">0</b>/${pares}</p>`);
  const pistaBtn = $('.btn-pista', s);
  await dialogo(cont.intro);
  if (!ctl.vivo()) return esperarSiempre();

  return new Promise(resolve => {
    const cartas = $$('.carta-mem', s);
    let abierta = null, bloqueo = false, encontrados = 0, fallos = 0, pistas = 3, ayudado = false;
    const pintarPista = () => { pistaBtn.textContent = pistas > 0 ? `💡 Pista (${pistas})` : 'Sin pistas'; pistaBtn.disabled = pistas <= 0; };
    pintarPista();

    // al girar, la carta se levanta un poco y su sombra se aleja (ver .girando en el CSS)
    const girar = c => {
      c.classList.remove('girando'); void c.offsetWidth; c.classList.add('girando');
      clearTimeout(c._giro); c._giro = setTimeout(() => c.classList.remove('girando'), 600);
    };
    // la pista: todas se dan la vuelta en ola, una detrás de otra, y vuelven igual
    function verTodas() {
      bloqueo = true;
      cartas.forEach((c, i) => { $('.interior', c).style.transitionDelay = `${i * 40}ms`; });
      cartas.forEach(c => c.classList.add('ver'));
      Sonido.sfx('voltear');
      setTimeout(() => { cartas.forEach(c => c.classList.remove('ver')); Sonido.sfx('voltear'); }, 1600 + cartas.length * 40);
      setTimeout(() => { cartas.forEach(c => { $('.interior', c).style.transitionDelay = ''; }); bloqueo = false; }, 2200 + cartas.length * 80);
    }
    pistaBtn.onclick = () => {
      if (bloqueo || pistas <= 0 || abierta) return;
      pistas--; pintarPista();
      burbuja(cont.pista, 1700);
      verTodas();
    };

    $('.memoria-grid', s).addEventListener('click', async e => {
      const c = e.target.closest('.carta-mem');
      if (!c || bloqueo || c === abierta || c.classList.contains('hecha')) return;
      Sonido.sfx('voltear');
      c.classList.add('abierta'); girar(c);
      if (!abierta) { abierta = c; return; }
      const a = abierta; abierta = null;
      bloqueo = true;
      await esperar(450);                                // que termine de girar antes de juzgar
      if (mazo[+a.dataset.k] === mazo[+c.dataset.k]) {
        // ¡pareja! saltan de alegría, se quedan con borde verde y una estrellita encima
        [a, c].forEach(x => { x.classList.remove('girando', 'abierta'); x.classList.add('hecha', 'acierto'); Efectos.en(x, 16); });
        setTimeout(() => [a, c].forEach(x => x.classList.remove('acierto')), 700);
        encontrados++;
        $('#pares', s).textContent = encontrados;
        Sonido.sfx('bien');
        ctl.progreso(encontrados / pares);
        if (encontrados === pares) { pistaBtn.disabled = true; await esperar(900); resolve(); }
        else bloqueo = false;
      } else {
        // no son pareja: borde rojo, tiemblan y se vuelven a dar la vuelta
        fallos++;
        [a, c].forEach(x => x.classList.add('fallo'));
        Sonido.sfx('deslizar');
        await esperar(650);
        [a, c].forEach(x => { x.classList.remove('fallo', 'abierta'); girar(x); });
        Sonido.sfx('voltear');
        await esperar(300);
        bloqueo = false;
        if (fallos >= 10 && !ayudado && ctl.vivo()) { ayudado = true; await dialogo(cont.ayuda); verTodas(); }
      }
    });
  });
}

// ---------------------------------------------------------------------
//  2) FOTO PIXELADA
// ---------------------------------------------------------------------
async function nivelBorrosa(ctl, cont) {
  await fotosListas();
  const rondas = cont.rondas;
  const s = pantallaNivel('borrosa', cont, `
    <div class="marco-foto"><canvas class="lienzo-foto"></canvas><div class="flash"></div></div>
    <p class="info">FOTO <b id="ronda">1</b>/${rondas.length}</p>
    <div class="opciones"></div>`);
  const cv = $('.lienzo-foto', s), ctx = cv.getContext('2d');
  const tam = Math.round(Math.min(cv.clientWidth || 300, 420) * (window.devicePixelRatio || 1));
  cv.width = cv.height = tam;
  const peq = document.createElement('canvas'), pctx = peq.getContext('2d');
  const NIV = [5, 8, 12, 18, 28, 44];

  function dibujar(img, bloques) {
    if (!img) { ctx.fillStyle = '#333c57'; ctx.fillRect(0, 0, tam, tam); return; }
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const lado = Math.min(iw, ih), sx = (iw - lado) / 2, sy = (ih - lado) / 2;
    if (!bloques) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tam, tam);
      return;
    }
    peq.width = peq.height = bloques;
    pctx.imageSmoothingEnabled = true;
    pctx.drawImage(img, sx, sy, lado, lado, 0, 0, bloques, bloques);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(peq, 0, 0, bloques, bloques, 0, 0, tam, tam);
  }

  const imgs = await Promise.all(rondas.map(r => cargarImagen(foto(r.foto))));
  dibujar(imgs[0], NIV[0]);
  await dialogo(cont.intro);

  for (let r = 0; r < rondas.length; r++) {
    if (!ctl.vivo()) return esperarSiempre();
    $('#ronda', s).textContent = r + 1;
    const img = imgs[r];
    let nivel = 0;
    dibujar(img, NIV[0]);
    const aclarar = () => { if (nivel < NIV.length - 1) { nivel++; dibujar(img, NIV[nivel]); } };
    const timer = setInterval(() => { if (!ctl.vivo()) return clearInterval(timer); aclarar(); }, 3500);
    await jugarOpciones(s, ctl, rondas[r].opciones, rondas[r].pista, aclarar);
    clearInterval(timer);
    dibujar(img, 0);
    const fl = $('.flash', s); fl.classList.remove('activo'); void fl.offsetWidth; fl.classList.add('activo');
    ctl.progreso((r + 1) / rondas.length);
    await esperar(1500);
  }
}

// ---------------------------------------------------------------------
//  3) LLUVIA DE KETCHUP
// ---------------------------------------------------------------------
async function nivelKetchup(ctl, cont) {
  const meta = cont.meta || 20;
  const s = pantallaNivel('ketchup', cont, `
    <div class="marcador">
      <span class="medidor-ketchup"><i id="barra"></i></span>
      <span>🍅 <b id="pts">0</b>/${meta}</span>
      <span id="modoLento"></span>
    </div>
    <div class="zona-juego"><canvas></canvas><div class="cuenta"></div></div>`, '🐢 Más lento');
  const zona = $('.zona-juego', s), cv = $('canvas', zona), ctx = cv.getContext('2d');
  const pistaBtn = $('.btn-pista', s), cuenta = $('.cuenta', s);
  const frasesMalas = cont.frasesEnsalada || cont.frasesMostaza || ['¡Puaj!'];

  // ---------- Fondo: atardecer pixelado del Valle del Ketchup ----------
  let W = 0, H = 0, u = 3, P = 3, fondo = null, sueloY = 0;
  function azarFijo(semilla) { let x = semilla; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

  function pintarFondo() {
    const w = Math.ceil(W / P), h = Math.ceil(H / P);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rnd = azarFijo(1712);
    const horizonte = Math.round(h * 0.7);

    const um = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };

    // cielo: degradado suave con tramado ordenado (sin franjas)
    const cielo = ['#1a1c2c', '#33224d', '#5d275d', '#86305a', '#b13e53', '#d65a4f', '#ef7d57', '#f7a35c', '#ffcd75'];
    const nC = cielo.length - 1;
    for (let y = 0; y < h; y++) {
      const f = Math.min(0.9999, y / horizonte) * nC, i = Math.floor(f);
      const paso = y >= horizonte ? 1 : f - i;                 // tramado en toda la franja: paso continuo
      g.fillStyle = cielo[paso >= 1 && y >= horizonte ? nC : i]; g.fillRect(0, y, w, 1);
      if (paso > 0 && paso < 1) { g.fillStyle = cielo[i + 1]; for (let x = 0; x < w; x++) if (paso * 16 > um(x, y)) g.fillRect(x, y, 1, 1); }
    }
    // estrellitas arriba
    for (let i = 0; i < w * 0.25; i++) {
      g.fillStyle = rnd() < 0.3 ? '#ffcd75' : '#f4f4f4';
      g.globalAlpha = 0.4 + rnd() * 0.6;
      g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * horizonte * 0.3), 1, 1);
    }
    g.globalAlpha = 1;
    // sol retro con rayas y un resplandor suave alrededor
    const sx = Math.round(w * 0.7), sy = Math.round(horizonte - h * 0.02), sr = Math.round(w * 0.17);
    for (let y = -sr * 2; y <= 0; y++) for (let x = -sr * 2; x <= sr * 2; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= sr || d > sr * 1.45) continue;
      if ((1 - (d - sr) / (sr * 0.45)) * 9 > um(sx + x, sy + y) + 3) px(sx + x, sy + y, '#ffe9a8');
    }
    for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) {
      const d = x * x + y * y;
      if (d > sr * sr) continue;
      if (y > 0 && ((y + 1) % 4 < Math.min(3, 1 + Math.floor(y / 5)))) continue; // rayas en la mitad de abajo
      g.fillStyle = d > (sr - 1.5) ** 2 ? '#ffcd75' : (y < -sr * 0.4 ? '#fff3b0' : '#ffe9a8');
      g.fillRect(sx + x, sy + y, 1, 1);
    }
    // colinas: muy lejanas, lejanas, medias y la cercana (donde juega)
    function colina(base, amp, frec, fase, col, borde, sombra) {
      const ys = [];
      for (let x = 0; x < w; x++) {
        const y = Math.round(base - amp * (Math.sin(x * frec + fase) * 0.6 + Math.sin(x * frec * 2.3 + fase * 2) * 0.4));
        ys.push(y);
        g.fillStyle = col; g.fillRect(x, y, 1, h - y);
        if (borde) { g.fillStyle = borde; g.fillRect(x, y, 1, 1); }
        if (sombra) { g.fillStyle = sombra; for (let k = 2; k < 6; k++) if ((6 - k) * 3 > um(x, y + k)) g.fillRect(x, y + k, 1, 1); }
      }
      return ys;
    }
    colina(horizonte - 9, 7, 0.035, 5, '#86305a', '#b13e53');
    colina(horizonte - 4, 5, 0.06, 1, '#5d275d', '#86305a');
    const media = colina(horizonte + 3, 4, 0.09, 4, '#257179', '#38b764', '#2c8a7a');
    // un granero rojo pequeñito en la colina del medio
    {
      const gx = Math.round(w * 0.38), gy = media[gx] + 1;
      g.fillStyle = '#a22633'; g.fillRect(gx - 4, gy - 6, 9, 6);
      g.fillStyle = '#6e1423'; for (let k = 0; k < 4; k++) g.fillRect(gx - 5 + k, gy - 7 - k, 11 - k * 2, 1);
      g.fillStyle = '#f4f4f4'; g.fillRect(gx - 1, gy - 4, 3, 4); px(gx, gy - 5, '#f4f4f4');
      g.fillStyle = '#a22633'; px(gx, gy - 3, '#a22633'); px(gx, gy - 1, '#a22633');
      px(gx - 3, gy - 5, '#ffcd75'); px(gx + 3, gy - 5, '#ffcd75');
    }
    const cerca = horizonte + 9;
    const suelo = h - Math.max(4, Math.round(h * 0.07));
    const verde = colina(cerca, 3, 0.05, 2, '#2f9e55', '#a7f070');
    // la pradera: de un verde algo más oscuro al fondo a uno más claro delante, con motitas
    for (let x = 0; x < w; x++) for (let y = verde[x] + 1; y < suelo; y++) {
      const f = (y - verde[x]) / (suelo - verde[x]);
      if (f * 20 > um(x, y) + 4) px(x, y, '#38b764');
      const r = rnd();
      if (r < 0.05) px(x, y, '#2a8a4a'); else if (r < 0.075) px(x, y, '#5cd17a');
    }
    // matitas de hierba (más grandes cuanto más cerca)
    for (let i = 0; i < w * 1.6; i++) {
      const x = Math.floor(rnd() * w), y = Math.floor(cerca + 3 + rnd() * (suelo - cerca - 3));
      const alto = (y - cerca) / (suelo - cerca) > 0.5 ? 2 : 1;
      px(x, y, '#1e7a3c');
      g.fillStyle = '#5cd17a'; g.fillRect(x - 1, y - alto, 1, alto); g.fillRect(x + 1, y - alto, 1, alto);
      if (alto > 1) px(x, y - 2, '#a7f070');
    }
    // florecitas
    const petalos = ['#f4f4f4', '#ff77a8', '#ffcd75', '#73eff7'];
    for (let i = 0; i < w / 5; i++) {
      const x = Math.floor(2 + rnd() * (w - 4)), y = Math.floor(cerca + 4 + rnd() * (suelo - cerca - 6));
      const c = petalos[Math.floor(rnd() * petalos.length)];
      if ((y - cerca) / (suelo - cerca) > 0.45) { px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); px(x, y + 1, c); px(x, y, '#ffcd75'); }
      else px(x, y, c);
    }
    // tomateras: una fila pequeña al fondo y otra grande delante, con su palo y muchos tomates
    function tomatera(x, y, grande) {
      if (grande) {
        g.fillStyle = '#7a4419'; g.fillRect(x, y - 9, 1, 10);                 // el palo
        g.fillStyle = '#1e7a3c'; g.fillRect(x - 3, y - 6, 7, 6); g.fillRect(x - 2, y - 8, 5, 2); g.fillRect(x - 4, y - 3, 9, 3);
        g.fillStyle = '#38b764'; g.fillRect(x - 2, y - 7, 2, 1); g.fillRect(x + 1, y - 5, 2, 1); g.fillRect(x - 3, y - 2, 2, 1);
        g.fillStyle = '#a7f070'; px(x - 2, y - 8, '#a7f070'); px(x + 2, y - 6, '#a7f070');
        const sitios = [[-2, -5], [1, -3], [-3, -1], [2, -7], [3, -1], [-1, -2]];
        for (const [dx, dy] of sitios) {
          if (rnd() < 0.18) continue;
          const maduro = rnd() < 0.82;
          g.fillStyle = maduro ? '#e43b44' : '#a7f070'; g.fillRect(x + dx, y + dy, 2, 2);
          px(x + dx, y + dy, maduro ? '#ff7b7b' : '#f2ffb0');
          if (maduro) px(x + dx + 1, y + dy + 1, '#a22633');
        }
      } else {
        g.fillStyle = '#1e7a3c'; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 1);
        g.fillStyle = '#e43b44'; px(x - 1, y - 1, '#e43b44'); px(x + 1, y, '#e43b44');
        if (rnd() < 0.6) px(x + 2, y - 1, '#e43b44');
      }
    }
    const fondoN = Math.max(6, Math.round(w / 11));
    for (let i = 0; i < fondoN; i++) tomatera(Math.round((i + 0.3 + rnd() * 0.4) * w / fondoN), cerca + 5 + Math.floor(rnd() * 3), false);
    const delanteN = Math.max(4, Math.round(w / 20));
    for (let i = 0; i < delanteN; i++) {
      const x = Math.round((i + 0.25 + rnd() * 0.5) * w / delanteN);
      tomatera(x, Math.round(cerca + (suelo - cerca) * (0.55 + rnd() * 0.25)), true);
    }
    // tomates sueltos por el suelo de la pradera
    for (let i = 0; i < w / 14; i++) {
      const x = Math.floor(2 + rnd() * (w - 4)), y = Math.floor(suelo - 2 - rnd() * 4);
      g.fillStyle = '#e43b44'; g.fillRect(x, y, 2, 2); px(x, y, '#ff7b7b'); px(x + 1, y - 1, '#1e7a3c');
    }
    // suelo de tierra con capas, piedritas y el borde de hierba que cuelga
    g.fillStyle = '#5c3a1e'; g.fillRect(0, suelo, w, h - suelo);
    for (let x = 0; x < w; x++) for (let y = suelo + 1; y < h; y++) {
      if ((y - suelo) / (h - suelo) * 14 > um(x, y) + 6) px(x, y, '#3d2714');
    }
    g.fillStyle = '#7a4419'; for (let x = 0; x < w; x += 3) g.fillRect(x + (x % 2), suelo + 2 + (x % 3), 1, 1);
    for (let i = 0; i < w / 10; i++) {
      const x = Math.floor(rnd() * w), y = suelo + 2 + Math.floor(rnd() * (h - suelo - 3));
      g.fillStyle = '#566c86'; g.fillRect(x, y, 2, 1); px(x, y, '#94b0c2');
    }
    g.fillStyle = '#38b764'; g.fillRect(0, suelo, w, 1);
    for (let x = 0; x < w; x++) if (rnd() < 0.35) px(x, suelo + 1, '#2a8a4a');
    g.fillStyle = '#a7f070'; for (let x = 0; x < w; x += 4) g.fillRect(x + Math.floor(rnd() * 3), suelo - 1, 1, 1);

    // escalar a tamaño real sin suavizar
    const f = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    f.width = Math.round(W * dpr); f.height = Math.round(H * dpr);
    const fg = f.getContext('2d');
    fg.imageSmoothingEnabled = false;
    fg.drawImage(c, 0, 0, w * P * dpr, h * P * dpr);
    // cartel de madera: "SOLO HEINZ"
    fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = Math.round(W * 0.2), base = Math.round((cerca - 1) * P);
    const tam = Math.max(7, Math.round(P * 2.6));
    fg.font = `${tam}px "Press Start 2P", monospace`;
    const bw = Math.round(fg.measureText('HEINZ').width + P * 4), bh = Math.round(tam * 2 + P * 5);
    fg.fillStyle = '#1a1c2c'; fg.fillRect(cx - P * 1.5, base - bh * 0.2, P * 3, bh * 0.9);
    fg.fillStyle = '#5c3a1e'; fg.fillRect(cx - P, base - bh * 0.2, P * 2, bh * 0.9);
    fg.fillStyle = '#1a1c2c'; fg.fillRect(cx - bw / 2 - P, base - bh - P, bw + P * 2, bh + P * 2);
    fg.fillStyle = '#b86f32'; fg.fillRect(cx - bw / 2, base - bh, bw, bh);
    fg.fillStyle = '#e0a463'; fg.fillRect(cx - bw / 2, base - bh, bw, P);
    fg.fillStyle = '#7a4419'; fg.fillRect(cx - bw / 2, base - P, bw, P);
    fg.textAlign = 'center'; fg.textBaseline = 'top';
    fg.fillStyle = '#fff1d6'; fg.fillText('SOLO', cx, base - bh + P * 2);
    fg.fillStyle = '#ffcd75'; fg.fillText('HEINZ', cx, base - bh + P * 3 + tam);
    fondo = f;
    sueloY = suelo * P;
  }

  function medir() {
    const r = zona.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    u = Math.max(2.6, Math.min(4.6, W / 105));
    P = Math.max(2, Math.round(u * 0.8));
    pintarFondo();
  }
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, esperar(1500)]);
  medir();
  ctx.drawImage(fondo, 0, 0, W, H);
  await dialogo(cont.intro);
  if (!ctl.vivo()) return esperarSiempre();
  for (const t of ['3', '2', '1', '¡YA!']) { cuenta.textContent = t; Sonido.sfx('tap'); await esperar(650); }
  cuenta.textContent = '';
  if (!ctl.vivo()) return esperarSiempre();
  medir();
  window.addEventListener('resize', () => { if (ctl.vivo()) medir(); });

  return new Promise(resolve => {
    const sp = { k: sprite('heinz'), m: sprite('ensalada'), t: sprite('heinzDorado'), p: sprite('papasCaja'), nube: sprite('nube') };
    const escala = { k: 0.72, m: 0.74, t: 0.8 };
    const caja = { w: 0, h: 0, x: W / 2, objetivo: W / 2, aplastar: 0, inclinar: 0 };
    let items = [], textos = [], parts = [], pts = 0, ultimo = 0, proxSpawn = 500;
    let lento = false, pausa = false, malas = 0, ofrecido = false, fin = false, temblor = 0, tinte = 0;
    const nubes = [0, 1, 2].map(i => ({ x: Math.random() * W, y: H * (0.08 + i * 0.12), v: 6 + i * 5, e: 0.8 + i * 0.25 }));

    function pintarLento() {
      $('#modoLento', s).textContent = lento ? '🐢' : '';
      pistaBtn.textContent = lento ? '🐇 Normal' : '🐢 Más lento';
    }
    pistaBtn.onclick = () => { lento = !lento; Sonido.sfx('tap'); pintarLento(); };

    function mover(e) {
      const r = cv.getBoundingClientRect();
      caja.objetivo = Math.max(caja.w / 2, Math.min(W - caja.w / 2, e.clientX - r.left));
    }
    cv.addEventListener('pointerdown', mover);
    cv.addEventListener('pointermove', mover);
    if (window.MODO_PRUEBA) window.__ketchup = { items: () => items, mover: x => { caja.objetivo = x; } };

    function crear() {
      const avance = pts / meta, r = Math.random();
      const tipo = r < 0.06 ? 't' : (r < 0.26 + avance * 0.12 ? 'm' : 'k');
      const e = u * escala[tipo];
      const w = sp[tipo].width * e, h = sp[tipo].height * e;
      items.push({
        tipo, w, h, x: w / 2 + Math.random() * (W - w), y: -h,
        vy: H * (0.3 + avance * 0.28) * (0.85 + Math.random() * 0.3),
        giro: (Math.random() - 0.5) * 0.7, fase: Math.random() * 6, chispa: 0,
      });
    }
    function flotante(x, y, t, color) { textos.push({ x, y, t, color, vida: 1 }); }
    function estallido(x, y, n, colores, fuerza = 1, gravedad = 900) {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const v = (140 + Math.random() * 220) * fuerza;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravedad, vida: 0.6 + Math.random() * 0.5,
          color: colores[Math.floor(Math.random() * colores.length)], t: P * (Math.random() < 0.3 ? 2 : 1) });
      }
    }

    function atrapar(it, cy) {
      caja.aplastar = 1;
      const bx = it.x, by = cy + caja.h * 0.25;
      if (it.tipo === 'm') {
        pts = Math.max(0, pts - 2); malas++; temblor = 0.3; tinte = 1;
        Sonido.sfx('ensalada'); flotante(bx, cy, '-2', '#a7f070');
        estallido(bx, by, 10, ['#38b764', '#a7f070', '#1e7a3c', '#e43b44'], 0.8);
        if (navigator.vibrate) navigator.vibrate(80);
        if (Math.random() < 0.6) burbuja(azar(frasesMalas), 1500);
        if (malas >= 3 && !lento && !ofrecido) {
          ofrecido = true; pausa = true;
          elegir(cont.ofrecerLento, ['Sí, porfa 🐢', 'No, yo puedo 💪']).then(r => {
            if (r === 0) { lento = true; pintarLento(); }
            pausa = false;
          });
        }
      } else {
        const dorado = it.tipo === 't', v = dorado ? 3 : 1;
        pts = Math.min(meta, pts + v);
        Sonido.sfx(dorado ? 'dorado' : 'ketchup');
        flotante(bx, cy, '+' + v, dorado ? '#ffcd75' : '#f4f4f4');
        estallido(bx, by, dorado ? 16 : 9, dorado ? ['#ffcd75', '#fff3b0', '#f4f4f4'] : ['#e43b44', '#a22633', '#ff7b7b']);
        if (Math.random() < 0.12) burbuja(azar(cont.frasesKetchup), 1200);
      }
      $('#pts', s).textContent = pts;
      $('#barra', s).style.width = (pts / meta * 100) + '%';
      ctl.progreso(pts / meta);
      if (pts >= meta && !fin) {
        fin = true; items = [];
        Sonido.sfx('victoria');
        for (let i = 0; i < 5; i++) setTimeout(() => estallido(W * (0.15 + Math.random() * 0.7), H * (0.25 + Math.random() * 0.3), 22, ['#e43b44', '#ffcd75', '#f4f4f4', '#a7f070'], 1.2, 500), i * 250);
        burbuja(cont.ganar, 1900);
        setTimeout(resolve, 2200);
      }
    }

    function cuadro(ahora) {
      if (!ctl.vivo()) return;
      const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 0;
      ultimo = ahora;
      requestAnimationFrame(cuadro);
      if (pausa) return;
      const factor = lento ? 0.55 : 1;
      caja.w = sp.p.width * u * 1.15; caja.h = sp.p.height * u * 1.15;
      const cy = sueloY - caja.h + P;

      if (!fin) {
        proxSpawn -= dt * 1000 * factor;
        if (proxSpawn <= 0) { crear(); proxSpawn = (950 - (pts / meta) * 400) * (0.8 + Math.random() * 0.4); }
      }
      const antes = caja.x;
      caja.x += (caja.objetivo - caja.x) * Math.min(1, dt * 22);
      const vel = dt ? (caja.x - antes) / dt : 0;
      caja.inclinar += (vel * 0.0004 - caja.inclinar) * Math.min(1, dt * 12);
      caja.inclinar = Math.max(-0.25, Math.min(0.25, caja.inclinar));
      caja.aplastar = Math.max(0, caja.aplastar - dt * 5);

      for (const it of items) {
        it.y += it.vy * dt * factor;
        const fondoIt = it.y + it.h;
        if (it.tipo === 't' && (it.chispa -= dt) <= 0) {
          it.chispa = 0.07;
          parts.push({ x: it.x + (Math.random() - 0.5) * it.w, y: it.y + Math.random() * it.h, vx: 0, vy: 30, g: 0, vida: 0.5, color: Math.random() < 0.5 ? '#fff3b0' : '#ffcd75', t: P });
        }
        if (!it.hecho && fondoIt >= cy + caja.h * 0.3 && fondoIt <= cy + caja.h * 0.95 &&
            Math.abs(it.x - caja.x) < caja.w / 2 + it.w * 0.2) {
          it.hecho = true; atrapar(it, cy);
        }
      }
      items = items.filter(it => !it.hecho && it.y < H + 10);
      for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; }
      parts = parts.filter(p => p.vida > 0);

      // ---- dibujo ----
      ctx.save();
      if (temblor > 0) { temblor -= dt; ctx.translate(Math.round((Math.random() - 0.5) * 8), Math.round((Math.random() - 0.5) * 8)); }
      ctx.drawImage(fondo, 0, 0, W, H);
      for (const n of nubes) {
        n.x += n.v * dt;
        const nw = sp.nube.width * P * n.e, nh = sp.nube.height * P * n.e;
        if (n.x > W + 10) n.x = -nw;
        ctx.globalAlpha = 0.85; ctx.drawImage(sp.nube, Math.round(n.x), Math.round(n.y), nw, nh); ctx.globalAlpha = 1;
      }
      for (const it of items) {
        ctx.save();
        ctx.translate(it.x, it.y + it.h / 2);
        ctx.rotate(it.giro * Math.sin(ahora / 300 + it.fase));
        ctx.drawImage(sp[it.tipo], -it.w / 2, -it.h / 2, it.w, it.h);
        ctx.restore();
      }
      // sombra y caja de papas (se aplasta al atrapar y se inclina al moverse)
      ctx.fillStyle = 'rgba(26,28,44,.35)';
      ctx.beginPath(); ctx.ellipse(caja.x, sueloY + P, caja.w * 0.42, P * 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(caja.x, cy + caja.h);
      ctx.rotate(caja.inclinar);
      ctx.scale(1 + caja.aplastar * 0.12, 1 - caja.aplastar * 0.14);
      ctx.drawImage(sp.p, -caja.w / 2, -caja.h, caja.w, caja.h);
      ctx.restore();
      for (const p of parts) {
        ctx.globalAlpha = Math.min(1, p.vida * 2);
        ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.t, p.t);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (tinte > 0) {
        tinte = Math.max(0, tinte - dt * 3);
        ctx.fillStyle = `rgba(56,183,100,${tinte * 0.25})`; ctx.fillRect(0, 0, W, H);
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      for (const t of textos) {
        t.vida -= dt * 1.2; t.y -= dt * 45;
        const pop = 1 + Math.max(0, t.vida - 0.8) * 3;
        ctx.font = `${Math.round(u * 4 * pop)}px "Press Start 2P", monospace`;
        ctx.globalAlpha = Math.max(0, Math.min(1, t.vida * 1.5));
        ctx.fillStyle = '#1a1c2c'; ctx.fillText(t.t, t.x + 2, t.y + 2);
        ctx.fillStyle = t.color; ctx.fillText(t.t, t.x, t.y);
      }
      ctx.globalAlpha = 1;
      textos = textos.filter(t => t.vida > 0);
    }
    requestAnimationFrame(cuadro);
  });
}

// ---------------------------------------------------------------------
//  4) CINE ENCANTADO (emojis)
// ---------------------------------------------------------------------
async function nivelCine(ctl, cont) {
  const lista = cont.pelis || [];
  const n = Math.min(cont.cuantas || 5, lista.length);
  const elegidas = mezclar(lista).slice(0, n);
  const s = pantallaNivel('cine', cont, `
    <div class="pantalla-cine"><div class="lienzo-cine"><p class="resumen-cine"></p></div></div>
    <p class="info">PELI <b id="num">1</b>/${n}</p>
    <div class="opciones"></div>`);
  const resumen = $('.resumen-cine', s);
  await dialogo(cont.intro);

  // Stitch "proyecta" el resumen letra a letra
  let maquina = null;
  function proyectar(texto) {
    clearInterval(maquina);
    const letras = Array.from(texto);
    let k = 0;
    resumen.textContent = '';
    resumen.classList.remove('entra'); void resumen.offsetWidth; resumen.classList.add('entra');
    maquina = setInterval(() => {
      k += 2; resumen.textContent = letras.slice(0, k).join('');
      if (k % 6 === 0) Sonido.sfx('texto');
      if (k >= letras.length || !ctl.vivo()) clearInterval(maquina);
    }, 28);
  }

  for (let i = 0; i < n; i++) {
    if (!ctl.vivo()) return esperarSiempre();
    $('#num', s).textContent = i + 1;
    const p = elegidas[i];
    const otras = mezclar(lista.filter(x => x !== p).map(x => x.titulo)).slice(0, 3);
    proyectar(txt(p.resumen));
    await jugarOpciones(s, ctl, [p.titulo, ...otras], p.pista);
    clearInterval(maquina); resumen.textContent = txt(p.resumen);
    ctl.progreso((i + 1) / (n + 1));
    await esperar(1300);
  }
  if (!ctl.vivo()) return esperarSiempre();
  if (cont.top10 && lista.length) await marquesinaTop(s, ctl, cont.top10, lista);
}

// El remate del cine: la marquesina enseña su top 10, uno a uno
async function marquesinaTop(s, ctl, t, lista) {
  $('.opciones', s).innerHTML = '';
  $('.info', s).textContent = '★ ★ ★';
  const barra = $('.barra-abajo', s); if (barra) barra.classList.add('oculto');
  await dialogo(t.antes);
  if (!ctl.vivo()) return;
  const lienzo = $('.lienzo-cine', s);
  lienzo.classList.add('top');
  lienzo.innerHTML = `<div class="top-titulo">${esc(txt(t.titulo || 'TOP 10').toUpperCase())}</div>
    <ol class="top-lista">${lista.map((_, i) => `<li><b>${i + 1}</b><span>· · ·</span></li>`).join('')}</ol>`;
  Efectos.en($('.top-titulo', lienzo), 20, Efectos.DORADO, 0.9);
  const filas = $$('.top-lista li', lienzo);
  const notas = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  await esperar(700);
  for (let i = 0; i < filas.length; i++) {
    if (!ctl.vivo()) return;
    $('span', filas[i]).textContent = txt(lista[i].titulo);
    filas[i].classList.add('sale');
    Sonido.nota(notas[i % notas.length], 0.3);
    await esperar(480);
  }
  Sonido.sfx('victoria');
  Efectos.en(lienzo, 45, Efectos.FIESTA, 1.5);
  ctl.progreso(1);
  await esperar(1400);
  await dialogo(t.despues);
}

// ---------------------------------------------------------------------
//  5) ROMPECABEZAS DESLIZANTE
// ---------------------------------------------------------------------
async function nivelPuzzle(ctl, cont) {
  await fotosListas();
  const N = 3, TOTAL = N * N, HUECO = TOTAL - 1;
  const src = await imagenCuadrada(foto(cont.foto));
  if (!ctl.vivo()) return esperarSiempre();

  const pos = [...Array(TOTAL).keys()]; // pos[ficha] = casilla donde está
  let pila = [HUECO];                   // camino del hueco (para que Stitch pueda resolverlo)
  const ady = (a, b) => Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N) === 1;
  function moverCelda(c) {
    const h = pos[HUECO];
    if (!ady(c, h)) return false;
    pos[pos.indexOf(c)] = h; pos[HUECO] = c;
    if (pila.length >= 2 && pila[pila.length - 2] === c) pila.pop(); else pila.push(c);
    return true;
  }
  const resuelto = () => pos.every((c, t) => c === t);
  do {
    let previa = -1;
    for (let k = 0; k < 70; k++) {
      const h = pos[HUECO];
      const vecinas = [...Array(TOTAL).keys()].filter(c => ady(c, h) && c !== previa);
      previa = h; moverCelda(azar(vecinas));
    }
  } while (resuelto());

  const s = pantallaNivel('puzzle', cont, `
    <div class="puzzle" style="--n:${N}">
      ${Array.from({ length: TOTAL - 1 }, (_, t) => `<div class="ficha" data-t="${t}" style="--c:${pos[t] % N};--r:${Math.floor(pos[t] / N)};background-image:url('${src}');background-position:${(t % N) * 100 / (N - 1)}% ${Math.floor(t / N) * 100 / (N - 1)}%"><span class="num">${t + 1}</span></div>`).join('')}
      <div class="ver-foto" style="background-image:url('${src}')"></div>
    </div>
    <p class="info">MOVIMIENTOS: <b id="movs">0</b></p>`, '👁 Ver foto');
  const tablero = $('.puzzle', s), pistaBtn = $('.btn-pista', s);
  const fichas = $$('.ficha', s);
  const pintar = () => fichas.forEach(f => {
    const t = +f.dataset.t;
    f.style.setProperty('--c', pos[t] % N); f.style.setProperty('--r', Math.floor(pos[t] / N));
  });

  await dialogo(cont.intro);
  await dialogo(C.parchis.antes);
  const r = await elegir(C.parchis.pregunta, C.parchis.opciones.map(o => o.texto));
  await dialogo(C.parchis.opciones[r].respuesta);
  await dialogo(cont.instrucciones);
  if (!ctl.vivo()) return esperarSiempre();

  return new Promise(resolve => {
    let movs = 0, ofrecido = false, ocupado = false;
    async function ganar() {
      ocupado = true;
      tablero.classList.add('resuelto', 'viendo');
      Sonido.sfx('victoria');
      Efectos.en(tablero, 50, Efectos.FIESTA, 1.6);
      await esperar(1800);
      resolve();
    }
    async function resolverSolo() {
      ocupado = true;
      const ms = Math.max(70, Math.min(200, 5000 / Math.max(1, pila.length)));
      while (pila.length > 1) {
        if (!ctl.vivo()) return;
        moverCelda(pila[pila.length - 2]); pintar(); Sonido.sfx('deslizar');
        await esperar(ms);
      }
      ganar();
    }
    tablero.addEventListener('click', async e => {
      const f = e.target.closest('.ficha');
      if (!f || ocupado) return;
      if (!moverCelda(pos[+f.dataset.t])) return;
      Sonido.sfx('deslizar');
      movs++; $('#movs', s).textContent = movs;
      pintar();
      if (resuelto()) return ganar();
      if (movs >= 120 && !ofrecido) {
        ofrecido = true; ocupado = true;
        const r = await elegir(cont.ofrecerAyuda, ['Sí, ayúdame 🙏', 'No, yo puedo 💪']);
        ocupado = false;
        if (r === 0) resolverSolo();
      }
    });
    pistaBtn.onclick = () => {
      if (ocupado) return;
      Sonido.sfx('tap');
      tablero.classList.add('viendo', 'numeros');
      setTimeout(() => { if (!tablero.classList.contains('resuelto')) tablero.classList.remove('viendo'); }, 1800);
    };
  });
}

// ---------------------------------------------------------------------
//  6) ALDEA DE LA NAVIDAD: decorar su propio árbol, a su gusto (sin reto)
// ---------------------------------------------------------------------
const ARBOL = {
  W: 80, H: 100, CX: 40,
  PUNTA: [40, 9],                                            // donde va la estrella (su centro)
  PISOS: [[57, 83, 10, 35], [40, 66, 7, 28], [24, 49, 4, 20], [11, 33, 0, 13]], // [arriba, abajo, medio ancho arriba, medio ancho abajo]
  SUELO: [6, 74, 87, 95],                                    // zona de los regalos: x0, x1, y0, y1
};
// tipo: 'rama' (en el árbol), 'punta' (la estrella) o 'suelo' (los regalos)
const ADORNOS = [
  { t: 'estrella', tipo: 'punta' },
  { t: 'bolaRoja' }, { t: 'bolaDorada' }, { t: 'bolaAzul' }, { t: 'bolaRosa' }, { t: 'bolaPlata' }, { t: 'bolaMorada' },
  { t: 'corazon' }, { t: 'baston' }, { t: 'campana' }, { t: 'copo' }, { t: 'galleta' },
  { t: 'regaloRojo', tipo: 'suelo' }, { t: 'regaloAzul', tipo: 'suelo' }, { t: 'regaloVerde', tipo: 'suelo' }, { t: 'regaloRosa', tipo: 'suelo' },
];
const tipoAdorno = t => (ADORNOS.find(a => a.t === t) || {}).tipo || 'rama';

// El árbol sin adornos (se dibuja una vez) + por dónde se pueden colgar cosas
let _arbol = null;
function arbolBase() {
  if (_arbol) return _arbol;
  const { W, H, CX, PISOS } = ARBOL;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const rama = new Uint8Array(W * H), solido = new Uint8Array(W * H);
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };

  // montoncito de nieve
  for (let y = 84; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - CX) / 36, (y - 92) / 6.5);
    if (d <= 1) px(x, y, d > 0.86 ? '#c7dcea' : ((x * 3 + y * 7) % 13 ? '#f4f4f4' : '#dfe9f2'));
  }
  // tronco
  for (let y = 78; y < 91; y++) for (let x = CX - 4; x < CX + 4; x++) {
    px(x, y, x < CX - 2 ? '#b86f32' : x > CX + 1 ? '#5c3a1e' : '#7a4419'); solido[y * W + x] = 1;
  }
  // los pisos, de abajo arriba (cada uno tapa un poco al de abajo)
  PISOS.forEach(([y0, y1, a0, a1], k) => {
    for (let x = CX - a1 - 1; x <= CX + a1 + 1; x++) {
      const dx = Math.abs(x - CX);
      const fondo = y1 - Math.round(2 * Math.abs(Math.sin((x - CX) * Math.PI / 6)));   // borde de abajo ondulado
      for (let y = y0; y <= fondo; y++) {
        const a = a0 + (a1 - a0) * (y - y0) / (y1 - y0) - ((y >> 1) % 2);
        if (dx > a) continue;
        const u = (x - CX) / Math.max(1, a) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.35;
        let col = u < -0.5 ? '#38b764' : u > 0.45 ? '#14532d' : '#1e7a3c';
        if (col === '#1e7a3c' && (x * 31 + y * 17) % 19 === 0) col = '#2fa35a';
        if (y === fondo && fondo >= y1 - 1) col = '#f4f4f4';                       // nieve en las puntas
        else if (y === fondo - 1 && fondo === y1) col = '#c7dcea';
        px(x, y, col);
        rama[y * W + x] = 1; solido[y * W + x] = 1;
      }
      // sombrita del piso de arriba sobre el de abajo
      if (k > 0 && rama[(fondo + 1) * W + x] && dx <= a1) px(x, fondo + 1, '#0f3d24');
    }
  });
  // contorno oscuro
  g.fillStyle = '#1a1c2c';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solido[y * W + x]) continue;
    if ((x > 0 && solido[y * W + x - 1]) || (x < W - 1 && solido[y * W + x + 1]) ||
        (y > 0 && solido[(y - 1) * W + x]) || (y < H - 1 && solido[(y + 1) * W + x])) g.fillRect(x, y, 1, 1);
  }
  // puntos donde un adorno cabe entero dentro del árbol
  const dentro = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    let ok = true;
    for (let j = -2; j <= 2 && ok; j++) for (let i = -2; i <= 2; i++) if (!rama[(y + j) * W + x + i]) { ok = false; break; }
    if (ok && y > 14) dentro.push([x, y]);
  }
  // guirnalda de luces: una por piso, cruzada y un poco caída
  const cable = [], focos = [];
  PISOS.forEach(([y0, y1, a0, a1], k) => {
    const m = 0.58, ym = y0 + (y1 - y0) * m, am = a0 + (a1 - a0) * m;
    const dir = k % 2 ? 1 : -1, xa = CX - am, xb = CX + am;
    for (let x = Math.round(xa); x <= xb; x++) {
      const q = (x - xa) / (xb - xa);
      const y = Math.round(ym + dir * (q - 0.5) * 7 + Math.sin(q * Math.PI) * 3);
      if (!rama[y * W + x]) continue;
      cable.push([x, y]);
      if (x % 5 === 0) focos.push([x, y + 1]);
    }
  });
  return (_arbol = { cv, rama, dentro, cable, focos });
}

// Pinta el árbol con sus adornos en un lienzo (en pixeles del árbol, desde ox, oy)
function pintarArbol(g, adornos, luces, t, ox = 0, oy = 0, arrastrado = null) {
  const A = arbolBase();
  g.drawImage(A.cv, ox, oy);
  if (luces) {
    g.fillStyle = '#1a1c2c';
    for (const [x, y] of A.cable) g.fillRect(ox + x, oy + y, 1, 1);
    const COLS = ['#e43b44', '#ffcd75', '#41a6f6', '#ff77a8', '#a7f070', '#f4f4f4'];
    const fase = Math.floor(t * 2.2);
    A.focos.forEach(([x, y], i) => {
      const on = (i + fase) % 4 !== 0;
      g.fillStyle = on ? COLS[i % COLS.length] : '#3a4466';
      if (on) { g.globalAlpha = 0.3; g.fillRect(ox + x - 1, oy + y - 1, 3, 3); g.globalAlpha = 1; }
      g.fillRect(ox + x, oy + y, 1, 1);
    });
  }
  const dibujar = a => {
    const sp = sprite(a[0]);
    // la estrella siempre en la punta (aunque se guardara en otra posición con la estrella antigua)
    const [x, y] = a[0] === 'estrella' ? ARBOL.PUNTA : [a[1], a[2]];
    g.drawImage(sp, Math.round(ox + x - sp.width / 2), Math.round(oy + y - sp.height / 2));
  };
  const enRama = adornos.filter(a => a !== arrastrado && tipoAdorno(a[0]) === 'rama');
  const suelo = adornos.filter(a => a !== arrastrado && tipoAdorno(a[0]) === 'suelo').sort((a, b) => a[2] - b[2]);
  enRama.forEach(dibujar);
  const est = adornos.find(a => a[0] === 'estrella');
  if (est) {
    const [x, y] = ARBOL.PUNTA;
    dibujar(est);
    const b = (Math.sin(t * 3) + 1) / 2;                    // la estrella brilla
    g.globalAlpha = 0.25 + b * 0.5; g.fillStyle = '#fff3b0';
    g.fillRect(ox + x, oy + y - 11 - Math.round(b * 2), 1, 2 + Math.round(b * 2));
    g.fillRect(ox + x - 12 - Math.round(b * 2), oy + y - 1, 2 + Math.round(b * 2), 1);
    g.fillRect(ox + x + 11, oy + y - 1, 2 + Math.round(b * 2), 1);
    g.globalAlpha = 1;
  }
  suelo.forEach(dibujar);
  if (arrastrado) dibujar(arrastrado);
}

async function nivelNavidad(ctl, cont) {
  const { W, H, PUNTA, SUELO } = ARBOL;
  const A = arbolBase();
  const guardado = estado.arbol || {};
  const adornos = (guardado.adornos || []).filter(a => Array.isArray(a) && ADORNOS.some(d => d.t === a[0]));
  let luces = guardado.luces !== false;
  const guardarArbol = () => { estado.arbol = { adornos, luces }; guardar(); };

  Sonido.musica('navidad');
  const s = pantallaNivel('navidad', cont, `
    <div class="arbol-zona"><canvas class="arbol-lienzo pixelado" width="${W}" height="${H}"></canvas></div>
    <div class="herramientas">
      <button class="btn-mini" data-h="deshacer">↩ DESHACER</button>
      <button class="btn-mini" data-h="luces"></button>
      <button class="btn-mini" data-h="borrar">🗑 BORRAR TODO</button>
    </div>
    <div class="bandeja">${ADORNOS.map(a => `<button class="adorno-btn" data-t="${a.t}"><img class="pixelado" src="${spriteURL(a.t)}" alt=""></button>`).join('')}</div>`,
    '✨ ¡Listo!');
  const zona = $('.arbol-zona', s), cv = $('.arbol-lienzo', s), g = cv.getContext('2d');
  const listoBtn = $('.btn-pista', s), lucesBtn = $('[data-h="luces"]', s);
  g.imageSmoothingEnabled = false;

  // el lienzo ocupa todo lo que puede sin deformarse
  function medir() {
    const r = zona.getBoundingClientRect();
    const e = Math.max(1, Math.min(r.width / W, r.height / H));
    cv.style.width = Math.floor(W * e) + 'px'; cv.style.height = Math.floor(H * e) + 'px';
  }
  medir();
  if (window.ResizeObserver) new ResizeObserver(() => { if (ctl.vivo()) medir(); }).observe(zona);
  else window.addEventListener('resize', () => { if (ctl.vivo()) medir(); });

  let elegido = 'bolaRoja', arrastre = null, ocupado = false, puestos = 0;
  const dichos = new Set();
  const tieneEstrella = () => adornos.some(a => a[0] === 'estrella');
  function pintarBandeja() {
    $$('.adorno-btn', s).forEach(b => {
      b.classList.toggle('elegido', b.dataset.t === elegido);
      b.classList.toggle('usado', b.dataset.t === 'estrella' && tieneEstrella());
    });
    lucesBtn.textContent = luces ? '💡 LUCES' : '💡 SIN LUCES';
    lucesBtn.classList.toggle('encendido', luces);
  }
  pintarBandeja();

  // pixel del árbol bajo el dedo
  function aArbol(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }
  function enPantalla(x, y) {
    const r = cv.getBoundingClientRect();
    return [r.left + x / W * r.width, r.top + y / H * r.height];
  }
  // el punto del árbol más cercano donde cabe un adorno (o null si está muy lejos)
  function encajar(x, y) {
    let mejor = null, dm = 13 * 13;
    for (const p of A.dentro) {
      const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
      if (d < dm) { dm = d; mejor = p; }
    }
    return mejor && [...mejor];
  }
  const alSuelo = (x, y) => [Math.round(Math.max(SUELO[0], Math.min(SUELO[1], x))), Math.round(Math.max(SUELO[2], Math.min(SUELO[3], y)))];
  function tocado(x, y) {
    for (let k = adornos.length - 1; k >= 0; k--) {
      const a = adornos[k];
      if (a[0] === 'estrella') continue;
      const sp = sprite(a[0]);
      if (Math.abs(x - a[1]) <= sp.width / 2 + 1.5 && Math.abs(y - a[2]) <= sp.height / 2 + 1.5) return a;
    }
    return null;
  }

  function ponerEstrella() {
    if (tieneEstrella()) return;
    adornos.push(['estrella', PUNTA[0], PUNTA[1]]);
    guardarArbol(); pintarBandeja();
    Sonido.sfx('colgar');
    const [x, y] = enPantalla(PUNTA[0], PUNTA[1]);
    Efectos.estallido(x, y, 30, Efectos.DORADO, 1.2);
    ctl.progreso(1);                                       // ¡una de las 19 estrellas!
    burbuja(cont.estrella, 3200);
  }
  function comentar(t) {
    const unaVez = (clave, frases) => { if (!dichos.has(clave) && frases && frases.length) { dichos.add(clave); burbuja(azar(frases), 2400); return true; } };
    if (t === 'galleta' && unaVez('galleta', cont.frasesGalleta)) return;
    if (tipoAdorno(t) === 'suelo' && unaVez('regalo', cont.frasesRegalo)) return;
    if (puestos % 6 === 0 && Math.random() < 0.7) burbuja(azar(cont.frases || ['¡Qué bonito! ✨']), 2000);
  }

  function colocar(t, x, y) {
    if (tipoAdorno(t) === 'punta') {
      if (tieneEstrella()) burbuja(cont.yaEstrella || '¡La estrella ya está en la punta! ⭐', 1800);
      else ponerEstrella();
      return;
    }
    if (adornos.length >= 140) { burbuja(cont.lleno || '¡El árbol ya no aguanta más adornos! 😅', 2000); return; }
    const p = tipoAdorno(t) === 'suelo' ? alSuelo(x, y) : encajar(x, y);
    if (!p) { Sonido.sfx('error'); burbuja(cont.fuera || '¡Ponlo en el árbol! 🎄', 1500); return; }
    adornos.push([t, p[0], p[1]]);
    guardarArbol();
    Sonido.sfx('colgar');
    puestos++; comentar(t);
  }

  cv.addEventListener('pointerdown', e => {
    if (ocupado || !ctl.vivo()) return;
    const [x, y] = aArbol(e);
    const a = tocado(x, y);
    if (a) {                                                // agarrar un adorno para moverlo
      arrastre = a; arrastre.dedo = [a[1] - x, a[2] - y];   // para que no salte al dedo
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      Sonido.sfx('tap');
      return;
    }
    colocar(elegido, x, y);
  });
  cv.addEventListener('pointermove', e => {
    if (!arrastre) return;
    const [x, y] = aArbol(e);
    arrastre[1] = x + arrastre.dedo[0]; arrastre[2] = y + arrastre.dedo[1];
  });
  const soltar = () => {
    if (!arrastre) return;
    const a = arrastre; arrastre = null;
    const x = a[1], y = a[2];
    const fuera = x < -2 || x > W + 2 || y < -2 || y > H + 2;
    const p = fuera ? null : (tipoAdorno(a[0]) === 'suelo' ? (y > 60 ? alSuelo(x, y) : null) : encajar(x, y));
    const k = adornos.indexOf(a);
    if (k >= 0) adornos.splice(k, 1);
    if (p) { adornos.push([a[0], p[0], p[1]]); Sonido.sfx('colgar'); }
    else {
      Sonido.sfx('quitar');
      const [sx, sy] = enPantalla(Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y)));
      Efectos.estallido(sx, sy, 8, ['#f4f4f4', '#c7dcea'], 0.6);
    }
    guardarArbol();
  };
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);

  $('.bandeja', s).addEventListener('click', e => {
    const b = e.target.closest('.adorno-btn');
    if (!b || ocupado) return;
    Sonido.sfx('tap');
    if (tipoAdorno(b.dataset.t) === 'punta') { colocar('estrella'); return; }   // la estrella va sola a la punta
    elegido = b.dataset.t; pintarBandeja();
  });
  $('.herramientas', s).addEventListener('click', async e => {
    const b = e.target.closest('[data-h]');
    if (!b || ocupado) return;
    Sonido.sfx('tap');
    if (b.dataset.h === 'luces') { luces = !luces; guardarArbol(); pintarBandeja(); }
    else if (b.dataset.h === 'deshacer') {
      if (!adornos.length) return;
      adornos.pop(); guardarArbol(); pintarBandeja(); Sonido.sfx('quitar');
    } else if (b.dataset.h === 'borrar') {
      if (!adornos.length) return;
      ocupado = true;
      const r = await elegir(cont.preguntaBorrar || '¿Quito todos los adornos?', ['Sí, empiezo de nuevo', 'No, déjalos']);
      ocupado = false;
      if (r === 0) { adornos.length = 0; guardarArbol(); pintarBandeja(); Sonido.sfx('quitar'); }
    }
  });

  // animación: lucecitas que parpadean y la estrella que brilla
  let ultimo = 0;
  (function cuadro(ahora) {
    if (!ctl.vivo()) return;
    requestAnimationFrame(cuadro);
    if (ahora - ultimo < 80) return;
    ultimo = ahora;
    g.clearRect(0, 0, W, H);
    pintarArbol(g, adornos, luces, ahora / 1000, 0, 0, arrastre);
  })(0);

  await dialogo(cont.intro);
  if (!ctl.vivo()) return esperarSiempre();

  return new Promise(resolve => {
    listoBtn.onclick = async () => {
      if (ocupado) return;
      ocupado = true;
      Sonido.sfx('tap');
      const r = await elegir(cont.confirmar || '¿Terminaste tu árbol?', ['¡Sí, quedó precioso! 🎄', 'No, sigo decorando']);
      if (r !== 0 || !ctl.vivo()) { ocupado = false; return; }
      if (!tieneEstrella()) {
        await dialogo(cont.sinEstrella);
        if (!ctl.vivo()) return;
        ponerEstrella();
        await esperar(1600);
      }
      Sonido.sfx('victoria');
      Efectos.en(cv, 40, Efectos.FIESTA, 1.4);
      await esperar(1200);
      resolve(await postalArbol(adornos, luces, cont));
    };
  });
}

// La postal con su árbol, para que se la pueda guardar
async function postalArbol(adornos, luces, cont = {}) {
  const E = 6, W = 96, H = 136, ARRIBA = 22, { W: AW } = ARBOL;
  const f = document.createElement('canvas'); f.width = W; f.height = H;
  const g = f.getContext('2d');
  const cielo = ['#0b0d1c', '#10183a', '#16224d', '#1d2d5e', '#26396e', '#30477d', '#3b5587'];
  cielo.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, Math.floor(i * H / cielo.length), W, Math.ceil(H / cielo.length) + 1); });
  let x = 1712;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.4 + rnd() * 0.6; g.fillStyle = rnd() < 0.3 ? '#ffcd75' : '#f4f4f4'; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1); }
  g.globalAlpha = 1;
  g.fillStyle = '#dfe9f2'; g.fillRect(0, H - 18, W, 18);
  g.fillStyle = '#f4f4f4'; for (let i = 0; i < W; i++) g.fillRect(i, H - 18 - Math.round(Math.abs(Math.sin(i * 0.2)) * 2), 1, 3);
  pintarArbol(g, adornos, luces, 0.3, (W - AW) / 2, ARRIBA);
  // marco
  g.fillStyle = '#1a1c2c'; g.fillRect(0, 0, W, 2); g.fillRect(0, H - 2, W, 2); g.fillRect(0, 0, 2, H); g.fillRect(W - 2, 0, 2, H);
  g.fillStyle = '#ffcd75'; g.fillRect(2, 2, W - 4, 1); g.fillRect(2, H - 3, W - 4, 1); g.fillRect(2, 2, 1, H - 4); g.fillRect(W - 3, 2, 1, H - 4);

  const cv = document.createElement('canvas'); cv.width = W * E; cv.height = H * E;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(f, 0, 0, W * E, H * E);
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, esperar(1500)]);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const letrero = (texto, y, tam, col) => {
    c.font = `${tam}px "Press Start 2P", monospace`;
    c.fillStyle = '#1a1c2c'; c.fillText(texto, W * E / 2 + E / 2 + 2, y + E / 2 + 2);
    c.fillStyle = '#b13e53'; c.fillText(texto, W * E / 2 + E / 2, y + E / 2);
    c.fillStyle = col; c.fillText(texto, W * E / 2, y);
  };
  // el texto de arriba, partido en renglones parejos
  const palabras = txt(cont.textoPostal || '¡Tu árbol ya está listo para esta Navidad!').toUpperCase().split(/\s+/);
  const max = Math.floor((W - 10) / 3), total = palabras.join(' ').length;
  const limite = Math.min(max, Math.ceil(total / Math.ceil(total / max)) + 3);
  const renglones = [''];
  for (const p of palabras) {
    const r = renglones[renglones.length - 1];
    if (r && (r + ' ' + p).length > limite) renglones.push(p); else renglones[renglones.length - 1] = r ? r + ' ' + p : p;
  }
  const alto = 6, y0 = (ARRIBA - 2) / 2 - (renglones.length - 1) * alto / 2;
  renglones.forEach((r, i) => letrero(r, (y0 + i * alto) * E, 3 * E, '#ffcd75'));
  letrero(`${txt(cont.piePostal || '{nombre} · Navidad').toUpperCase()} ${new Date().getFullYear()}`, (H - 7) * E, 3 * E, '#f4f4f4');
  try { return cv.toDataURL('image/png'); } catch (_) { return ''; }
}

async function postalNavidad(src, cont) {
  const s = pantalla('postal', `
    <div class="titulo-pixel">¡TU ÁRBOL!</div>
    ${src ? `<img class="postal-img" src="${src}" alt="Tu árbol de Navidad">` : ''}
    <p class="nota">${esc(txt(cont.notaPostal || 'Toca GUARDAR para quedarte la postal 📷'))}</p>
    <div class="barra-abajo">
      ${src ? '<button class="btn azul btn-guardar">📷 Guardar</button>' : ''}
      <button class="btn btn-seguir oculto">Continuar ▶</button>
    </div>`);
  Sonido.sfx('fragmento');
  await esperar(900);
  Efectos.en($('.postal-img', s) || s, 40, Efectos.FIESTA, 1.3);
  await esperar(300);
  await dialogo(cont.final);
  const guardarBtn = $('.btn-guardar', s);
  if (guardarBtn) guardarBtn.onclick = () => {
    Sonido.sfx('tap');
    const a = document.createElement('a');
    a.href = src; a.download = `arbol-de-${txt(C.nombre).toLowerCase()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  };
  const b = $('.btn-seguir', s);
  b.classList.remove('oculto');
  b.onclick = () => { Sonido.sfx('tap'); pantallaMapa(); };
}
