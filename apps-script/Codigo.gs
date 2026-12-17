/**
 * Homologação de fornecedores — receptor do portal online (Google Apps Script).
 *
 * Guarda no seu Google Drive os documentos enviados pelos fornecedores pelo link do portal
 * e os entrega ao sistema de homologação, que os anexa na ficha do fornecedor.
 * Versão 2: recebe também o questionário de autoavaliação (aba Questionarios da planilha).
 * Versão 3: recebe documentos marcados pelo fornecedor como não aplicáveis.
 * Versão 4: envia pelo seu Gmail o e-mail com o link do portal para o fornecedor.
 *
 * Instalação (uma vez):
 *  1. script.google.com › Novo projeto › cole este código (o sistema já preenche a CHAVE) › Salvar.
 *  2. Escolha a função "configurar" e clique em Executar; autorize com sua conta Google.
 *  3. Implantar › Nova implantação › Aplicativo da Web · Executar como: Eu · Quem pode acessar: Qualquer pessoa.
 *  4. Copie a URL que termina em /exec e cole em Configurações › Portal online, no sistema.
 *
 * Para atualizar um script já publicado: cole o código novo › Salvar › Implantar › Gerenciar implantações ›
 * lápis (Editar) › Versão: Nova versão › Implantar. A URL /exec continua a mesma.
 */
const VERSAO = 4;
const CHAVE = '__CHAVE__';
// ID da pasta do Google Drive onde os documentos serão guardados (vazio = cria uma pasta nova).
const PASTA_ID = '__PASTA__';
const NOME_PASTA = 'Homologação de fornecedores — documentos recebidos';
const NOME_PLANILHA = 'Homologação de fornecedores — portal';
const LIMITE = 10 * 1024 * 1024;

function configurar() {
  const ss = planilha_();
  const pasta = pasta_();
  try { DriveApp.getFileById(ss.getId()).moveTo(pasta); } catch (e) {}
  return 'Pronto. Agora faça a implantação como Aplicativo da Web.';
}

function props_() { return PropertiesService.getScriptProperties(); }

function planilha_() {
  const p = props_();
  const id = p.getProperty('PLANILHA');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create(NOME_PLANILHA);
  const a = ss.getSheets()[0];
  a.setName('Solicitacoes');
  a.getRange('A:H').setNumberFormat('@');
  a.appendRow(['token', 'criado', 'fornecedorId', 'razao', 'cnpj', 'prazo', 'dados', 'concluido']);
  const r = ss.insertSheet('Recebidos');
  r.getRange('A:P').setNumberFormat('@');
  r.appendRow(['id', 'token', 'fornecedorId', 'razao', 'cnpj', 'doc', 'nome', 'tipo', 'tamanho', 'validade',
    'arquivoId', 'recebido', 'responsavel', 'email', 'obs', 'importado']);
  p.setProperty('PLANILHA', ss.getId());
  try { DriveApp.getFileById(ss.getId()).moveTo(pasta_()); } catch (e) {}
  return ss;
}

// Cria a aba se ela ainda não existir (planilhas criadas pela versão 1 não têm a aba Questionarios).
function aba_(nome, cab) {
  const ss = planilha_();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1000, cab.length).setNumberFormat('@');
    sh.appendRow(cab);
  }
  return sh;
}
function questionarios_() {
  return aba_('Questionarios', ['id', 'token', 'fornecedorId', 'razao', 'cnpj', 'dados', 'recebido', 'responsavel', 'importado']);
}

function pasta_() {
  const p = props_();
  if (PASTA_ID && PASTA_ID.indexOf('__') !== 0) return DriveApp.getFolderById(PASTA_ID);
  const id = p.getProperty('PASTA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(NOME_PASTA);
  p.setProperty('PASTA', f.getId());
  return f;
}

function subpasta_(nome) {
  const p = pasta_();
  const it = p.getFoldersByName(nome);
  return it.hasNext() ? it.next() : p.createFolder(nome);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function linhas_(sh) {
  const v = sh.getDataRange().getValues();
  const h = v.shift();
  const tz = Session.getScriptTimeZone();
  // Datas que a planilha converteu voltam como texto aaaa-mm-dd.
  const txt = x => x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : x;
  return v.map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => o[k] = txt(r[j])); return o; });
}

function solicitacao_(token) {
  if (!token) return null;
  return linhas_(planilha_().getSheetByName('Solicitacoes')).find(r => String(r.token) === token) || null;
}

function logo_() {
  const id = props_().getProperty('LOGO');
  if (!id) return '';
  try { return DriveApp.getFileById(id).getBlob().getDataAsString(); } catch (e) { return ''; }
}

