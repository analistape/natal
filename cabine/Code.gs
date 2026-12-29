// CABINE "De coração aberto" — recebe os vídeos e guarda no Google Drive
// Cria a pasta "CABINE 2027 - De coração aberto" no seu Drive, com uma subpasta por pessoa.
const PASTA = 'CABINE 2027 - De coração aberto';
const ORIGEM = 'https://analistape.github.io';

function doGet(e) {
  if (e && e.parameter && e.parameter.acao === 'status') {
    const raiz = pasta_(DriveApp.getRootFolder(), PASTA); const out = {};
    const it = raiz.getFolders();
    while (it.hasNext()) {
      const f = it.next(); if (f.isTrashed()) continue;
      const ps = {}; const fi = f.getFiles();
      while (fi.hasNext()) { const a = fi.next(); if (a.isTrashed()) continue; const m = a.getName().match(/_P(\d+)_/); if (m) ps[m[1]] = 1; }
      out[f.getName()] = Object.keys(ps).length;
    }
    return json_({ ok: true, status: out });
  }
  return json_({ ok: true, msg: 'Cabine no ar' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.acao !== 'iniciar') return json_({ ok: false, erro: 'acao invalida' });
    const raiz = pasta_(DriveApp.getRootFolder(), PASTA);
    const sub = pasta_(raiz, String(d.nome || 'Sem nome'));
    const meta = { name: d.arquivo, parents: [sub.getId()], mimeType: d.mime, description: d.pergunta || '' };
    const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
      method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify(meta),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': d.mime,
                 'X-Upload-Content-Length': String(d.tamanho), Origin: ORIGEM },
      muteHttpExceptions: true });
    const h = r.getAllHeaders(); const url = h['Location'] || h['location'];
    if (!url) return json_({ ok: false, erro: r.getResponseCode() + ' ' + r.getContentText().slice(0, 300) });
    return json_({ ok: true, url: url });
  } catch (err) { return json_({ ok: false, erro: String(err) }); }
}

function pasta_(pai, nome) { const it = pai.getFoldersByName(nome); return it.hasNext() ? it.next() : pai.createFolder(nome); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Rode esta função uma vez pelo editor para autorizar o acesso ao Drive.
function autorizar() { DriveApp.getRootFolder(); UrlFetchApp.fetch('https://www.google.com'); }
