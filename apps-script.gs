// Recibe las confirmaciones y regalos del sitio y los guarda en esta planilla.
// Instalación: Extensiones → Apps Script → pegar este código → Implementar → Nueva implementación
// (tipo "Aplicación web", ejecutar como "Yo", acceso "Cualquier persona").

const HOJAS = {
  rsvp: { nombre: "Confirmaciones", cols: ["Fecha", "Nombre", "¿Va?", "Adultos", "Niños", "Restricción comida", "Canción", "Mensaje"] },
  regalo: { nombre: "Regalos", cols: ["Fecha", "Nombre", "Regalos", "Total (CLP)", "Mensaje"] },
};
// Configure only through the owner's authenticated editor.
function albumBook_() {
  const id = PropertiesService.getScriptProperties().getProperty("ALBUM_BOOK");
  if (!id) throw new Error("Álbum pendiente de configuración.");
  return SpreadsheetApp.openById(id);
}

function prepareAlbum_() {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!props.getProperty("ALBUM_BOOK")) {
      const book = SpreadsheetApp.create("Álbum privado · Nata y Javi");
      props.setProperty("ALBUM_BOOK", book.getId());
    }
    if (!props.getProperty("ALBUM_GUEST")) {
      props.setProperty("ALBUM_GUEST", Utilities.getUuid() + Utilities.getUuid());
    }
    props.setProperty("ALBUM_ADMIN", Session.getEffectiveUser().getEmail());
  } finally { lock.releaseLock(); }
}

function requireGuest_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty("ALBUM_GUEST");
  if (!expected || key !== expected) throw new Error("Invitación requerida.");
}
const REVEAL_PROPERTY = "NATA_JAVI_REVEAL_TOP_THREE";
const PHOTO_HEADERS = ["ID", "Fecha", "Archivo", "Archivo ID", "MIME", "Misión", "Equipo", "Estado", "Votos", "Token", "Miniatura"];
const VOTE_HEADERS = ["Foto ID", "Token", "Fecha"];
const DEDICATION_HEADERS = ["Fecha", "Dedicatoria", "Token"];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents || "{}");
    if (["foto","voto","dedicatoria"].includes(d.tipo)) requireGuest_(d.key);
    if (d.tipo === "foto") addPhoto_(d);
    else if (d.tipo === "voto") addVote_(d);
    else if (d.tipo === "dedicatoria") addDedication_(d);
    else if (["regalo","rsvp"].includes(d.tipo)) saveLegacy_(d);
    else throw new Error("Solicitud inválida.");
    return ContentService.createTextOutput("ok");
  } catch (error) {
    console.error(error);
    return ContentService.createTextOutput("error");
  }
}

function doGet(e) {
  const action = String((e.parameter || {}).action || "");
  if (action === "gallery") return guestGet_(e, galleryData_);
  if (action === "photo") return guestGet_(e, () => privatePhoto_(e.parameter.id));
  if (action === "admin") return adminPage_();
  return ContentService.createTextOutput("Nata & Javi");
}

function saveLegacy_(d) {
  const tipo = d.tipo === "regalo" ? "regalo" : "rsvp";
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schema = HOJAS[tipo];
  const hoja = getSheet_(ss, schema.nombre, schema.cols);
  const fila = tipo === "rsvp"
    ? [new Date(), d.nombre, d.va ? "Sí" : "No", d.adultos, d.ninos, d.comida, d.cancion, d.mensaje]
    : [new Date(), d.nombre, d.regalos, d.total, d.mensaje];
  hoja.appendRow(fila.map(sheetSafe_));
}

