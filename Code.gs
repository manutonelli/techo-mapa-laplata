/**
 * Mapa TECHO La Plata: guarda los datos de la app en una Google Sheet.
 *
 * 1) Cambiá la clave de abajo por una que conozca solo la sede.
 * 2) Implementar → Nueva implementación → Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 * 3) Pasá la URL que termina en /exec.
 * La planilla "Mapa TECHO La Plata (datos)" se crea sola en tu Drive la primera vez.
 */
const CLAVE = 'cambiame';

const TABLES = {
  barrios: ['id', 'nombre', 'color', 'notas', 'coords'],
  construcciones: ['id', 'barrioId', 'fecha', 'nombre', 'notas', 'escuelas', 'equipo', 'logistica'],
  puntos: ['id', 'tipo', 'nombre', 'barrioId', 'fecha', 'hora', 'contacto', 'notas', 'lat', 'lng'],
  detecciones: ['id', 'barrioId', 'jefe', 'telefono', 'direccion', 'visita1', 'visita2', 'estado', 'consId', 'viviendaId', 'notas', 'lat', 'lng', 'noAsignada', 'motivo'],
  viviendas: ['id', 'consId', 'jefe', 'adultos', 'menores', 'detalle', 'lat', 'lng', 'modalidad', 'modNombre', 'escuelaId', 'jcs', 'cuads', 'terreno', 'telefono', 'fDesc', 'fCons', 'comen', 'banio', 'cocina']
};

function doGet(e) {
  return handle_(e.parameter || {});
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  return handle_(body);
}

function handle_(req) {
  let out;
  try {
    if (CLAVE === 'cambiame') throw new Error('Falta configurar la clave en Code.gs');
    if (String(req.clave || '') !== CLAVE) throw new Error('Clave incorrecta');
    const fn = req.fn || 'getAll';
    const args = Array.isArray(req.args) ? req.args : [];
    if (fn === 'getAll') out = { ok: true, data: getAll() };
    else if (fn === 'upsert') out = { ok: true, data: withLock_(() => upsert_(args[0], args[1])) };
    else if (fn === 'remove') out = { ok: true, data: withLock_(() => remove_(args[0], args[1])) };
    else if (fn === 'importAll') out = { ok: true, data: withLock_(() => importAll_(args[0])) };
    else throw new Error('Acción desconocida');
  } catch (err) {
    out = { ok: false, error: String(err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function ss_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Mapa TECHO La Plata (datos)');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet_(name) {
  if (!TABLES[name]) throw new Error('Tabla inválida: ' + name);
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:Z').setNumberFormat('@'); // todo como texto: evita que Sheets convierta fechas e ids
    sh.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    const extra = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
    if (extra && ss.getSheets().length > 1) ss.deleteSheet(extra);
  }
  // Si la app sumó columnas nuevas (siempre al final), actualiza el encabezado.
  const cols = TABLES[name];
  const head = sh.getRange(1, 1, 1, cols.length).getDisplayValues()[0];
  if (head.join('|') !== cols.join('|')) {
    sh.getRange(1, 1, 1, cols.length).setNumberFormat('@').setValues([cols]).setFontWeight('bold');
  }
  return sh;
}

function rows_(name) {
  const values = sheet_(name).getDataRange().getDisplayValues();
  const head = values.shift();
  return values.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((k, i) => { o[k] = r[i]; });
    return o;
  });
}

function getAll() {
  return {
    barrios: rows_('barrios'),
    construcciones: rows_('construcciones'),
    viviendas: rows_('viviendas'),
    detecciones: rows_('detecciones'),
    puntos: rows_('puntos')
  };
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function upsert_(name, obj) {
  const cols = TABLES[name];
  if (!cols) throw new Error('Tabla inválida');
  if (!obj || !obj.id) throw new Error('Falta el id');
  const sh = sheet_(name);
  const row = cols.map(k => (obj[k] === null || obj[k] === undefined) ? '' : String(obj[k]));
  if (row.some(x => x.length > 49000)) throw new Error('Hay un dato demasiado largo para guardar (por ejemplo un camino con muchísimos puntos)');
  const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(r => r[0]);
  const i = ids.indexOf(String(obj.id));
  const r = i > 0 ? i + 1 : sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, cols.length).setNumberFormat('@').setValues([row]);
  return true;
}

function removeWhere_(name, col, val) {
  const sh = sheet_(name);
  const values = sh.getDataRange().getDisplayValues();
  const ci = values[0].indexOf(col);
  for (let r = values.length - 1; r >= 1; r--) {
    if (values[r][ci] === String(val)) sh.deleteRow(r + 1);
  }
}

/** Borrar un barrio borra sus construcciones y viviendas. */
function remove_(name, id) {
  if (!TABLES[name]) throw new Error('Tabla inválida');
  if (name === 'barrios') {
    rows_('construcciones').filter(c => c.barrioId === String(id)).forEach(c => {
      removeWhere_('viviendas', 'consId', c.id);
      removeWhere_('construcciones', 'id', c.id);
    });
  }
  if (name === 'construcciones') removeWhere_('viviendas', 'consId', id);
  removeWhere_(name, 'id', id);
  return true;
}

/** Carga un respaldo o barrios importados: agrega o reemplaza por id. */
function importAll_(data) {
  Object.keys(TABLES).forEach(name => {
    ((data && data[name]) || []).forEach(o => upsert_(name, o));
  });
  return true;
}
