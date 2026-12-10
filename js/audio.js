// =====================================================================
//  Sonido 8-bit generado por código + la canción de la carta (archivo en musica/)
// =====================================================================
'use strict';

const Sonido = (() => {
  let ctx = null, master = null, bus = null, bufRuido = null;
  let activo = localStorage.getItem('paula19_sonido') !== 'no';
  let pistaPedida = null, pistaActual = null, timer = null, t0 = 0, paso = 0;

  const f = n => 440 * Math.pow(2, (n - 69) / 12);

  // Música original 8-bit. Dos formas de escribirla:
  //  • aventura / navidad / final: notas MIDI en corcheas (0 = silencio) y bajo en negras.
  //  • las de los niveles: melodía con nombres de notas, en corcheas, separando compases con |
  //      "A4" = nota (letra + octava, con # o b) · "-" = la nota sigue sonando · "." = silencio
  //    y acordes (uno por compás, o varios repartidos en el compás). El bajo y los
  //    arpegios salen solos de los acordes. Batería: k = bombo, s = caja, h = platillo, c = cascabel.
  const PISTAS = {
    aventura: {
      bpm: 116,
      lead: [72,0,76,79, 77,76,74,0, 72,0,76,79, 81,79,77,0, 74,0,77,81, 79,77,76,74, 76,74,72,71, 72,0,0,0],
      bajo: [48,55,48,55, 45,52,45,52, 41,48,41,48, 43,50,43,50],
      tipoLead: 'square', volLead: 0.09, tipoBajo: 'triangle', volBajo: 0.22,
    },
    // Jingle Bells (melodía popular de dominio público), para la Aldea de la Navidad
    navidad: {
      bpm: 150,
      lead: [76,0,76,0,76,0,0,0, 76,0,76,0,76,0,0,0, 76,0,79,0,72,0,0,74, 76,0,0,0,0,0,0,0,
             77,0,77,0,77,0,0,77, 77,0,76,0,76,0,76,76, 76,0,74,0,74,0,76,0, 74,0,0,0,79,0,0,0,
             76,0,76,0,76,0,0,0, 76,0,76,0,76,0,0,0, 76,0,79,0,72,0,0,74, 76,0,0,0,0,0,0,0,
             77,0,77,0,77,0,0,77, 77,0,76,0,76,0,76,76, 79,0,79,0,77,0,74,0, 72,0,0,0,0,0,0,0],
      bajo: [48,55,48,55, 48,55,48,55, 48,55,48,55, 48,55,48,55, 41,48,41,48, 48,55,48,55, 38,45,38,45, 43,50,43,50, 48,55,48,55, 48,55,48,55, 48,55,48,55, 48,55,48,55, 41,48,41,48, 48,55,48,55, 43,50,43,50, 48,55,48,55],
      tipoLead: 'square', volLead: 0.075, tipoBajo: 'triangle', volBajo: 0.2,
      bateria: 'c.c.c.cc', volBateria: 0.07,
    },

    // Bosque de los Recuerdos: tranquila y un poco nostálgica, como una caja de música
    memoria: {
      bpm: 92, compas: 8,
      lead: `A4 - C5 - F5 - E5 - | C5 - - - A4 - - - | D5 - F5 - Bb5 - A5 - | G5 - - - E5 - C5 - |
             A4 - C5 - F5 - G5 - | A5 - - - F5 - D5 - | D5 - E5 - F5 - G5 - | E5 - - - G5 - - - |
             F5 - E5 - D5 - A4 - | Bb4 - D5 - F5 - - - | A5 - G5 - F5 - C5 - | E5 - - - G5 - - - |
             F5 - G5 - A5 - D6 - | C6 - Bb5 - A5 - G5 - | A5 - G5 - E5 - G5 - | F5 - - - - - . .`,
      acordes: 'F | Am | Bb | C | F | Dm | Bb | C | Dm | Bb | F | C | Dm | Bb | C | F',
      tipoLead: 'triangle', volLead: 0.2,
      bajo: 'raiz', volBajo: 0.16,
      arpegio: 'caja', octavaArpegio: 4, tipoArpegio: 'square', volArpegio: 0.025,
      bateria: '..h...h.', volBateria: 0.04,
    },
    // Torre de la Fotógrafa: misteriosa y curiosa, con pasitos de detective
    borrosa: {
      bpm: 108, compas: 8,
      lead: `A4 . C5 . E5 - D5 C5 | B4 . A4 . E4 - - - | F4 . A4 . C5 - B4 A4 | G#4 - - - E4 - - - |
             A4 . C5 . E5 - A5 G5 | E5 - C5 - A4 - - - | D5 . F5 . A5 - G5 F5 | E5 - G#4 - B4 - E5 - |
             C5 - A4 - F4 - A4 - | B4 - D5 - G5 - - - | E5 . G5 . B5 - A5 G5 | A5 - - - E5 - - - |
             F5 . E5 . D5 . C5 . | D5 . C5 . B4 . A4 . | G#4 - B4 - E5 - G#5 - | B5 - - - . . . .`,
      acordes: 'Am | Am | F | E | Am | Am | Dm | E | F | G | Em | Am | F | G | E | E',
      tipoLead: 'square', volLead: 0.06, legato: 0.6,
      bajo: 'octavas', volBajo: 0.13,
      bateria: 'k.h.s.h.', volBateria: 0.07,
    },
    // Valle del Ketchup: alegre y saltarina, para ir rápido atrapando botellas
    ketchup: {
      bpm: 144, compas: 8,
      lead: `G5 . G5 A5 B5 . G5 . | E5 . E5 G5 C6 . B5 . | A5 . F#5 . D5 . F#5 A5 | G5 - - - . . D5 E5 |
             G5 . G5 A5 B5 . E5 . | C6 . B5 . A5 . G5 . | F#5 . A5 . D6 . C6 . | B5 - A5 - F#5 - D5 - |
             E5 . G5 . C6 - B5 - | A5 . F#5 . D5 - - - | D5 . F#5 . B5 - A5 - | G5 - - - E5 - - - |
             C6 . C6 . B5 . A5 . | B5 . B5 . A5 . F#5 . | G5 . B5 . D6 . B5 . | G5 - - - . . . .`,
      acordes: 'G | C | D | G | Em | C | D | D | C | D | Bm | Em | C | D | G | G',
      tipoLead: 'square', volLead: 0.065, legato: 0.7,
      bajo: 'salto', volBajo: 0.18,
      bateria: 'k.h.s.hk', volBateria: 0.08,
    },
    // Cine Encantado: un vals romántico de película antigua (compases de 3 tiempos)
    cine: {
      bpm: 150, compas: 6,
      lead: `A4 - D5 - F#5 - | A5 - - - F#5 - | G5 - F#5 - E5 - | D5 - - - B4 - |
             B4 - D5 - G5 - | E5 - - - C#5 - | D5 - F#5 - A5 - | G5 - - - E5 - |
             D6 - - - B5 - | Bb5 - - - G5 - | F#5 - A5 - D6 - | B5 - - - F#5 - |
             G5 - F#5 - E5 - | C#5 - E5 - A5 - | F#5 - E5 - D5 - | D5 - - - . .`,
      acordes: 'D | D | Bm | Bm | G | A | D | A | G | Gm | D | Bm | Em | A | D | D',
      tipoLead: 'square', volLead: 0.055, legato: 0.95,
      bajo: 'vals', volBajo: 0.2,
      arpegio: 'vals', octavaArpegio: 4, tipoArpegio: 'triangle', volArpegio: 0.09,
      bateria: 'k.h.h.', volBateria: 0.05,
    },
    // Castillo de las Estrellas: majestuosa pero tranquila, con estrellitas que titilan arriba
    puzzle: {
      bpm: 100, compas: 8,
      lead: `D5 - - - A5 - - - | F5 - G5 - A5 - Bb5 - | G5 - - - E5 - C5 - | F5 - - - - - . . |
             D5 - - - A5 - - - | Bb5 - A5 - G5 - F5 - | G5 - Bb5 - D6 - C6 - | C#6 - - - A5 - - - |
             D6 - C6 - Bb5 - F5 - | E5 - G5 - C6 - - - | C6 - B5 - A5 - E5 - | F5 - - - D5 - - - |
             F5 - G5 - A5 - Bb5 - | C6 - Bb5 - A5 - G5 - | A5 - - - C#6 - E6 - | E6 - - - . . . .`,
      acordes: 'Dm | Bb | C | F | Dm | Bb | Gm | A | Bb | C | Am | Dm | Bb | C | A | A',
      tipoLead: 'square', volLead: 0.06, legato: 0.95,
      bajo: 'raiz', volBajo: 0.2,
      arpegio: 'brillo', octavaArpegio: 5, tipoArpegio: 'triangle', volArpegio: 0.06,
      bateria: 'k...s...', volBateria: 0.06,
    },
    final: {
      bpm: 84,
      lead: [65,69,72,77,72,69,65,69, 60,64,67,72,67,64,60,64, 57,60,64,69,64,60,57,60, 55,59,62,67,62,59,55,59],
      bajo: [41,0,41,0, 36,0,36,0, 45,0,45,0, 43,0,43,0],
      tipoLead: 'triangle', volLead: 0.16, tipoBajo: 'triangle', volBajo: 0.2,
    },
  };

  // ---- Lectura de las pistas ----
  const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const alt = a => (a === '#' ? 1 : a === 'b' ? -1 : 0);
  function midiDe(t) {
    const m = /^([A-G])([#b]?)(\d)$/.exec(t);
    return m ? 12 * (+m[3] + 1) + NOTA[m[1]] + alt(m[2]) : null;
  }
  // número = nota, 0 = silencio, -1 = la anterior sigue sonando (también vale una lista de notas)
  const leerMelodia = s => s.split(/[\s|]+/).filter(Boolean).map(t => (t === '.' ? 0 : t === '-' ? -1 : midiDe(t)));
  const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus4: [0, 5, 7] };
  function leerAcordes(s, compas) {                    // devuelve un acorde por cada corchea
    const pasos = [];
    for (const c of s.split('|')) {
      const ac = c.trim().split(/\s+/).filter(Boolean);
      for (let k = 0; ac.length && k < compas; k++) pasos.push(ac[Math.floor(k * ac.length / compas)]);
    }
    return pasos.map(a => {
      const m = /^([A-G])([#b]?)(.*)$/.exec(a) || [];
      return { raiz: (NOTA[m[1]] + alt(m[2]) + 12) % 12, int: TIPOS[m[3]] || TIPOS[''], nombre: a };
    });
  }
  // Patrones (uno por corchea del compás): bajo = semitonos sobre la raíz; arpegio = nº de nota del acorde
  const BAJOS = {
    raiz: [0, '-', 7, '-', 0, '-', 7, '-'],
    octavas: [0, 12, 0, 12, 0, 12, 0, 12],
    salto: [0, '.', 12, '.', 7, '.', 12, '.'],
    vals: [0, '-', '.', '.', '.', '.'],
  };
  const ARPEGIOS = {
    caja: [0, 1, 2, 1, 3, 1, 2, 1],
    vals: ['.', '.', [1, 2], '.', [1, 2], '.'],
    brillo: ['.', 2, '.', 3, '.', 4, '.', 3],
  };
  function conPatron(acordes, patron, nota) {
    return acordes.map((a, k) => {
      const v = patron[k % patron.length];
      if (v === '.') return 0;
      if (v === '-') return -1;
      return Array.isArray(v) ? v.map(x => nota(a, x)) : nota(a, v);
    });
  }
  const bajoDe = (a, sube) => { let n = 36 + a.raiz; if (n < 40) n += 12; return n + sube; };
  const arpegioDe = oct => (a, i) => 12 * (oct + 1) + a.raiz + a.int[i % a.int.length] + 12 * Math.floor(i / a.int.length);

  // Convierte una pista en voces: [{ notas, largo, tipo, vol }]
  const _preparadas = {};
  function preparar(nombre) {
    if (_preparadas[nombre]) return _preparadas[nombre];
    const P = PISTAS[nombre], voces = [];
    if (P.compas) {
      const ac = leerAcordes(P.acordes, P.compas);
      voces.push({ notas: leerMelodia(P.lead), tipo: P.tipoLead, vol: P.volLead, legato: P.legato || 0.9 });
      if (P.bajo) voces.push({ notas: conPatron(ac, BAJOS[P.bajo], bajoDe), tipo: P.tipoBajo || 'triangle', vol: P.volBajo, legato: 0.95 });
      if (P.arpegio) voces.push({ notas: conPatron(ac, ARPEGIOS[P.arpegio], arpegioDe(P.octavaArpegio || 4)), tipo: P.tipoArpegio || 'square', vol: P.volArpegio, legato: 0.55 });
    } else {
      voces.push({ notas: P.lead, tipo: P.tipoLead, vol: P.volLead, legato: 0.9 });
      voces.push({ notas: P.lead.map((_, k) => (k % 2 ? 0 : P.bajo[(k / 2) % P.bajo.length])), tipo: P.tipoBajo, vol: P.volBajo, legato: 1.8 });
    }
    for (const v of voces) {                          // cuántas corcheas dura cada nota
      v.largo = v.notas.map((n, k) => {
        if (!n || n === -1) return 0;
        let l = 1;
        while (v.notas[k + l] === -1) l++;
        return l;
      });
    }
    return (_preparadas[nombre] = { voces, bateria: P.bateria || '', volBateria: P.volBateria || 0.06, dur: 60 / P.bpm / 2 });
  }

  // Para revisar las pistas desde la consola: Sonido.revisar()
  function revisar() {
    const problemas = [];
    for (const [nombre, P] of Object.entries(PISTAS)) {
      if (!P.compas) continue;
      const compases = P.lead.split('|');
      compases.forEach((c, i) => {
        const t = c.trim().split(/\s+/).filter(Boolean);
        if (t.length !== P.compas) problemas.push(`${nombre}: el compás ${i + 1} tiene ${t.length} corcheas`);
        t.forEach(x => { if (x !== '.' && x !== '-' && midiDe(x) === null) problemas.push(`${nombre}: nota rara "${x}"`); });
      });
      const ac = leerAcordes(P.acordes, P.compas);
      if (ac.length !== leerMelodia(P.lead).length) problemas.push(`${nombre}: ${ac.length / P.compas} compases de acordes y ${compases.length} de melodía`);
      ac.forEach(a => { if (Number.isNaN(a.raiz)) problemas.push(`${nombre}: acorde raro "${a.nombre}"`); });
      if (P.bateria && P.bateria.length !== P.compas) problemas.push(`${nombre}: la batería no mide un compás`);
    }
    return problemas.length ? problemas : 'Todo bien ✓';
  }

  // Batería 8-bit: bombo con tono que baja, y caja / platillo / cascabel con ruido filtrado
  function ruido() {
    if (!bufRuido) {
      bufRuido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = bufRuido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return bufRuido;
  }
  function golpe(tipo, t, vol) {
    if (tipo === 'k') { tono(150, t, 0.14, 'sine', vol * 2.6, bus, 42); return; }
    const conf = { s: ['bandpass', 1800, 0.13, 1], h: ['highpass', 7000, 0.035, 0.55], c: ['bandpass', 8500, 0.1, 0.8] }[tipo];
    if (!conf) return;
    const src = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = ruido();
    filtro.type = conf[0]; filtro.frequency.value = conf[1];
    g.gain.setValueAtTime(vol * conf[3], t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + conf[2]);
    src.connect(filtro); filtro.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.3); src.stop(t + conf[2] + 0.02);
  }

  // ---- Canción de archivo para la carta (CONTENIDO.final.cancion) ----
  // El iPhone solo deja sonar un <audio> si se le dio play dentro de un toque,
  // así que en el primer toque del juego la "desbloqueamos" en silencio.
  let cancion = null;
  function prepararCancion() {
    const src = window.CONTENIDO && CONTENIDO.final && CONTENIDO.final.cancion;
    if (!src || cancion) return;
    cancion = new Audio(src);
    cancion.loop = true;
    cancion.preload = 'auto';
    cancion.muted = true;
    const listo = () => { if (pistaActual !== 'cancion') { cancion.pause(); cancion.currentTime = 0; } cancion.muted = !activo; };
    const p = cancion.play();
    if (p && p.then) p.then(listo, listo); else listo();
  }

  function iniciar() {
    prepararCancion();
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = activo ? 0.6 : 0; master.connect(ctx.destination);
    bus = ctx.createGain(); bus.gain.value = 0.5; bus.connect(master);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && ctx.state !== 'running') ctx.resume();
      // la canción se pausa si sale de la página y sigue al volver
      if (cancion && pistaActual === 'cancion') {
        if (document.hidden) cancion.pause(); else cancion.play().catch(() => {});
      }
    });
    if (pistaPedida) musica(pistaPedida);
  }

  function tono(freq, ini, dur, tipo = 'square', vol = 0.15, destino = master, hasta = null) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, ini);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, ini + dur);
    g.gain.setValueAtTime(vol, ini);
    g.gain.exponentialRampToValueAtTime(0.0001, ini + dur);
    o.connect(g); g.connect(destino);
    o.start(ini); o.stop(ini + dur + 0.03);
  }

  function arpegio(notas, sep, dur, tipo = 'square', vol = 0.12) {
    const t = ctx.currentTime;
    notas.forEach((n, i) => tono(f(n), t + i * sep, dur, tipo, vol));
  }

  function sfx(tipo) {
    if (!ctx || !activo) return;
    const t = ctx.currentTime;
    switch (tipo) {
      case 'tap': tono(880, t, 0.05, 'square', 0.06); break;
      case 'texto': tono(620 + Math.random() * 90, t, 0.025, 'square', 0.025); break;
      case 'voltear': tono(500, t, 0.07, 'triangle', 0.18, master, 760); break;
      case 'deslizar': tono(320, t, 0.06, 'triangle', 0.16, master, 200); break;
      case 'bien': arpegio([72, 79], 0.08, 0.14); break;
      case 'error': tono(220, t, 0.25, 'sawtooth', 0.1, master, 110); break;
      case 'estrella': arpegio([76, 79, 84, 88], 0.06, 0.14, 'square', 0.1); break;
      case 'ketchup': arpegio([84, 91], 0.05, 0.08, 'square', 0.08); break;
      case 'ensalada': tono(170, t, 0.32, 'square', 0.1, master, 60); break;
      case 'dorado': arpegio([84, 88, 91, 96], 0.04, 0.1, 'square', 0.08); break;
      case 'fragmento': arpegio([72, 76, 79, 84, 79, 84, 88], 0.09, 0.2, 'square', 0.09); break;
      case 'victoria': arpegio([72, 76, 79, 84, 84, 88, 91, 96], 0.1, 0.25, 'square', 0.09); break;
      case 'colgar': arpegio([84, 91, 96], 0.04, 0.22, 'triangle', 0.16); break;
      case 'quitar': tono(700, t, 0.12, 'triangle', 0.14, master, 260); break;
      // una pieza de la carta que encaja: golpe seco y un «clinc»
      case 'encaje': tono(160, t, 0.09, 'square', 0.12, master, 55); tono(1760, t + 0.02, 0.07, 'triangle', 0.08); tono(2637, t + 0.05, 0.1, 'triangle', 0.05); break;
      case 'magia': arpegio([72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98], 0.06, 0.3, 'triangle', 0.14); break;
    }
  }

  function nota(midi, dur = 0.4) {
    if (!ctx || !activo) return;
    tono(f(midi), ctx.currentTime, dur, 'triangle', 0.18);
    tono(f(midi + 12), ctx.currentTime, dur * 0.6, 'square', 0.03);
  }

  // nombre: 'aventura', 'navidad', 'final', 'cancion' (el archivo de la carta) o null (silencio)
  function musica(nombre) {
    if (nombre === 'cancion' && !(window.CONTENIDO && CONTENIDO.final && CONTENIDO.final.cancion)) nombre = 'final';
    if (nombre && nombre !== 'cancion' && !PISTAS[nombre]) nombre = 'aventura';
    if (window.MUSICA_PRUEBA && PISTAS[window.MUSICA_PRUEBA]) nombre = window.MUSICA_PRUEBA;
    pistaPedida = nombre;
    if (!ctx || pistaActual === nombre) return;
    pistaActual = nombre;
    clearInterval(timer); timer = null;
    if (cancion && nombre !== 'cancion') cancion.pause();
    if (!nombre) return;
    if (nombre === 'cancion') {
      prepararCancion();
      cancion.currentTime = 0;
      cancion.muted = !activo;
      cancion.play().catch(() => {});
      return;
    }
    const { voces, bateria, volBateria, dur } = preparar(nombre);
    paso = 0; t0 = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      if (t0 < ctx.currentTime - 0.1) t0 = ctx.currentTime + 0.05; // si la pestaña estuvo dormida
      while (t0 < ctx.currentTime + 0.25) {
        for (const v of voces) {
          const k = paso % v.notas.length, n = v.notas[k];
          if (!n || n === -1) continue;
          for (const nota of (Array.isArray(n) ? n : [n])) tono(f(nota), t0, dur * v.largo[k] * v.legato, v.tipo, v.vol, bus);
        }
        if (bateria) { const b = bateria[paso % bateria.length]; if (b !== '.') golpe(b, t0, volBateria); }
        paso++; t0 += dur;
      }
    }, 60);
  }

  function alternar() {
    activo = !activo;
    localStorage.setItem('paula19_sonido', activo ? 'si' : 'no');
    if (master) master.gain.value = activo ? 0.6 : 0;
    if (cancion) cancion.muted = !activo;
    return activo;
  }

  return { iniciar, sfx, nota, musica, alternar, revisar, activo: () => activo };
})();