function addPhoto_(d) {
  const token = anonymousToken_(d.token);
  const match = String(d.dataUrl || "").match(/^data:(image\/jpeg);base64,(\/9j\/[A-Za-z0-9+/=]+)$/);
  const thumb = String(d.thumbnail || "").match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match || !thumb) throw new Error("Formato de foto no permitido.");
  const bytes = Utilities.base64Decode(match[2].replace(/\s/g, ""));
  if (!bytes.length || bytes.length > 480000) throw new Error("La foto excede el límite.");
  if (thumb[1].length > 44000 || !thumb[1].startsWith("/9j/")) throw new Error("Miniatura inválida.");

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
    const id = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token + ":" + match[2])
      .map(b => ("0" + (b & 255).toString(16)).slice(-2)).join("");
    if (sheet.getRange(1, 1, sheet.getLastRow(), 1).createTextFinder(id).matchEntireCell(true).findNext()) return;
    if (sheet.getLastRow() > 1200) throw new Error("Álbum lleno.");
    const tokenColumn = sheet.getLastRow() > 1 ? sheet.getRange(2, 10, sheet.getLastRow() - 1, 1).getValues().flat() : [];
    if (tokenColumn.filter(value => value === token).length >= 20) throw new Error("Límite de fotos alcanzado.");

    const mime = match[1].toLowerCase();
    const chunks = match[2].match(/.{1,40000}/g).map(part => "~" + part);
    const row = [id, new Date(), "foto-" + id + ".jpg", chunks.length, mime, mission_(d.mission), sheetSafe_(safeText_(d.equipo, 60)), "visible", 0, token, "data:image/jpeg;base64," + thumb[1], ...chunks];
    if (row.length > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), row.length - sheet.getMaxColumns());
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function addVote_(d) {
  const photoId = safeText_(d.fotoId, 64);
  const token = anonymousToken_(d.token);
  if (!photoId) throw new Error("Foto inválida.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = albumBook_();
    if (PropertiesService.getScriptProperties().getProperty(REVEAL_PROPERTY) === "true") throw new Error("Votación cerrada.");
    const votes = getSheet_(ss, "Votos fotos", VOTE_HEADERS);
    const rows = votes.getLastRow() > 1 ? votes.getRange(2, 1, votes.getLastRow() - 1, 2).getValues() : [];
    const existing = rows.some(row => row[0] === photoId && row[1] === token);

    const photos = getSheet_(ss, "Fotos", PHOTO_HEADERS);
    const photoRows = photos.getLastRow() > 1 ? photos.getRange(2, 1, photos.getLastRow() - 1, PHOTO_HEADERS.length).getValues() : [];
    const index = photoRows.findIndex(row => row[0] === photoId && row[7] === "visible");
    if (index < 0) throw new Error("Foto no disponible.");
    if (!existing) votes.appendRow([photoId, token, new Date()]);
    photos.getRange(index + 2, 9).setValue(rows.filter(row => row[0] === photoId).length + (existing ? 0 : 1));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function addDedication_(d) {
  const text = safeText_(d.texto, 800);
  if (!text) throw new Error("Dedicatoria vacía.");
  const sheet = getSheet_(albumBook_(), "Dedicatorias privadas", DEDICATION_HEADERS);
  sheet.appendRow([new Date(), sheetSafe_(text), anonymousToken_(d.token)]);
}

function galleryData_() {
  const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, PHOTO_HEADERS.length).getValues() : [];
  const visible = rows
    .filter(row => row[7] === "visible" && row[3] && row[10])
    .map(row => ({
      id: row[0],
      thumbnail: row[10],
      mission: row[5],
      votes: Number(row[8]) || 0,
      time: row[1] instanceof Date ? row[1].getTime() : 0,
    }))
    .sort((a, b) => b.time - a.time);
  const ranked = visible.slice().sort((a, b) => b.votes - a.votes || b.time - a.time).slice(0, 3);
  const reveal = PropertiesService.getScriptProperties().getProperty(REVEAL_PROPERTY) === "true";
  return {
    photos: visible.map(item => reveal ? item : {id:item.id, mission:item.mission, thumbnail:item.thumbnail}),
    reveal,
    top: reveal ? ranked : [],
  };
}

function privatePhoto_(id) {
  const photoId = safeText_(id, 64);
  const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, PHOTO_HEADERS.length).getValues() : [];
  const row = rows.find(value => value[0] === photoId && value[7] === "visible");
  if (!row) throw new Error("Foto no disponible.");
  const base64 = photoBytes_(sheet, rows.indexOf(row) + 2, row[3]);
  return { id: row[0], dataUrl: "data:" + row[4] + ";base64," + base64 };
}

