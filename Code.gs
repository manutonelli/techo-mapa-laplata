/**
 * Mapa TECHO La Plata: servidor en Google Apps Script.
 * Guarda los datos en las pestañas "barrios", "construcciones" y "viviendas"
 * de la planilla a la que está vinculado este script.
 */
const TABLES = {
  barrios: ['id', 'nombre', 'color', 'notas', 'coords'],
  construcciones: ['id', 'barrioId', 'fecha', 'nombre', 'notas'],
  viviendas: ['id', 'consId', 'jefe', 'adultos', 'menores', 'detalle', 'lat', 'lng']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Mapa TECHO La Plata')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Correr una vez desde el editor: crea las pestañas y pide los permisos. */
function setup() {
  Object.keys(TABLES).forEach(sheet_);
}

function sheet_(name) {
  if (!TABLES[name]) throw new Error('Tabla inválida: ' + name);
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:Z').setNumberFormat('@'); // todo como texto: evita que Sheets convierta fechas e ids
    sh.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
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
    viviendas: rows_('viviendas')
  };
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function upsert_(name, obj) {
  const cols = TABLES[name];
  if (!obj || !obj.id) throw new Error('Falta el id');
  const sh = sheet_(name);
  const row = cols.map(k => (obj[k] === null || obj[k] === undefined) ? '' : String(obj[k]));
  const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(r => r[0]);
  const i = ids.indexOf(String(obj.id));
  const r = i > 0 ? i + 1 : sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, cols.length).setNumberFormat('@').setValues([row]);
}

function removeWhere_(name, col, val) {
  const sh = sheet_(name);
  const values = sh.getDataRange().getDisplayValues();
  const ci = values[0].indexOf(col);
  for (let r = values.length - 1; r >= 1; r--) {
    if (values[r][ci] === String(val)) sh.deleteRow(r + 1);
  }
}

function upsert(name, obj) {
  return withLock_(() => { upsert_(name, obj); return true; });
}

/** Borra una fila; borrar un barrio borra sus construcciones y viviendas. */
function remove(name, id) {
  return withLock_(() => {
    if (name === 'barrios') {
      rows_('construcciones').filter(c => c.barrioId === String(id)).forEach(c => {
        removeWhere_('viviendas', 'consId', c.id);
        removeWhere_('construcciones', 'id', c.id);
      });
    }
    if (name === 'construcciones') removeWhere_('viviendas', 'consId', id);
    removeWhere_(name, 'id', id);
    return true;
  });
}

/** Carga un respaldo o barrios importados: agrega o reemplaza por id. */
function importAll(data) {
  return withLock_(() => {
    Object.keys(TABLES).forEach(name => {
      (data && data[name] || []).forEach(o => upsert_(name, o));
    });
    return true;
  });
}
