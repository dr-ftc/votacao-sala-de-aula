const RESET_PIN = '1234'; // Altere aqui o PIN do professor (use '' se não quiser senha)
const TIME_ZONE = 'America/Sao_Paulo';
const CSV_HEADER = 'timestamp,rodada,votosA,votosB,votosC,votosD';
const HIST_CHUNK_SIZE = 7500; // Margem segura abaixo do limite de 9 KB por propriedade
const HIST_MAX_CHUNKS = 58;   // Margem segura abaixo do limite total de 500 KB

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = params.action ? String(params.action) : '';

  // Chamada anônima (fetch) vinda da página dos alunos no Google Sites
  if (action === 'studentState') {
    return jsonResponse(formatStudentState(getStateInternal()));
  }

  const page = params.page ? String(params.page).toLowerCase() : '';
  if (page === 'resultados') {
    return HtmlService.createHtmlOutputFromFile('Resultados')
      .setTitle('Resultados — Painel do Professor')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Votação A, B, C, D')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.action === 'vote') {
      return jsonResponse(submitVote(data.option, data.token));
    }

    return jsonResponse({ ok: false, error: 'Ação inválida.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Erro ao processar requisição.' });
  }
}

function isPinValid(pin) {
  if (RESET_PIN === '') return true;
  if (pin === null || typeof pin === 'undefined') return false;
  return String(pin) === String(RESET_PIN);
}

function getStateInternal(props) {
  const store = props || PropertiesService.getScriptProperties();
  const raw = store.getProperty('POLL_STATE');
  if (!raw) {
    return { A: 0, B: 0, C: 0, D: 0, round: 1, token: 1 };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      A: Number(parsed.A) || 0,
      B: Number(parsed.B) || 0,
      C: Number(parsed.C) || 0,
      D: Number(parsed.D) || 0,
      round: Number(parsed.round) || 1,
      token: Number(parsed.token) || 1
    };
  } catch (err) {
    return { A: 0, B: 0, C: 0, D: 0, round: 1, token: 1 };
  }
}

function getHistoryMeta(props) {
  const raw = props.getProperty('HIST_META');
  if (!raw) {
    return { chunks: 0, rows: 0, lastSig: '' };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      chunks: Math.max(0, Number(parsed.chunks) || 0),
      rows: Math.max(0, Number(parsed.rows) || 0),
      lastSig: parsed.lastSig ? String(parsed.lastSig) : ''
    };
  } catch (err) {
    return { chunks: 0, rows: 0, lastSig: '' };
  }
}

function appendHistoryRow(props, state) {
  const total = state.A + state.B + state.C + state.D;
  if (total === 0) {
    return { saved: false, reason: 'empty' };
  }

  const meta = getHistoryMeta(props);
  const sig = state.token + '|' + state.round + '|' + state.A + '|' + state.B + '|' + state.C + '|' + state.D;
  if (meta.lastSig === sig) {
    return { saved: false, reason: 'already_saved' };
  }

  const timestamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HH:mm:ss');
  const line = [timestamp, state.round, state.A, state.B, state.C, state.D].join(',');

  try {
    if (meta.chunks === 0) {
      props.setProperty('HIST_0', line);
      meta.chunks = 1;
    } else {
      const lastKey = 'HIST_' + (meta.chunks - 1);
      const lastVal = props.getProperty(lastKey) || '';
      const nextVal = lastVal ? (lastVal + '\n' + line) : line;
      if (nextVal.length <= HIST_CHUNK_SIZE) {
        props.setProperty(lastKey, nextVal);
      } else {
        if (meta.chunks >= HIST_MAX_CHUNKS) {
          return { saved: false, reason: 'quota_full' };
        }
        props.setProperty('HIST_' + meta.chunks, line);
        meta.chunks += 1;
      }
    }
    meta.rows += 1;
    meta.lastSig = sig;
    props.setProperty('HIST_META', JSON.stringify(meta));
    return { saved: true, line: line, rows: meta.rows };
  } catch (err) {
    return { saved: false, reason: 'quota_error' };
  }
}

function getHistoryCsvInternal(props, meta) {
  if (meta.chunks === 0) return CSV_HEADER;
  const all = props.getProperties();
  const parts = [CSV_HEADER];
  for (let i = 0; i < meta.chunks; i++) {
    const chunk = all['HIST_' + i];
    if (chunk) parts.push(chunk);
  }
  return parts.join('\n');
}

function formatStudentState(state) {
  return {
    round: state.round,
    token: state.token
  };
}