function photoBytes_(sheet, row, count) {
  return sheet.getRange(row, 12, 1, count).getValues()[0].map(part => part.slice(1)).join("");
}

function getSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sheet;
}

function guestGet_(e, resolver) {
  try {
    requireGuest_(e.parameter.key);
    return jsonp_(e.parameter.callback, resolver());
  } catch (error) {
    return jsonp_(e.parameter.callback, { error: "No disponible." });
  }
}

function jsonp_(callback, payload) {
  if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(String(callback || ""))) {
    return ContentService.createTextOutput("invalid callback");
  }
  return ContentService
    .createTextOutput(callback + "(" + JSON.stringify(payload) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function mission_(value) {
  const allowed = [
    "La mejor cara en la pista",
    "Un momento que los novios no vieron",
    "La foto más tierna",
  ];
  return allowed.indexOf(value) >= 0 ? value : allowed[0];
}

function anonymousToken_(value) {
  const token = safeText_(value, 80);
  if (!/^[a-z0-9-]{12,80}$/i.test(token)) throw new Error("Token inválido.");
  return token;
}

function safeText_(value, maxLength) {
  return String(value || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, maxLength);
}

function sheetSafe_(value) {
  const text = typeof value === "string" ? safeText_(value, 1000) : value;
  return typeof text === "string" && /^[=+\-@]/.test(text) ? "'" + text : text;
}

// Panel privado: desplegar una segunda versión de web app con acceso "Solo yo"
// y abrir su URL con ?action=admin. Cada función también verifica el usuario.
function isAdmin_() {
  const admin = PropertiesService.getScriptProperties().getProperty("ALBUM_ADMIN");
  return !!admin && Session.getActiveUser().getEmail() === admin;
}

function requireAdmin_() {
  if (!isAdmin_()) throw new Error("Acceso denegado.");
}

function adminGuestLink() {
  requireAdmin_();
  return "https://javsdr.github.io/nata-y-javi/#album=" +
    PropertiesService.getScriptProperties().getProperty("ALBUM_GUEST");
}

function adminData() {
  requireAdmin_();
  const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, PHOTO_HEADERS.length).getValues() : [];
  return {
    reveal: PropertiesService.getScriptProperties().getProperty(REVEAL_PROPERTY) === "true",
    photos: rows.map(row => ({
      id: row[0],
      name: row[2],
      thumbnail: row[10],
      mission: row[5],
      team: row[6],
      status: row[7],
      votes: Number(row[8]) || 0,
    })),
    dedications: adminDedications_(),
  };
}

function adminSetPhotoStatus(photoId, status) {
  requireAdmin_();
  const next = status === "hidden" ? "hidden" : "visible";
  const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat() : [];
  const index = rows.indexOf(photoId);
  if (index < 0) throw new Error("Foto no encontrada.");
  sheet.getRange(index + 2, 8).setValue(next);
  return adminData();
}

function adminSetReveal(value) {
  requireAdmin_();
  PropertiesService.getScriptProperties().setProperty(REVEAL_PROPERTY, value ? "true" : "false");
  return adminData();
}

function adminCreateAlbumZip() {
  requireAdmin_();
  const sheet = getSheet_(albumBook_(), "Fotos", PHOTO_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, PHOTO_HEADERS.length).getValues() : [];
  const blobs = rows.map((row, i) => Utilities.newBlob(Utilities.base64Decode(photoBytes_(sheet, i + 2, row[3])), row[4], row[2]));
  if (!blobs.length) throw new Error("Aún no hay fotos para descargar.");
  return "data:application/zip;base64," + Utilities.base64Encode(Utilities.zip(blobs, "album-nata-javi.zip").getBytes());
}

