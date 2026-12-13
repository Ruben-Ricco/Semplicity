# Diario delle fasi

Una voce per ogni fase o fine sprint: cosa abbiamo deciso, perché, cosa è andato e cosa cambia.
Serve a ricavare un metodo riutilizzabile per digitalizzare piccole imprese con l'AI.

---

## Fase 0 — Ideazione e pianificazione (29 novembre 2026)

**Cosa abbiamo fatto**
- Definito il problema: casa e impresa gestite su carta, scadenze perse, documenti introvabili.
- Scelto il canale: WhatsApp, perché l'utente lo usa già e non deve imparare nulla.
- Scritto il business plan v1 (costi per cliente, prezzi, limiti dei piani).
- Scomposto il prodotto in 16 sezioni e scelto l'ordine: prima Casa (bollette e documenti), poi Lavoro.
- Scelto il metodo: Scrum iterativo, sprint di una settimana, backlog su GitHub.

**Decisioni e perché**
- Una sola web app installabile (PWA) invece di un'app nativa: meno costi e un solo codice.
- Conferma obbligatoria prima di salvare: l'AI può sbagliare a leggere una foto.
- Limiti imposti dal sistema con blocco fino al pagamento: nessun costo a sorpresa.
- Multi-cliente da subito (tenant + RLS): rifarlo dopo costerebbe molto di più.

**Prossimo passo**
- Sprint 0: repository, board, Supabase, Vercel, numero WhatsApp di prova.

---

## Decisione — n8n al posto del codice per l'agente (29 novembre 2026)

**Cosa abbiamo deciso**
L'agente WhatsApp si costruisce su n8n invece che in codice. Supabase resta l'archivio; il codice serve solo per la web app.
Per ora lo usa solo papà, senza commercializzazione.

**Perché**
- Si arriva prima a qualcosa che papà può provare: i flussi si disegnano e si correggono a vista.
- Per un solo utente, la flessibilità di n8n vale più della scalabilità del codice.
- Come portfolio mostra un metodo replicabile anche da chi non programma.

**Il rischio e come lo evitiamo**
Il rischio è legarsi a n8n e dover rifare tutto se il progetto cresce. Per questo n8n fa solo da "regista":
- le regole (limiti, salvataggi, ricerche) sono funzioni SQL in Supabase, chiamate via RPC;
- i prompt sono file versionati in `prompts/`;
- gli strumenti dell'agente hanno un contratto in `contracts/` (JSON Schema);
- i workflow sono esportati in `n8n/workflows/` a ogni modifica;
- ogni tabella ha già `tenant_id` con RLS.

Passare al codice vorrà dire riscrivere solo l'orchestrazione, riusando schema, funzioni, prompt e contratti.

**Prossimo passo**
Scegliere dove ospitare n8n (n8n Cloud o VPS con Docker) e accenderlo.

---

## Conferma — n8n all'inizio, a costo zero (29 novembre 2026)

Valutata anche un'orchestrazione tutta in codice su piani gratuiti, Ruben ha confermato n8n per iniziare:
vuole capire come funziona e la separazione della sezione 4b lascia comunque aperto il passaggio al codice.
Per spendere zero: n8n in locale con un tunnel gratuito durante lo sviluppo, poi la prova di 14 giorni
di n8n Cloud solo quando Supabase e il numero WhatsApp di test sono pronti. La soluzione definitiva
(VPS o Cloud) si decide alla fine della prova.

---

## Decisione — file su Google Drive, prove su Telegram (29 novembre 2026)

**Cosa abbiamo deciso**
- Foto e documenti vanno su Google Drive, in un account Google dedicato al progetto (non quello personale).
  Su Supabase restano i dati strutturati e solo il riferimento al file.
- I flussi si provano prima con un bot Telegram: è gratis, immediato e non richiede la verifica di Meta.
- La prova di 14 giorni di n8n Cloud è attiva.