function formatResultsState(state, props) {
  const store = props || PropertiesService.getScriptProperties();
  const meta = getHistoryMeta(store);
  const total = state.A + state.B + state.C + state.D;
  const pct = function (n) {
    return total === 0 ? 0 : Math.round((n / total) * 1000) / 10;
  };
  return {
    counts: { A: state.A, B: state.B, C: state.C, D: state.D },
    percentages: {
      A: pct(state.A),
      B: pct(state.B),
      C: pct(state.C),
      D: pct(state.D)
    },
    total: total,
    round: state.round,
    token: state.token,
    pinRequired: RESET_PIN !== '',
    historyRows: meta.rows
  };
}

function getStudentState() {
  return formatStudentState(getStateInternal());
}

function getPollState(pin) {
  if (!isPinValid(pin)) {
    return { ok: false, unauthorized: true, error: 'PIN incorreto.' };
  }
  const props = PropertiesService.getScriptProperties();
  return { ok: true, state: formatResultsState(getStateInternal(props), props) };
}

function submitVote(option, clientToken) {
  if (['A', 'B', 'C', 'D'].indexOf(option) === -1) {
    return {
      ok: false,
      error: 'Opção inválida.',
      state: formatStudentState(getStateInternal())
    };
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { ok: false, error: 'Muitos votos ao mesmo tempo. Tente novamente.' };
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const state = getStateInternal(props);
    if (Number(clientToken) !== state.token) {
      return { outdated: true, state: formatStudentState(state) };
    }
    state[option] += 1;
    props.setProperty('POLL_STATE', JSON.stringify(state));
    return { ok: true, state: formatStudentState(state) };
  } finally {
    lock.releaseLock();
  }
}

function saveCurrentRound(pin) {
  if (!isPinValid(pin)) {
    return { ok: false, unauthorized: true, error: 'PIN incorreto.' };
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { ok: false, error: 'Servidor ocupado. Tente novamente.' };
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const current = getStateInternal(props);
    const saveRes = appendHistoryRow(props, current);
    if (!saveRes.saved) {
      let msg = 'Não há votos na rodada atual para salvar.';
      if (saveRes.reason === 'already_saved') {
        msg = 'Esta rodada já foi salva com os mesmos votos.';
      } else if (saveRes.reason === 'quota_full' || saveRes.reason === 'quota_error') {
        msg = 'Histórico cheio. Baixe e limpe o CSV para salvar novos registros.';
      }
      return { ok: false, error: msg, state: formatResultsState(current, props) };
    }
    return {
      ok: true,
      line: saveRes.line,
      state: formatResultsState(current, props)
    };
  } finally {
    lock.releaseLock();
  }
}

function getHistoryCsv(pin) {
  if (!isPinValid(pin)) {
    return { ok: false, unauthorized: true, error: 'PIN incorreto.' };
  }
  const props = PropertiesService.getScriptProperties();
  const meta = getHistoryMeta(props);
  return {
    ok: true,
    csv: getHistoryCsvInternal(props, meta),
    rows: meta.rows
  };
}

function clearHistory(pin) {
  if (!isPinValid(pin)) {
    return { ok: false, unauthorized: true, error: 'PIN incorreto.' };
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { ok: false, error: 'Servidor ocupado. Tente novamente.' };
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const meta = getHistoryMeta(props);
    for (let i = 0; i < meta.chunks; i++) {
      props.deleteProperty('HIST_' + i);
    }
    props.deleteProperty('HIST_META');
    const current = getStateInternal(props);
    return { ok: true, state: formatResultsState(current, props) };
  } finally {
    lock.releaseLock();
  }
}

function resetPoll(pin, resetRound) {
  if (!isPinValid(pin)) {
    return { ok: false, unauthorized: true, error: 'PIN incorreto.' };
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { ok: false, error: 'Servidor ocupado. Tente novamente.' };
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const current = getStateInternal(props);
    const saveRes = appendHistoryRow(props, current);

    const nextToken = Math.max(current.token + 1, Date.now());
    const nextState = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      round: resetRound ? 1 : current.round + 1,
      token: nextToken
    };
    props.setProperty('POLL_STATE', JSON.stringify(nextState));

    return {
      ok: true,
      savedHistory: saveRes.saved,
      historyWarning: (saveRes.reason === 'quota_full' || saveRes.reason === 'quota_error')
        ? 'Votos zerados, mas o histórico está cheio. Baixe e limpe o CSV.'
        : '',
      state: formatResultsState(nextState, props)
    };
  } finally {
    lock.releaseLock();
  }
}