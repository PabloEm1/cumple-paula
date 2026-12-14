// =====================================================================
//  El final: los fragmentos vuelan y se unen, la carta y las 19 estrellas
// =====================================================================
'use strict';

async function secuenciaFinal() {
  nivelToken = null;
  if (estado.finalVisto) { Sonido.musica('cancion'); return mostrarCarta(false); }
  Sonido.musica('final');
  await dialogo(C.final.antes);
  await unirFragmentos();
  estado.finalVisto = true; guardar();
  mostrarCarta(true);
}

// ---------------------------------------------------------------------
//  La unión de los fragmentos, en cuatro tiempos:
//   1. los trozos entran volando desde fuera y se quedan flotando, desordenados
//   2. se cargan de luz y toman impulso hacia fuera (empieza la canción)
//   3. encajan uno a uno, de arriba abajo: «clac», temblor, chispas y la
//      costura brilla y se cierra
//   4. la carta entera late, sale un rayo de luz que la cruza, rayos detrás,
//      fuegos de chispas... y el destello blanco que lleva a leerla
// ---------------------------------------------------------------------
// Anima con la Web Animations API y deja el último cuadro puesto en el estilo
function animar(el, cuadros, opciones) {
  const a = el.animate(cuadros, Object.assign({ fill: 'forwards' }, opciones));
  return a.finished.then(() => {
    const ultimo = cuadros[cuadros.length - 1];
    for (const k in ultimo) if (k !== 'offset' && k !== 'easing') el.style[k] = ultimo[k];
    a.cancel();
  }, () => {});
}

