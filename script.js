// --- 1. GESTIONE SCHEDE (DIARIO / DIETA / PROFILO) ---
const tabs = {
  diario: { btn: document.getElementById('btn-tab-diario'), sez: document.getElementById('sezione-diario') },
  dieta:  { btn: document.getElementById('btn-tab-dieta'),  sez: document.getElementById('sezione-dieta') },
  profilo:{ btn: document.getElementById('btn-tab-profilo'),sez: document.getElementById('sezione-profilo') }
};

function mostraScheda(nome) {
  Object.keys(tabs).forEach(k => {
    tabs[k].sez.classList.toggle('nascosto', k !== nome);
    tabs[k].btn.classList.toggle('attivo', k === nome);
  });
  if (nome === 'diario') aggiornaDiario();
  if (nome === 'dieta') aggiornaListaDieta();
  if (nome === 'profilo') aggiornaListaMisure();
}

tabs.diario.btn.addEventListener('click', () => mostraScheda('diario'));
tabs.dieta.btn.addEventListener('click', () => mostraScheda('dieta'));
tabs.profilo.btn.addEventListener('click', () => mostraScheda('profilo'));

// --- 2. GESTIONE DATE (STORICO GIORNI) ---
let dataSelezionata = new Date();

function formattaChiaveData(data) {
  const anno = data.getFullYear();
  const mese = String(data.getMonth() + 1).padStart(2, '0');
  const giorno = String(data.getDate()).padStart(2, '0');
  return `${anno}-${mese}-${giorno}`;
}

function eOggi(data) {
  return formattaChiaveData(data) === formattaChiaveData(new Date());
}

const btnGiornoPrec = document.getElementById('btn-giorno-prec');
const btnGiornoSucc = document.getElementById('btn-giorno-succ');
const labelData = document.getElementById('label-data');

btnGiornoPrec.addEventListener('click', () => {
  dataSelezionata.setDate(dataSelezionata.getDate() - 1);
  aggiornaDiario();
});

btnGiornoSucc.addEventListener('click', () => {
  if (!eOggi(dataSelezionata)) {
    dataSelezionata.setDate(dataSelezionata.getDate() + 1);
    aggiornaDiario();
  }
});

// --- 3. GESTIONE PROFILO E FABBISOGNO ---
const formProfilo = document.getElementById('form-profilo');
const boxRisultato = document.getElementById('risultato');

function mostraRisultato(dati) {
  const pctPro = dati.pctPro ?? 30;
  const pctCarb = dati.pctCarb ?? 45;
  const pctGras = dati.pctGras ?? 25;

  boxRisultato.innerHTML = `
    <div style="background: #e8f8f5; padding: 16px; border-radius: 12px; border: 1px solid #00b894; margin-top: 20px;">
      <h3 style="color: #008f72; margin-bottom: 8px;">Il tuo Obiettivo Giornaliero</h3>
      <p style="font-size: 1.4rem; font-weight: bold; margin-bottom: 12px;">${dati.calorie} kcal</p>
      <p>🥩 <strong>Proteine:</strong> ${dati.proteine} g <span style="color:#636e72; font-size:0.85rem;">(${pctPro}%)</span></p>
      <p>🍝 <strong>Carboidrati:</strong> ${dati.carboidrati} g <span style="color:#636e72; font-size:0.85rem;">(${pctCarb}%)</span></p>
      <p>🥑 <strong>Grassi:</strong> ${dati.grassi} g <span style="color:#636e72; font-size:0.85rem;">(${pctGras}%)</span></p>
    </div>
  `;
}

let profiloSalvato = JSON.parse(localStorage.getItem('profiloDieta'));
if (profiloSalvato) {
  if (profiloSalvato.pctPro) document.getElementById('pct-pro').value = profiloSalvato.pctPro;
  if (profiloSalvato.pctCarb) document.getElementById('pct-carb').value = profiloSalvato.pctCarb;
  if (profiloSalvato.pctGras) document.getElementById('pct-gras').value = profiloSalvato.pctGras;
  mostraRisultato(profiloSalvato);
}

