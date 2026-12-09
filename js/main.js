// =====================================================================
//  Arranque
//   • Añade ?reiniciar al final del enlace para borrar el progreso
//     (útil para probar). Ej: https://.../cumple-paula/?reiniciar
//   • ?musica=memoria (o borrosa, ketchup, cine, navidad, puzzle, aventura, final)
//     hace sonar solo esa música, para escucharla sin jugar hasta ese nivel
// =====================================================================
'use strict';

(function iniciar() {
  document.title = '✨ ' + txt(C.tituloJuego) + ' ✨';
  const params = new URLSearchParams(location.search);
  window.MODO_PRUEBA = params.has('prueba');
  window.MUSICA_PRUEBA = params.get('musica');   // ?musica=ketchup → suena solo esa pista (para escucharlas)
  if (params.has('reiniciar')) {
    localStorage.removeItem(LLAVE);
    estado = cargarEstado();
    history.replaceState(null, '', location.pathname);
  }
  crearCielo();
  pantallaInicio();
})();
