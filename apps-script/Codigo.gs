/**
 * Escáner MAC — script de la hoja de Google
 * Recibe los equipos que manda la app y los guarda como filas de esta hoja.
 * Si la MAC ya existe, actualiza esa fila en lugar de duplicarla.
 *
 * Cómo instalarlo (una sola vez):
 *  1. En la hoja: Extensiones → Apps Script.
 *  2. Borra lo que haya y pega todo este código. Guarda (icono de disquete).
 *  3. Implementar → Nueva implementación → tipo «Aplicación web».
 *       Ejecutar como: Yo
 *       Quién tiene acceso: Cualquier usuario
 *  4. Autoriza los permisos que pida y copia la URL que termina en /exec.
 */

// Opcional: si pones aquí una palabra, la app tendrá que enviarla para poder guardar.
const CLAVE = '';

const COLS = ['Puesto', 'Nombre', 'Dirección IP', 'Dirección MAC', 'MAC (con :)', 'Nº de serie',
  'Fabricante', 'Modelo', 'Ubicación', 'Notas', 'Fecha y hora', 'Escaneado por', 'Otros códigos'];
const COL_CLAVE = 'MAC (con :)';

function hoja_() {
  const sh = SpreadsheetApp.getActive().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(COLS);
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  // Columnas que falten se añaden al final
  COLS.forEach(c => { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  // Todo como texto, para que no se pierdan ceros (puesto 00, MACs que empiezan por 0…)
  sh.getRange(1, 1, sh.getMaxRows(), cab.length).setNumberFormat('@');
  return { sh, cab };
}

// El apóstrofo inicial obliga a Google a guardarlo como texto (no se muestra en la hoja)
function txt_(v) {
  v = (v === undefined || v === null) ? '' : String(v);
  return v === '' ? '' : "'" + v;
}

function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function listar_() {
  const { sh, cab } = hoja_();
  const v = sh.getDataRange().getDisplayValues();
  v.shift();
  return {
    ok: true,
    filas: v.filter(r => r.some(x => x !== ''))
      .map(r => { const o = {}; cab.forEach((c, i) => o[c] = r[i]); return o; })
  };
}

function doGet() {
  return salida_(listar_());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    if (CLAVE && d.clave !== CLAVE) return salida_({ ok: false, error: 'Clave incorrecta' });
    const eq = d.equipo || {};
    const mac = String(eq[COL_CLAVE] || '').toUpperCase();
    if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) return salida_({ ok: false, error: 'MAC no válida' });

    const { sh, cab } = hoja_();
    const v = sh.getDataRange().getDisplayValues();
    const iMac = cab.indexOf(COL_CLAVE);
    let fila = -1;
    for (let i = 1; i < v.length; i++) if (String(v[i][iMac]).toUpperCase() === mac) { fila = i; break; }

    if (d.accion === 'borrar') {
      if (fila > 0) sh.deleteRow(fila + 1);
    } else if (fila > 0) {
      // Actualiza: lo que llega vacío no borra lo que ya hubiera escrito a mano
      const nueva = cab.map((c, i) => txt_((eq[c] !== undefined && eq[c] !== '') ? eq[c] : v[fila][i]));
      sh.getRange(fila + 1, 1, 1, cab.length).setValues([nueva]);
    } else {
      const n = sh.getLastRow() + 1;
      sh.getRange(n, 1, 1, cab.length).setValues([cab.map(c => txt_(eq[c]))]);
    }
    return salida_(listar_());
  } catch (err) {
    return salida_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