formProfilo.addEventListener('submit', function(evento) {
  evento.preventDefault();

  const sesso = document.getElementById('sesso').value;
  const eta = Number(document.getElementById('eta').value);
  const peso = Number(document.getElementById('peso').value);
  const altezza = Number(document.getElementById('altezza').value);
  const attivita = Number(document.getElementById('attivita').value);
  const obiettivo = Number(document.getElementById('obiettivo').value);

  const pctPro = Number(document.getElementById('pct-pro').value);
  const pctCarb = Number(document.getElementById('pct-carb').value);
  const pctGras = Number(document.getElementById('pct-gras').value);

  const sommaPct = pctPro + pctCarb + pctGras;
  if (sommaPct !== 100) {
    boxRisultato.innerHTML = `
      <div style="background: #fdebd0; padding: 14px; border-radius: 12px; border: 1px solid #e17055; margin-top: 20px; color: #d35400;">
        ⚠️ Le percentuali dei macronutrienti devono fare <strong>100%</strong> in totale (ora fanno <strong>${sommaPct}%</strong>).
      </div>
    `;
    return;
  }

  const bmr = (sesso === 'M')
    ? (10 * peso) + (6.25 * altezza) - (5 * eta) + 5
    : (10 * peso) + (6.25 * altezza) - (5 * eta) - 161;

  const calorie = Math.round((bmr * attivita) + obiettivo);
  const proteine = Math.round((calorie * (pctPro / 100)) / 4);
  const carboidrati = Math.round((calorie * (pctCarb / 100)) / 4);
  const grassi = Math.round((calorie * (pctGras / 100)) / 9);

  profiloSalvato = { calorie, proteine, carboidrati, grassi, pctPro, pctCarb, pctGras };
  localStorage.setItem('profiloDieta', JSON.stringify(profiloSalvato));
  mostraRisultato(profiloSalvato);
  aggiornaDiario();
});

// --- 4. DIARIO PESO E CIRCONFERENZE ---
const formMisure = document.getElementById('form-misure');
const listaMisureEl = document.getElementById('lista-misure');
const btnToggleGrafico = document.getElementById('btn-toggle-grafico');
const boxGrafico = document.getElementById('box-grafico');
let storicoMisure = JSON.parse(localStorage.getItem('storicoMisure')) || [];