**Perché**
- Drive è gratis (15 GB) e papà può aprire i file anche da lì; Supabase Storage gratuito ha meno spazio.
- Telegram permette di costruire e provare i flussi mentre la parte WhatsApp richiede account e verifiche.

**Come restiamo pronti a cambiare**
- In Supabase ogni file ha `archivio` (es. `gdrive`), `file_id` e `mime`: per passare a un altro archivio si cambia solo dove si scrive e si aggiorna il riferimento.
- Ogni canale ha il suo sotto-workflow di ingresso che produce lo stesso messaggio normalizzato: aggiungere WhatsApp non tocca i flussi delle bollette.

**Attenzione**
- La cartella Drive non va mai condivisa con link pubblico: contiene bollette e documenti personali.

---

## Primo test riuscito — bollo auto da Telegram all'archivio (29 novembre 2026)

**Cosa funziona**
Su n8n Cloud: workflow "Telegram → Archivio documenti" (v0.2) e agente "Assistente documenti e bollette" (v0.1).
Percorso provato: foto del bollo auto inviata al bot Telegram → salvata su Google Drive (account dedicato) →
OCR con Google Docs → PDF → agente (Sonnet 5.5) → nuova riga nel Google Sheet "Archivio documenti" con il link al PDF.

**Scelte di prudenza già attive**
- Budget dell'agente: 15 $/mese, come previsto dal principio dei limiti imposti dal sistema.
- Ricerca web spenta: l'agente lavora solo sui documenti.
- Strumenti Sheets con filtro: l'agente legge e scrive solo il necessario.

**Problemi trovati e risolti**
- Ricerca delle cartelle Drive che si fermava se la cartella non esisteva → attivato "Always Output Data".
- Credenziale Drive bloccata → consentito HTTP verso www.googleapis.com.
- L'importo 38.06 diventava 38.06.00 → colonne del foglio impostate come testo.

**Cosa resta aperto**
- La foto originale finisce nella radice di Drive invece che nella cartella del mese.
- La didascalia "pagata" non è ancora gestita dal prompt.
- Da valutare: mandare l'immagine direttamente a Claude invece di passare dall'OCR.
- Le note vocali non sono ancora gestite (previste più avanti).

**Lezione per il metodo**
Le prime cose che si rompono non sono l'AI ma i collegamenti: permessi, cartelle mancanti, formati dei numeri.
Conviene provare subito un percorso completo, anche grezzo, prima di rifinire i singoli pezzi.

---

## Sprint 1 — Review (13 dicembre 2026)

**Cosa abbiamo consegnato**
Sei storie dell'epica "Archivio documenti di casa", tutte testate sul bot di prova: lettura della foto, conferma con i pulsanti Sì / Cambia, archiviazione con PDF su Drive, controllo dei doppioni, limite giornaliero con avvisi di errore, documenti di anni passati. Un utente può fotografare una bolletta e ritrovarla nel registro e su Drive.

**Cosa abbiamo imparato**
- L'incremento è usabile, ma il blocco vero è un altro: i documenti arrivano quasi sempre come PDF e il bot legge solo le foto. È diventata la storia #49.
- Una storia "mi sembra fatta" va controllata sui criteri di accettazione: la #40 (pagata / non pagata) risultava fatta per metà, e su un punto l'agente faceva il contrario di quanto chiesto (usava la data di oggi invece di chiederla).
- Il limite a numero di messaggi non misura il costo vero: un PDF di più pagine costa molto più di un "grazie". Diventa un limite di spesa mensile in euro (#50).
- Il budget dell'agente, se finisce, lo blocca senza avvisare nessuno: ogni blocco deve essere spiegato all'utente.

**Decisione**
Pulsanti con logica fissa, senza AI, per le decisioni frequenti a scelta chiusa; testo libero sempre accettato e mandato all'agente. L'AI resta dove serve davvero: leggere i documenti e capire le frasi libere. Si spende meno, il comportamento è prevedibile e testabile, e l'utente non resta mai bloccato in un menu.

**Prossimo passo**
Scelta delle storie dello Sprint 2.
