// =====================================================================
//  Pone en index.html una «versión» a cada archivo .js y .css
//  (p. ej. js/carta-cifrada.js?v=5baabc79). La versión sale del contenido
//  del archivo: si el archivo cambia, cambia la versión y el navegador
//  se ve obligado a descargarlo de nuevo en vez de usar el que tenía guardado.
//  Uso (desde la carpeta cumple-paula):   node herramientas/versiones.js
//  (cifrar-carta.js y cifrar-fotos.js ya lo ejecutan solos al terminar)
// =====================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function actualizarVersiones() {
  const raiz = path.join(__dirname, '..');
  const indice = path.join(raiz, 'index.html');
  const html = fs.readFileSync(indice, 'utf8');
  const nuevo = html.replace(/((?:src|href)=")((?:js|css)\/[^"?]+\.(?:js|css))(?:\?v=[^"]*)?"/g, (todo, antes, archivo) => {
    const ruta = path.join(raiz, archivo);
    if (!fs.existsSync(ruta)) return todo;
    const v = crypto.createHash('md5').update(fs.readFileSync(ruta)).digest('hex').slice(0, 8);
    return `${antes}${archivo}?v=${v}"`;
  });
  if (nuevo !== html) { fs.writeFileSync(indice, nuevo, 'utf8'); console.log('✓ Versiones actualizadas en index.html'); }
  else console.log('✓ Versiones de index.html al día');
}

module.exports = actualizarVersiones;
if (require.main === module) actualizarVersiones();