function disegnaGraficoPeso() {
  if (storicoMisure.length < 2) {
    boxGrafico.innerHTML = '<p class="testo-piccolo" style="text-align:center; margin:0;">Inserisci almeno 2 misurazioni per vedere il grafico!</p>';
    return;
  }

  // Ordiniamo dalla più vecchia (sinistra) alla più recente (destra)
  const dati = [...storicoMisure].reverse();
  const pesi = dati.map(d => d.peso);
  const minPeso = Math.min(...pesi) - 1;
  const maxPeso = Math.max(...pesi) + 1;
  const range = maxPeso - minPeso || 1;

  const larghezza = 340;
  const altezza = 150;
  const padX = 28;
  const padY = 25;

  const punti = dati.map((d, i) => {
    const x = padX + (i / (dati.length - 1)) * (larghezza - padX * 2);
    const y = altezza - padY - ((d.peso - minPeso) / range) * (altezza - padY * 2);
    return { x, y, peso: d.peso, data: d.data };
  });

  const linea = punti.map(p => `${p.x},${p.y}`).join(' ');
  const cerchi = punti.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#6c5ce7" />
    <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="10" font-weight="bold" fill="#2d3436">${p.peso}</text>
  `).join('');

  boxGrafico.innerHTML = `
    <svg viewBox="0 0 ${larghezza} ${altezza}" style="width:100%; height:auto; display:block;">
      <polyline fill="none" stroke="#6c5ce7" stroke-width="2.5" points="${linea}" />
      ${cerchi}
      <text x="${padX}" y="${altezza - 5}" text-anchor="start" font-size="9" fill="#636e72">${dati[0].data}</text>
      <text x="${larghezza - padX}" y="${altezza - 5}" text-anchor="end" font-size="9" fill="#636e72">${dati[dati.length - 1].data}</text>
    </svg>
  `;
}

btnToggleGrafico.addEventListener('click', () => {
  const aperto = !boxGrafico.classList.toggle('nascosto');
  btnToggleGrafico.textContent = aperto ? '📉 Nascondi Grafico' : '📈 Mostra Grafico Andamento';
  if (aperto) disegnaGraficoPeso();
});

function aggiornaListaMisure() {
  listaMisureEl.innerHTML = '';
  storicoMisure.forEach((m, indice) => {
    const dettagli = [];
    if (m.vita) dettagli.push(`Vita: ${m.vita}cm`);
    if (m.bacino) dettagli.push(`Bacino: ${m.bacino}cm`);
    if (m.petto) dettagli.push(`Petto: ${m.petto}cm`);

    // Calcolo differenza rispetto alla pesata precedente
    let badgeDiff = '';
    const precedente = storicoMisure[indice + 1];
    if (precedente) {
      const diff = Number((m.peso - precedente.peso).toFixed(1));
      if (diff < 0) badgeDiff = `<span class="badge-diff diff-meno">${diff} kg</span>`;
      else if (diff > 0) badgeDiff = `<span class="badge-diff diff-piu">+${diff} kg</span>`;
      else badgeDiff = `<span class="badge-diff diff-uguale">0 kg</span>`;
    }

    const li = document.createElement('li');
    li.className = 'pasto-item misura-item';
    li.innerHTML = `
      <div class="pasto-info">
        <strong>${m.peso} kg</strong>${badgeDiff} <span style="color:#636e72; font-size:0.85rem;">(${m.data})</span>
        ${dettagli.length ? `<small>📏 ${dettagli.join(' · ')}</small>` : ''}
      </div>
      <button class="btn-elimina" onclick="eliminaMisura(${indice})">✕</button>
    `;
    listaMisureEl.appendChild(li);
  });

  if (!boxGrafico.classList.contains('nascosto')) {
    disegnaGraficoPeso();
  }
}

function eliminaMisura(indice) {
  storicoMisure.splice(indice, 1);
  localStorage.setItem('storicoMisure', JSON.stringify(storicoMisure));
  aggiornaListaMisure();
}

formMisure.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const nuovaMisura = {
    data: new Date().toLocaleDateString('it-IT'),
    peso: Number(document.getElementById('misura-peso').value),
    vita: Number(document.getElementById('misura-vita').value) || null,
    bacino: Number(document.getElementById('misura-bacino').value) || null,
    petto: Number(document.getElementById('misura-petto').value) || null
  };
  storicoMisure.unshift(nuovaMisura);
  localStorage.setItem('storicoMisure', JSON.stringify(storicoMisure));
  formMisure.reset();
  aggiornaListaMisure();
});

// --- 5. GESTIONE CHIAVE API GEMINI ---
const inputApiKey = document.getElementById('input-api-key');
const btnSalvaApi = document.getElementById('btn-salva-api');
const statoApi = document.getElementById('stato-api');

if (localStorage.getItem('geminiApiKey')) {
  inputApiKey.value = localStorage.getItem('geminiApiKey');
  statoApi.textContent = '✅ Chiave AI salvata e pronta!';
}

btnSalvaApi.addEventListener('click', () => {
  const chiave = inputApiKey.value.trim();
  if (!chiave) {
    statoApi.textContent = '⚠️ Incolla prima una chiave valida.';
    return;
  }
  localStorage.setItem('geminiApiKey', chiave);
  statoApi.textContent = '✅ Chiave AI salvata con successo!';
});

async function richiediJsonGemini(partiContenuto, elementoStato) {
  const apiKey = localStorage.getItem('geminiApiKey');
  if (!apiKey) {
    elementoStato.textContent = '⚠️ Vai in "Profilo" e inserisci prima la tua Chiave AI!';
    return null;
  }

  elementoStato.textContent = '⏳ Sto elaborando con l\'AI...';

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const risposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: partiContenuto }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    const dati = await risposta.json();
    if (!risposta.ok) {
      throw new Error(dati.error?.message || 'Errore nella chiamata AI');
    }

    const testoJson = dati.candidates[0].content.parts[0].text;
    return JSON.parse(testoJson);
  } catch (errore) {
    elementoStato.textContent = '❌ Errore: ' + errore.message;
    return null;
  }
}

// --- 6. AI NEL DIARIO (SINGOLO PASTO) ---
const btnAiTesto = document.getElementById('btn-ai-testo');
const btnAiFoto = document.getElementById('btn-ai-foto');
const inputFoto = document.getElementById('input-foto');
const statoAi = document.getElementById('stato-ai');

function compilaModuloPasto(valori) {
  if (!valori) return;
  if (valori.nome) document.getElementById('nome-pasto').value = valori.nome;
  if (valori.ingredienti) document.getElementById('ingredienti-pasto').value = valori.ingredienti;
  if (valori.grammi) document.getElementById('grammi-pasto').value = Math.round(valori.grammi);
  document.getElementById('cal-pasto').value = Math.round(valori.calorie || 0);
  document.getElementById('pro-pasto').value = Math.round(valori.proteine || 0);
  document.getElementById('carb-pasto').value = Math.round(valori.carboidrati || 0);
  document.getElementById('gras-pasto').value = Math.round(valori.grassi || 0);
  statoAi.textContent = '✨ Valori calcolati! Controlla e premi "+ Aggiungi al Diario".';
}

btnAiTesto.addEventListener('click', async () => {
  const nome = document.getElementById('nome-pasto').value.trim();
  const ingredienti = document.getElementById('ingredienti-pasto').value.trim();
  const grammi = document.getElementById('grammi-pasto').value.trim();

  if (!nome && !ingredienti) {
    statoAi.textContent = '⚠️ Scrivi prima cosa hai mangiato o gli ingredienti!';
    return;
  }

  const prompt = `Sei un nutrizionista. Calcola i valori nutrizionali stimati per questo pasto: "${nome}". Ingredienti: "${ingredienti}". Grammi totali indicati: "${grammi}".
  Rispondi SOLO con un oggetto JSON in italiano con queste chiavi esatte: {"nome": string, "ingredienti": string, "grammi": number, "calorie": number, "proteine": number, "carboidrati": number, "grassi": number}.`;

  const valori = await richiediJsonGemini([{ text: prompt }], statoAi);
  compilaModuloPasto(valori);
});

btnAiFoto.addEventListener('click', () => inputFoto.click());

inputFoto.addEventListener('change', (evento) => {
  const file = evento.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    const base64Data = reader.result.split(',')[1];
    const prompt = `Sei un nutrizionista. Guarda questa foto del pasto, identifica il piatto, stima gli ingredienti e le porzioni in grammi, e calcola calorie, proteine, carboidrati e grassi.
    Rispondi SOLO con un oggetto JSON in italiano con queste chiavi esatte: {"nome": string, "ingredienti": string, "grammi": number, "calorie": number, "proteine": number, "carboidrati": number, "grassi": number}.`;

    const valori = await richiediJsonGemini([
      { text: prompt },
      { inlineData: { mimeType: file.type, data: base64Data } }
    ], statoAi);
    compilaModuloPasto(valori);
  };
  reader.readAsDataURL(file);
  inputFoto.value = '';
});

// --- 7. SEZIONE LA MIA DIETA ---
const testoDietaEl = document.getElementById('testo-dieta');
const btnDietaTesto = document.getElementById('btn-dieta-testo');
const btnDietaFoto = document.getElementById('btn-dieta-foto');
const inputFotoDieta = document.getElementById('input-foto-dieta');
const statoDietaAi = document.getElementById('stato-dieta-ai');
const listaDietaEl = document.getElementById('lista-dieta');
const msgDietaVuota = document.getElementById('messaggio-dieta-vuota');
const btnSvuotaDieta = document.getElementById('btn-svuota-dieta');

let pianoDieta = JSON.parse(localStorage.getItem('pianoDieta')) || [];

function aggiornaListaDieta() {
  listaDietaEl.innerHTML = '';
  msgDietaVuota.style.display = pianoDieta.length === 0 ? 'block' : 'none';

  pianoDieta.forEach((pasto, indice) => {
    const testoIngredienti = pasto.ingredienti ? `<small style="color: #008f72;">📝 ${pasto.ingredienti}</small>` : '';
    const li = document.createElement('li');
    li.className = 'pasto-item';
    li.innerHTML = `
      <div class="pasto-info">
        <strong>${pasto.tipo}: ${pasto.nome}</strong>
        ${testoIngredienti}
        <small>${pasto.calorie} kcal · P:${pasto.proteine}g C:${pasto.carboidrati}g G:${pasto.grassi}g</small>
      </div>
      <div class="azioni-dieta">
        <button class="btn-segna" onclick="segnaDaDieta(${indice}, this)">+ Segna oggi</button>
        <button class="btn-elimina" onclick="eliminaDaDieta(${indice})">✕</button>
      </div>
    `;
    listaDietaEl.appendChild(li);
  });
}

function segnaDaDieta(indice, pulsante) {
  const chiave = 'pasti_' + formattaChiaveData(dataSelezionata);
  const pastiGiorno = JSON.parse(localStorage.getItem(chiave)) || [];
  pastiGiorno.push({ ...pianoDieta[indice] });
  localStorage.setItem(chiave, JSON.stringify(pastiGiorno));
  aggiornaDiario();

  pulsante.textContent = '✅ Aggiunto!';
  pulsante.style.backgroundColor = '#0984e3';
  setTimeout(() => {
    pulsante.textContent = '+ Segna oggi';
    pulsante.style.backgroundColor = '#00b894';
  }, 1500);
}

function eliminaDaDieta(indice) {
  pianoDieta.splice(indice, 1);
  localStorage.setItem('pianoDieta', JSON.stringify(pianoDieta));
  aggiornaListaDieta();
}

btnSvuotaDieta.addEventListener('click', () => {
  if (confirm('Vuoi davvero cancellare tutto il piano alimentare salvato?')) {
    pianoDieta = [];
    localStorage.setItem('pianoDieta', JSON.stringify(pianoDieta));
    aggiornaListaDieta();
  }
});

const promptDietaBase = `Sei un nutrizionista. Estrai tutti i pasti da questa dieta e per ognuno calcola i valori nutrizionali stimati.
Rispondi SOLO con un oggetto JSON in italiano con questa struttura esatta:
{"pasti": [{"tipo": "Colazione" | "Pranzo" | "Cena" | "Spuntino", "nome": string, "ingredienti": string, "grammi": number, "calorie": number, "proteine": number, "carboidrati": number, "grassi": number}]}.`;

btnDietaTesto.addEventListener('click', async () => {
  const testo = testoDietaEl.value.trim();
  if (!testo) {
    statoDietaAi.textContent = '⚠️ Scrivi o incolla prima la tua dieta nel riquadro sopra!';
    return;
  }

  const risultato = await richiediJsonGemini([
    { text: promptDietaBase + '\n\nEcco la dieta:\n' + testo }
  ], statoDietaAi);

  if (risultato && Array.isArray(risultato.pasti)) {
    pianoDieta = pianoDieta.concat(risultato.pasti);
    localStorage.setItem('pianoDieta', JSON.stringify(pianoDieta));
    testoDietaEl.value = '';
    statoDietaAi.textContent = `✅ Caricati ${risultato.pasti.length} pasti nel tuo piano!`;
    aggiornaListaDieta();
  }
});

btnDietaFoto.addEventListener('click', () => inputFotoDieta.click());

inputFotoDieta.addEventListener('change', (evento) => {
  const file = evento.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    const base64Data = reader.result.split(',')[1];
    const risultato = await richiediJsonGemini([
      { text: promptDietaBase },
      { inlineData: { mimeType: file.type, data: base64Data } }
    ], statoDietaAi);

    if (risultato && Array.isArray(risultato.pasti)) {
      pianoDieta = pianoDieta.concat(risultato.pasti);
      localStorage.setItem('pianoDieta', JSON.stringify(pianoDieta));
      statoDietaAi.textContent = `✅ Estratti ${risultato.pasti.length} pasti dalla foto della dieta!`;
      aggiornaListaDieta();
    }
  };
  reader.readAsDataURL(file);
  inputFotoDieta.value = '';
});

// --- 8. GESTIONE DIARIO DEI PASTI E ACQUA ---
const formPasto = document.getElementById('form-pasto');
const listaPastiEl = document.getElementById('lista-pasti');
const btnAcquaPiu = document.getElementById('btn-acqua-piu');
const btnAcquaMeno = document.getElementById('btn-acqua-meno');

function aggiornaAcqua(variazione = 0) {
  const chiaveAcqua = 'acqua_' + formattaChiaveData(dataSelezionata);
  let ml = Number(localStorage.getItem(chiaveAcqua)) || 0;
  ml = Math.max(0, ml + variazione);
  localStorage.setItem(chiaveAcqua, ml);

  const targetAcqua = 2000;
  document.getElementById('conteggio-acqua').textContent = `${ml} / ${targetAcqua} ml`;
  const perc = Math.min((ml / targetAcqua) * 100, 100);
  document.getElementById('barra-acqua').style.width = perc + '%';
}

btnAcquaPiu.addEventListener('click', () => aggiornaAcqua(250));
btnAcquaMeno.addEventListener('click', () => aggiornaAcqua(-250));

function aggiornaDiario() {
  // Aggiorna etichetta data
  if (eOggi(dataSelezionata)) {
    labelData.textContent = 'Oggi';
    btnGiornoSucc.disabled = true;
  } else {
    labelData.textContent = dataSelezionata.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
    btnGiornoSucc.disabled = false;
  }

  aggiornaAcqua(0);

  const chiave = 'pasti_' + formattaChiaveData(dataSelezionata);
  const pastiGiorno = JSON.parse(localStorage.getItem(chiave)) || [];

  listaPastiEl.innerHTML = '';
  let totCal = 0, totPro = 0, totCarb = 0, totGras = 0;

  pastiGiorno.forEach((pasto, indice) => {
    totCal += Math.round(pasto.calorie || 0);
    totPro += Math.round(pasto.proteine || 0);
    totCarb += Math.round(pasto.carboidrati || 0);
    totGras += Math.round(pasto.grassi || 0);

    const testoGrammi = pasto.grammi ? ` - ${Math.round(pasto.grammi)}g` : '';
    const testoIngredienti = pasto.ingredienti ? `<small style="color: #008f72;">📝 ${pasto.ingredienti}</small>` : '';
    const li = document.createElement('li');
    li.className = 'pasto-item';
    li.innerHTML = `
      <div class="pasto-info">
        <strong>${pasto.nome}${testoGrammi}</strong> (${pasto.tipo})
        ${testoIngredienti}
        <small>${Math.round(pasto.calorie)} kcal · P:${Math.round(pasto.proteine)}g C:${Math.round(pasto.carboidrati)}g G:${Math.round(pasto.grassi)}g</small>
      </div>
      <button class="btn-elimina" onclick="eliminaPasto(${indice})">✕</button>
    `;
    listaPastiEl.appendChild(li);
  });

  const targetCal = profiloSalvato ? profiloSalvato.calorie : 2000;
  document.getElementById('conteggio-calorie').textContent = `${totCal} / ${targetCal} kcal`;
  document.getElementById('tot-proteine').textContent = totPro;
  document.getElementById('tot-carboidrati').textContent = totCarb;
  document.getElementById('tot-grassi').textContent = totGras;

  const percentuale = Math.min((totCal / targetCal) * 100, 100);
  const barra = document.getElementById('barra-calorie');
  barra.style.width = percentuale + '%';
  barra.style.backgroundColor = totCal > targetCal ? '#e17055' : '#00b894';
}

function eliminaPasto(indice) {
  const chiave = 'pasti_' + formattaChiaveData(dataSelezionata);
  const pastiGiorno = JSON.parse(localStorage.getItem(chiave)) || [];
  pastiGiorno.splice(indice, 1);
  localStorage.setItem(chiave, JSON.stringify(pastiGiorno));
  aggiornaDiario();
}

formPasto.addEventListener('submit', function(evento) {
  evento.preventDefault();

  const nuovoPasto = {
    nome: document.getElementById('nome-pasto').value,
    ingredienti: document.getElementById('ingredienti-pasto').value.trim(),
    tipo: document.getElementById('tipo-pasto').value,
    grammi: Number(document.getElementById('grammi-pasto').value),
    calorie: Number(document.getElementById('cal-pasto').value),
    proteine: Number(document.getElementById('pro-pasto').value),
    carboidrati: Number(document.getElementById('carb-pasto').value),
    grassi: Number(document.getElementById('gras-pasto').value)
  };

  const chiave = 'pasti_' + formattaChiaveData(dataSelezionata);
  const pastiGiorno = JSON.parse(localStorage.getItem(chiave)) || [];
  pastiGiorno.push(nuovoPasto);
  localStorage.setItem(chiave, JSON.stringify(pastiGiorno));
  formPasto.reset();
  statoAi.textContent = '';
  aggiornaDiario();
});

// Avvio iniziale
aggiornaDiario();
aggiornaListaDieta();
aggiornaListaMisure();