async function unirFragmentos() {
  const s = pantalla('union', `<div class="rayos"></div><div class="hoja-union"></div><div class="destello"></div>`);
  Sonido.musica(null);   // un momento de silencio mientras llegan las piezas...
  const hoja = $('.hoja-union', s), rayos = $('.rayos', s);
  const { width: W, height: H } = hoja.getBoundingClientRect();
  const n = CARTA.length, J = 9, D = 12;
  const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // bordes rotos compartidos entre piezas vecinas, para que encajen perfecto
  const bordes = [];
  for (let b = 0; b <= n; b++) {
    bordes.push(Array.from({ length: D + 1 }, (_, k) =>
      (b === 0 || b === n) ? 0 : (k % 2 ? 1 : -1) * J * (0.35 + Math.random() * 0.65)));
  }

  // dónde flota cada pieza: en otro orden, ladeadas y alternando izquierda/derecha
  const huecos = mezclar([...Array(n).keys()]);
  const flotando = [], piezas = [], cuerpos = [];
  for (let i = 0; i < n; i++) {
    const arriba = i * H / n - J, alto = H / n + 2 * J, pts = [];
    for (let k = 0; k <= D; k++) pts.push(`${(k / D * 100).toFixed(1)}% ${(i * H / n + bordes[i][k] - arriba).toFixed(1)}px`);
    for (let k = D; k >= 0; k--) pts.push(`${(k / D * 100).toFixed(1)}% ${((i + 1) * H / n + bordes[i + 1][k] - arriba).toFixed(1)}px`);
    const p = document.createElement('div');
    p.className = 'pieza-union';
    p.style.cssText = `top:${arriba}px;height:${alto}px`;
    // el trozo de carta lleva su propio texto, borroso: aún no se puede leer
    p.innerHTML = `<div class="pieza-cuerpo papel" style="background-position:0 ${-arriba}px;clip-path:polygon(${pts.join(',')})">
      <div class="pieza-texto" style="top:${J + 4}px">${esc(CARTA[i]).replace(/\n/g, '<br>')}</div></div>`;
    hoja.appendChild(p);
    piezas.push(p); cuerpos.push(p.firstElementChild);

    const centro = (i + 0.5) * H / n - H / 2;                    // centro natural, relativo al centro de la hoja
    const destinoY = (huecos[i] - (n - 1) / 2) * H * 0.2;
    const lado = huecos[i] % 2 ? 1 : -1;
    const fx = lado * W * (0.1 + Math.random() * 0.12), fy = destinoY - centro + (Math.random() - 0.5) * 16;
    const fr = lado * (8 + Math.random() * 16);
    flotando.push(`translate(${fx.toFixed(0)}px,${fy.toFixed(0)}px) rotate(${fr.toFixed(0)}deg) scale(.82)`);
    // desde fuera de la pantalla, por el lado donde se va a quedar
    const ex = lado * (window.innerWidth * 0.5 + W), ey = fy - H * 0.35 + Math.random() * H * 0.2;
    p.dataset.entrada = `translate(${ex.toFixed(0)}px,${ey.toFixed(0)}px) rotate(${(lado * (160 + Math.random() * 140)).toFixed(0)}deg) scale(.6)`;
    p.style.transform = quieto ? flotando[i] : p.dataset.entrada;
    p.style.opacity = 0;
  }
  const caja = () => hoja.getBoundingClientRect();
  const chispasEn = (fy, num, colores, fuerza) => {
    const r = caja();
    for (let k = 0; k < 3; k++) Efectos.estallido(r.left + r.width * (0.2 + k * 0.3), r.top + fy, num, colores, fuerza);
  };

  await esperar(450);                                    // que termine de destaparse la pantalla

  // ---------- 1. llegan volando y se quedan flotando ----------
  const flotes = [];
  const llegar = (p, i) => {
    p.style.opacity = 1;
    Sonido.nota(72 + [0, 2, 4, 7, 9][i % 5], 0.3);
    const ida = quieto ? Promise.resolve() :
      animar(p, [{ transform: p.dataset.entrada }, { transform: flotando[i] }],
        { duration: 750, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
    return ida.then(() => {
      const r = p.getBoundingClientRect();
      Efectos.estallido(r.left + r.width / 2, r.top + r.height / 2, 10, Efectos.DORADO, 0.6);
      if (quieto) return;
      // vaivén suave mientras esperan
      const amp = 5 + Math.random() * 4, giro = 2 + Math.random() * 3;
      flotes[i] = cuerpos[i].animate([
        { transform: `translateY(${-amp}px) rotate(${-giro}deg)` },
        { transform: `translateY(${amp}px) rotate(${giro}deg)` }],
        { duration: 1500 + Math.random() * 700, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', delay: -Math.random() * 1500 });
    });
  };
  // entran en el orden en que flotan, de arriba abajo
  const ordenEntrada = [...Array(n).keys()].sort((a, b) => huecos[a] - huecos[b]);
  const llegadas = ordenEntrada.map((i, k) => esperar(k * 260).then(() => llegar(piezas[i], k)));
  await Promise.all(llegadas);
  await esperar(650);

  // ---------- 2. se cargan de luz y toman impulso ----------
  Sonido.musica('cancion');
  Sonido.sfx('magia');
  hoja.classList.add('cargando');
  if (!quieto) {
    await Promise.all(piezas.map((p, i) => animar(p, [{ transform: flotando[i] },
      { transform: flotando[i].replace(/translate\(([-\d.]+)px,([-\d.]+)px\)/, (_, x, y) => `translate(${x * 1.35}px,${y * 1.15}px)`).replace('scale(.82)', 'scale(.78)') }],
      { duration: 520, easing: 'cubic-bezier(.4,0,.6,1)' })));
  }

  // ---------- 3. encajan una a una ----------
  const costuras = [];
  for (let i = 1; i < n; i++) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    c.setAttribute('class', 'costura-luz');
    c.setAttribute('viewBox', `0 ${i * H / n - J * 2} ${W} ${J * 4}`);
    c.setAttribute('preserveAspectRatio', 'none');
    c.style.top = `${i * H / n - J * 2}px`; c.style.height = `${J * 4}px`;
    const pts = bordes[i].map((y, k) => `${(k / D * W).toFixed(1)},${(i * H / n + y).toFixed(1)}`).join(' ');
    c.innerHTML = `<polyline points="${pts}" pathLength="1"/>`;
    hoja.appendChild(c);
    costuras[i] = c;
  }
  const temblor = (f) => hoja.animate([{ transform: 'none' }, { transform: `translate(${-3 * f}px,${2 * f}px)` },
    { transform: `translate(${3 * f}px,${-2 * f}px)` }, { transform: `translate(${-1 * f}px,${1 * f}px)` }, { transform: 'none' }],
    { duration: 240, easing: 'steps(4)' });

  const encajar = async (i, k) => {
    const p = piezas[i], cu = cuerpos[i];
    if (flotes[i]) {                                     // deja el vaivén donde iba y lo endereza
      const ahora = getComputedStyle(cu).transform;
      flotes[i].cancel();
      animar(cu, [{ transform: ahora === 'none' ? 'none' : ahora }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    }
    p.style.zIndex = 10 + k;
    if (!quieto) {
      await animar(p, [{ transform: getComputedStyle(p).transform }, { transform: 'none' }],
        { duration: 480, easing: 'cubic-bezier(.7,0,.25,1.25)' });
    } else p.style.transform = 'none';
    // ¡clac!
    Sonido.sfx('encaje');
    temblor(k === n - 1 ? 2 : 1);
    cu.animate([{ filter: 'brightness(1.25)' }, { filter: 'brightness(1)' }], { duration: 380, easing: 'ease-out' });
    for (const j of [i, i + 1]) {                        // las costuras con sus vecinas ya colocadas
      const c = costuras[j];
      if (!c || c.dataset.lista) continue;
      const vecina = j === i ? i - 1 : i + 1;
      if (!piezas[vecina].dataset.puesta) continue;
      c.dataset.lista = 1;
      c.classList.add('brilla');
      chispasEn(j * H / n, 7, Efectos.DORADO, 0.7);
    }
    p.dataset.puesta = 1;
  };
  // de arriba abajo, cada una un poco antes de que la anterior acabe
  const encajes = [];
  for (let i = 0; i < n; i++) {
    encajes.push(encajar(i, i));
    await esperar(i === 0 ? 420 : 340);
  }
  await Promise.all(encajes);
  await esperar(250);

  // ---------- 4. ¡la carta entera! ----------
  hoja.classList.remove('cargando');
  hoja.classList.add('brilla', 'completa');
  Sonido.sfx('fragmento');
  rayos.classList.add('activo');
  const r = caja();
  Efectos.estallido(r.left + r.width / 2, r.top + r.height / 2, 40, Efectos.DORADO, 1.6);
  setTimeout(() => {
    const r2 = caja();
    Efectos.estallido(r2.left + r2.width * 0.15, r2.top + r2.height * 0.2, 22, Efectos.FIESTA, 1.1);
    Efectos.estallido(r2.left + r2.width * 0.85, r2.top + r2.height * 0.3, 22, Efectos.FIESTA, 1.1);
  }, 300);
  if (!quieto) {
    hoja.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07) translateY(-6px)', offset: 0.3 }, { transform: 'scale(1.03) translateY(-4px)' }],
      { duration: 1100, easing: 'ease-out', fill: 'forwards' });
  }
  await esperar(1500);
  $('.destello', s).classList.add('activo');
  await esperar(800);
}

// ---------------------------------------------------------------------
//  La carta, en pixel art: marco con esquinas de pixel, papel con textura,
//  sello de lacre, los 5 trozos pegados con cinta y Stitch de pegatina
// ---------------------------------------------------------------------
const _texturas = {};
function texturaURL(nombre, w, h, pintar) {
  if (!_texturas[nombre]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    pintar(c.getContext('2d'), w, h);
    _texturas[nombre] = c.toDataURL();
  }
  return _texturas[nombre];
}
function azarDe(semilla) { let x = semilla; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

// papel: manchitas y fibras suaves (se repite como mosaico)
const papelURL = () => texturaURL('papel', 32, 32, (g, w, h) => {
  const r = azarDe(4217);
  g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { g.fillStyle = r() < 0.6 ? '#efe2c2' : '#fbf5e6'; g.fillRect(r() * w | 0, r() * h | 0, 1, 1); }
  for (let i = 0; i < 7; i++) { g.fillStyle = '#e9d8b0'; g.fillRect(r() * w | 0, r() * h | 0, 2, 1); }
});
// marco (border-image, 3 trozos de 8px): contorno, borde gastado, línea roja y línea dorada
const marcoURL = () => texturaURL('marco', 24, 24, (g) => {
  const COL = { 0: '#1a1c2c', 1: '#d8bf8a', 2: '#efe0bd', 3: '#f6ecd2', 4: '#b13e53', 5: '#f6ecd2', 6: '#d9a441', 7: '#f6ecd2' };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = Math.min(x, 23 - x), dy = Math.min(y, 23 - y), d = Math.min(dx, dy);
    if (d >= 8) continue;
    if (dx < 8 && dy < 8 && dx + dy < 3) continue;                 // esquina escalonada
    g.fillStyle = (dx < 8 && dy < 8 && dx + dy === 3) ? COL[0] : COL[d];
    g.fillRect(x, y, 1, 1);
  }
  // rombito dorado en cada esquina, por dentro de las líneas
  g.fillStyle = '#d9a441';
  for (const [cx, cy] of [[6, 6], [17, 6], [6, 17], [17, 17]]) { g.fillRect(cx, cy, 1, 1); }
});
// rasgadura donde se unieron dos trozos
const rasgaduraURL = () => texturaURL('rasgadura', 8, 4, (g) => {
  const Y = [1, 0, 1, 2, 3, 2, 1, 2];
  Y.forEach((y, x) => { g.fillStyle = '#cdb27c'; g.fillRect(x, y, 1, 1); g.fillStyle = '#fffaf0'; g.fillRect(x, y + 1, 1, 1); });
});

function mostrarCarta(primeraVez) {
  let k = 0;
  const parrafos = frag => frag.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    .map(p => `<p style="animation-delay:${primeraVez ? (0.6 + (k++) * 0.6).toFixed(1) : 0}s">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const trozos = CARTA.map(parrafos).filter(Boolean);
  const costura = i => `<div class="costura" style="--rasgadura:url(${rasgaduraURL()})">
      <span class="cinta" style="left:${12 + (i * 23) % 20}%;transform:rotate(${i % 2 ? 4 : -5}deg)"></span>
      <span class="cinta" style="right:${10 + (i * 17) % 18}%;transform:rotate(${i % 2 ? -3 : 6}deg)"></span></div>`;
  const s = pantalla('carta-pantalla', `
    <div class="carta-scroll">
      <article class="carta" style="--papel:url(${papelURL()});--marco:url(${marcoURL()})">
        <img class="sello pixelado" src="${spriteURL('sello')}" alt="">
        <h2>${esc(txt(C.final.tituloCarta))}</h2>
        <div class="divisor"><i></i><img class="pixelado" src="${spriteURL('corazon')}" alt=""><i></i></div>
        <div class="carta-texto">${trozos.map((t, i) => (i ? costura(i) : '') + t).join('')}</div>
        <div class="carta-pie"><img class="pegatina pixelado" src="${spriteURL('blu')}" alt=""></div>
      </article>
      <div class="carta-botones"><button class="btn">${esc(txt(C.final.botonEstrellas))}</button></div>
    </div>`);
  $('.carta-botones .btn', s).onclick = () => { Sonido.sfx('tap'); constelacion(); };
}

// 19 estrellas que forman un "19"
const PUNTOS_19 = [
  [20, 30], [29, 19], [29, 35], [29, 51], [29, 67], [29, 82], [19, 82], [39, 82],            // el 1
  [65, 19], [77, 23], [82, 35], [77, 47], [65, 51], [54, 47], [49, 35], [54, 23],            // el círculo del 9
  [81, 58], [78, 71], [69, 83],                                                              // la colita del 9
];
const LINEAS_19 = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 5], [5, 7],
  [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 8], [11, 16], [16, 17], [17, 18]];

async function constelacion() {
  const url = spriteURL('estrella');
  // la felicitación, letra a letra (cada palabra junta, para que no se parta al cambiar de línea)
  let k = 0;
  const letras = txt(C.final.felicitacion).toUpperCase().split(' ').map(p =>
    `<span class="palabra">${Array.from(p).map(l => `<span class="letra" style="--i:${k++}">${esc(l)}</span>`).join('')}</span>`).join(' ');
  const s = pantalla('constelacion', `
    <svg class="const-svg" viewBox="0 0 100 100">
      <defs><filter id="brilloLinea" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs>
      <g class="lineas" filter="url(#brilloLinea)">
        ${LINEAS_19.map(([a, b]) => `<path class="linea" pathLength="1" d="M${PUNTOS_19[a].join(' ')}L${PUNTOS_19[b].join(' ')}"/>`).join('')}
      </g>
      ${PUNTOS_19.map(([x, y]) => `<circle class="onda" cx="${x}" cy="${y}" r="7"/>`).join('')}
      ${PUNTOS_19.map(([x, y], i) => `<image class="astro19" href="${url}" x="${x - 4}" y="${y - 4}" width="8" height="8" style="image-rendering:pixelated;--d:${(i * 0.37 % 2).toFixed(2)}s"/>`).join('')}
    </svg>
    <div class="feliz"><div class="titulo-pixel">${letras}</div><p>${esc(txt(C.final.subtitulo))}</p></div>
    <div class="barra-abajo oculto"><button class="btn azul">✉ Leer la carta</button></div>`);
  const escala = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103];
  const astros = $$('.astro19', s), ondas = $$('.onda', s), svg = $('.const-svg', s);
  await esperar(700);
  // se encienden una a una, cada una con un anillo de luz
  for (let i = 0; i < astros.length; i++) {
    astros[i].classList.add('encendida');
    ondas[i].classList.add('activa');
    Sonido.nota(escala[i], 0.35);
    await esperar(200);
  }
  await esperar(300);
  // se dibujan las líneas, brillando
  Sonido.sfx('magia');
  $$('.linea', s).forEach((l, i) => { l.style.transitionDelay = `${i * 0.07}s`; l.classList.add('dibujada'); });
  await esperar(1500);
  // ¡el 19 completo!: destello, estallido de chispas y las estrellas se quedan titilando
  svg.classList.add('completa');
  const r = svg.getBoundingClientRect();
  Efectos.estallido(r.left + r.width * 0.3, r.top + r.height * 0.5, 26, Efectos.DORADO, 1.2);
  Efectos.estallido(r.left + r.width * 0.68, r.top + r.height * 0.4, 26, Efectos.FIESTA, 1.2);
  await esperar(400);
  $('.feliz', s).classList.add('visible');
  Sonido.sfx('victoria');
  confeti();
  await esperar(1500);
  if (!estado.despedidaVista) {
    await dialogo(C.final.despedida);
    estado.despedidaVista = true; guardar();
  }
  const barra = $('.barra-abajo', s);
  barra.classList.remove('oculto');
  $('.btn', barra).onclick = () => { Sonido.sfx('tap'); mostrarCarta(false); };
}

function confeti() {
  const colores = ['#ffcd75', '#ff77a8', '#73eff7', '#a7f070', '#ef7d57', '#41a6f6', '#f4f4f4'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('div');
    c.className = 'confeti';
    const dur = 2.5 + Math.random() * 2.5;
    c.style.cssText = `left:${Math.random() * 100}%;background:${azar(colores)};animation-duration:${dur}s;animation-delay:${Math.random() * 1.5}s;` +
      (Math.random() < 0.5 ? 'width:6px;height:10px;' : '');
    capas.appendChild(c);
    setTimeout(() => c.remove(), (dur + 1.6) * 1000);
  }
}