function adminDedications_() {
  const sheet = getSheet_(albumBook_(), "Dedicatorias privadas", DEDICATION_HEADERS);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues() : [];
  return rows.map(row => ({
    when: row[0] instanceof Date ? Utilities.formatDate(row[0], "America/Santiago", "dd/MM HH:mm") : "",
    text: row[1],
  })).reverse();
}

function adminPage_() {
  if (!isAdmin_()) return HtmlService.createHtmlOutput("Acceso denegado.");
  const html = [
    "<!doctype html><html><head><base target='_top'><meta name='viewport' content='width=device-width,initial-scale=1'>",
    "<style>body{font-family:system-ui;margin:24px;background:#fbf8f6;color:#384028}button{font:inherit;padding:8px 12px;border-radius:999px;border:1px solid #4b5230;background:#fff;cursor:pointer}.top{display:flex;gap:10px;flex-wrap:wrap}.photo{display:grid;grid-template-columns:80px 1fr auto;gap:12px;align-items:center;border-top:1px solid #e6dcef;padding:12px 0}.photo img{width:80px;height:80px;object-fit:cover;border-radius:10px}.muted{color:#6c7350;font-size:.9em}.hidden{opacity:.55}.dedication{border-top:1px solid #e6dcef;padding:10px 0;white-space:pre-wrap}</style>",
    "</head><body><h1>Fotos del matrimonio</h1><p class='muted'>Panel privado de Nata y Javi.</p><div class='top'><button id='reveal'></button><button id='download'>Preparar descarga del álbum</button></div><p id='notice'></p><h2>Moderación</h2><div id='photos'></div><h2>Dedicatorias privadas</h2><div id='dedications'></div>",
    "<script>var state;function el(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n}function load(){google.script.run.withSuccessHandler(render).withFailureHandler(fail).adminData()}function fail(e){document.getElementById('notice').textContent=e.message||'No se pudo cargar el panel.'}function render(d){state=d;var r=document.getElementById('reveal');r.textContent=d.reveal?'Ocultar podio público':'Revelar podio público';r.onclick=function(){google.script.run.withSuccessHandler(render).withFailureHandler(fail).adminSetReveal(!state.reveal)};var p=document.getElementById('photos');p.innerHTML='';d.photos.forEach(function(x){var row=el('div','photo '+(x.status==='hidden'?'hidden':''));var img=el('img');img.src=x.thumbnail;var info=el('div');info.append(el('b','',x.mission),el('div','muted',(x.team||'Sin equipo')+' · '+x.votes+' votos'));var action=el('button','',x.status==='hidden'?'Mostrar':'Ocultar');action.onclick=function(){google.script.run.withSuccessHandler(render).withFailureHandler(fail).adminSetPhotoStatus(x.id,x.status==='hidden'?'visible':'hidden')};row.append(img,info,action);p.appendChild(row)});var ds=document.getElementById('dedications');ds.innerHTML='';if(!d.dedications.length)ds.textContent='Aún no hay dedicatorias.';d.dedications.forEach(function(x){var row=el('div','dedication',x.text);row.prepend(el('div','muted',x.when));ds.appendChild(row)})}document.getElementById('download').onclick=function(){document.getElementById('notice').textContent='Preparando archivo…';google.script.run.withSuccessHandler(function(url){var a=el('a','','Descargar álbum');a.href=url;a.download='album-nata-javi.zip';document.getElementById('notice').replaceChildren(a)}).withFailureHandler(fail).adminCreateAlbumZip()};load();</script>",
    "<button id='guestLink'>Ver enlace de invitados</button><p id='share'></p><script>document.getElementById('guestLink').onclick=function(){google.script.run.withSuccessHandler(function(link){document.getElementById('share').textContent=link}).withFailureHandler(fail).adminGuestLink()}</script></body></html>",
  ].join("");
  return HtmlService.createHtmlOutput(html).setTitle("Fotos Nata & Javi");
}