function agora_() { return new Date().toISOString(); }

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.acao === 'solicitacao') {
      const s = solicitacao_(String(p.t || ''));
      if (!s) return out_({ ok: false, erro: 'Link inválido ou expirado. Peça um novo link a quem solicitou os documentos.' });
      const d = JSON.parse(s.dados);
      d.logo = logo_();
      d.concluido = String(s.concluido || '');
      return out_({ ok: true, dados: d });
    }
    if (p.chave !== CHAVE) return out_({ ok: false, erro: 'Chave inválida. Copie de novo o código do script pelo sistema.' });
    if (p.acao === 'ping') return out_({ ok: true, versao: VERSAO, pasta: pasta_().getUrl() });
    if (p.acao === 'pendentes') {
      const itens = linhas_(planilha_().getSheetByName('Recebidos'))
        .filter(x => !x.importado)
        .map(x => { delete x._row; return x; });
      const quests = linhas_(questionarios_())
        .filter(x => !x.importado)
        .map(x => { delete x._row; return x; });
      return out_({ ok: true, itens: itens, quests: quests });
    }
    if (p.acao === 'arquivo') {
      const f = DriveApp.getFileById(String(p.id));
      const b = f.getBlob();
      return out_({ ok: true, nome: f.getName(), tipo: b.getContentType(), dados: Utilities.base64Encode(b.getBytes()) });
    }
    return out_({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    return out_({ ok: false, erro: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const b = JSON.parse(e.postData.contents);

    if (b.acao === 'registrar') {
      if (b.chave !== CHAVE) return out_({ ok: false, erro: 'Chave inválida.' });
      const d = b.dados;
      planilha_().getSheetByName('Solicitacoes').appendRow([String(d.token), agora_(), String(d.fornecedor.id),
        String(d.fornecedor.razao), String(d.fornecedor.cnpj), String(d.prazo || ''), JSON.stringify(d), '']);
      if (typeof b.logo === 'string') {
        const p = props_();
        if (p.getProperty('LOGO_HASH') !== String(b.logoHash || '')) {
          const ant = p.getProperty('LOGO');
          if (ant) { try { DriveApp.getFileById(ant).setTrashed(true); } catch (x) {} }
          if (b.logo) {
            const f = pasta_().createFile('logomarca-portal.txt', b.logo, 'text/plain');
            p.setProperty('LOGO', f.getId());
          } else p.deleteProperty('LOGO');
          p.setProperty('LOGO_HASH', String(b.logoHash || ''));
        }
      }
      return out_({ ok: true });
    }

    if (b.acao === 'enviar') {
      const s = solicitacao_(String(b.token || ''));
      if (!s) return out_({ ok: false, erro: 'Link inválido ou expirado.' });
      const d = JSON.parse(s.dados);
      const def = d.docs.find(x => x.k === b.doc.k);
      if (!def) return out_({ ok: false, erro: 'Este documento não foi solicitado.' });
      if (b.doc.na === true) {
        planilha_().getSheetByName('Recebidos').appendRow([Utilities.getUuid(), String(b.token), String(d.fornecedor.id),
          String(d.fornecedor.razao), String(d.fornecedor.cnpj), String(def.k), '', 'nao-aplicavel', '0', '', '', agora_(),
          String(b.responsavel || '').slice(0, 120), String(b.email || '').slice(0, 120), String(b.obs || '').slice(0, 500), '']);
        return out_({ ok: true });
      }
      const bytes = Utilities.base64Decode(String(b.doc.dados || ''));
      if (!bytes.length) return out_({ ok: false, erro: 'Arquivo vazio.' });
      if (bytes.length > LIMITE) return out_({ ok: false, erro: 'Arquivo maior que 10 MB.' });
      const nome = String(b.doc.nome || def.n).slice(0, 180);
      const tipo = String(b.doc.tipo || 'application/octet-stream');
      const pasta = subpasta_(d.fornecedor.razao + ' — ' + d.fornecedor.cnpj);
      const f = pasta.createFile(Utilities.newBlob(bytes, tipo, nome));
      const venc = /^\d{4}-\d{2}-\d{2}$/.test(String(b.doc.venc || '')) ? String(b.doc.venc) : '';
      planilha_().getSheetByName('Recebidos').appendRow([Utilities.getUuid(), String(b.token), String(d.fornecedor.id),
        String(d.fornecedor.razao), String(d.fornecedor.cnpj), String(def.k), nome, tipo, String(bytes.length), venc ? "'" + venc : '',
        f.getId(), agora_(), String(b.responsavel || '').slice(0, 120), String(b.email || '').slice(0, 120),
        String(b.obs || '').slice(0, 500), '']);
      return out_({ ok: true });
    }

    // Questionário de autoavaliação respondido pelo fornecedor no portal.
    if (b.acao === 'questionario') {
      const s = solicitacao_(String(b.token || ''));
      if (!s) return out_({ ok: false, erro: 'Link inválido ou expirado.' });
      const d = JSON.parse(s.dados);
      if (!d.quest) return out_({ ok: false, erro: 'Este link não inclui questionário.' });
      const txt = JSON.stringify(b.quest || {});
      if (txt.length > 40000) return out_({ ok: false, erro: 'Questionário grande demais.' });
      questionarios_().appendRow([Utilities.getUuid(), String(b.token), String(d.fornecedor.id), String(d.fornecedor.razao),
        String(d.fornecedor.cnpj), txt, agora_(), String(b.responsavel || '').slice(0, 120), '']);
      return out_({ ok: true });
    }

    if (b.acao === 'concluir') {
      const s = solicitacao_(String(b.token || ''));
      if (!s) return out_({ ok: false, erro: 'Link inválido.' });
      const sh = planilha_().getSheetByName('Solicitacoes');
      sh.getRange(s._row, 8).setValue(agora_());
      const d = JSON.parse(s.dados);
      if (d.emailRetorno) {
        try {
          MailApp.sendEmail(d.emailRetorno,
            'Documentos recebidos — ' + d.fornecedor.razao,
            d.fornecedor.razao + ' (CNPJ ' + d.fornecedor.cnpj + ') enviou ' + Number(b.qtd || 0) +
            ' documento(s)' + (b.na ? ', informou ' + Number(b.na) + ' como não aplicável(is)' : '') + (b.quest ? ' e o questionário de autoavaliação' : '') + ' pelo portal' + (b.responsavel ? ', por ' + b.responsavel : '') + '.\n\n' +
            (b.obs ? 'Observações: ' + b.obs + '\n\n' : '') +
            'Abra o sistema de homologação: os arquivos são anexados automaticamente na ficha do fornecedor para conferência' +
            (b.quest ? ', e o questionário entra na aba Questionário já pontuado.' : '.'));
        } catch (x) {}
      }
      return out_({ ok: true });
    }

    // Arquivo anexado pela equipe dentro do sistema: guarda na pasta do fornecedor e devolve o ID.
    if (b.acao === 'anexar') {
      if (b.chave !== CHAVE) return out_({ ok: false, erro: 'Chave inválida.' });
      const bytes = Utilities.base64Decode(String(b.dados || ''));
      if (!bytes.length) return out_({ ok: false, erro: 'Arquivo vazio.' });
      if (bytes.length > 15 * 1024 * 1024) return out_({ ok: false, erro: 'Arquivo maior que 15 MB.' });
      const fo = b.fornecedor || {};
      const pasta = subpasta_(String(fo.razao || 'Sem nome') + ' — ' + String(fo.cnpj || ''));
      const f = pasta.createFile(Utilities.newBlob(bytes, String(b.tipo || 'application/octet-stream'), String(b.nome || 'arquivo').slice(0, 180)));
      return out_({ ok: true, id: f.getId() });
    }

    // E-mail com o link do portal, enviado pela conta Google dona do script (só o sistema, com a chave).
    if (b.acao === 'email') {
      if (b.chave !== CHAVE) return out_({ ok: false, erro: 'Chave inválida.' });
      const para = String(b.para || '').split(/[;,]/).map(x => x.trim()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
      if (!para.length || para.length > 5) return out_({ ok: false, erro: 'E-mail do fornecedor inválido.' });
      const corpo = String(b.corpo || '').slice(0, 20000);
      const html = corpo.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
        .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>');
      const op = { to: para.join(','), subject: String(b.assunto || 'Documentos para homologação').slice(0, 200), body: corpo,
        htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' + html + '</div>' };
      if (b.nome) op.name = String(b.nome).slice(0, 80);
      if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(b.responder || ''))) op.replyTo = String(b.responder);
      MailApp.sendEmail(op);
      return out_({ ok: true, restantes: MailApp.getRemainingDailyQuota() });
    }

    if (b.acao === 'importados') {
      if (b.chave !== CHAVE) return out_({ ok: false, erro: 'Chave inválida.' });
      const ids = new Set((b.ids || []).map(String));
      const t = agora_();
      const sh = planilha_().getSheetByName('Recebidos');
      linhas_(sh).forEach(r => { if (ids.has(String(r.id))) sh.getRange(r._row, 16).setValue(t); });
      const sq = questionarios_();
      linhas_(sq).forEach(r => { if (ids.has(String(r.id))) sq.getRange(r._row, 9).setValue(t); });
      return out_({ ok: true });
    }

    return out_({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    return out_({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}
