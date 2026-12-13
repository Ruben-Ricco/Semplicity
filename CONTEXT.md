# Semplicity — Contesto del progetto

> File di contesto unico: cosa stiamo costruendo, perché, con quali regole e in che ordine.
> Va messo nella radice del repository e aggiornato alla chiusura di ogni incremento.
> Ultimo aggiornamento: 13 dicembre 2026 (sprint review dello Sprint 1).

---

## 1. Il problema

Il padre di Ruben ha una piccola impresa edile e gestisce tutto da solo e su carta:
bollette di casa, documenti, ordini di lavoro, archivi, appuntamenti su fogli sparsi.
Non è pratico con la tecnologia. Il rischio concreto: scadenze perse e documenti introvabili.

## 2. La soluzione in una frase

Un assistente su WhatsApp a cui papà manda foto, vocali e messaggi; l'assistente capisce,
chiede conferma, archivia, mette le date nel calendario dell'iPhone e ogni mattina manda un riepilogo.
Una web app installata sulla Home (PWA) mostra l'archivio in schede grandi.

## 3. Principi (non si negoziano)

1. **Semplicità per papà**: lui usa solo WhatsApp e, se vuole, le schede in sola lettura. Niente da imparare.
2. **Mai salvare in silenzio**: ogni dato letto dall'AI viene confermato da papà con un tocco (Sì / Cambia).
3. **Una cosa alla volta**: lavoro in sprint Scrum (backlog, priorità, refinement, review, retrospettiva). Ogni sprint si chiude quando c'è qualcosa di provabile sul bot.
4. **Limiti imposti dal sistema**: ogni piano ha un tetto di **spesa mensile in euro**; all'80% l'assistente avvisa utente e amministratore, raggiunto il tetto smette di usare l'AI e lo dice con parole semplici (mai bloccarsi in silenzio). Niente consumo a sorpresa, non ci si fida del comportamento dell'utente. Vale anche per papà.
5. **Multi-cliente da subito**: ogni dato ha un `tenant_id` con Row Level Security; un numero WhatsApp per cliente. Oggi c'è un solo cliente (papà), ma la struttura è già pronta per i colleghi.
6. **AI solo dove serve**: l'AI legge i documenti e capisce le frasi libere; tutto il resto è logica fissa. Le decisioni frequenti e a scelta chiusa (conferma, pagata sì/no, annulla) si fanno con **pulsanti gestiti senza AI**, ma il testo libero resta sempre accettato come alternativa e va all'agente. Il riepilogo mattutino è generato da codice, senza AI.
7. **Tutto documentato**: è anche un progetto portfolio. Ogni scelta va spiegata nel diario delle fasi, per ricavarne un metodo riutilizzabile per digitalizzare altre imprese.
8. **Studio e pratica insieme**: il progetto applica il corso Full Stack AI Business Transformation Specialist e il metodo Product Owner. Avanza al passo del corso: strategia e analisi durante i Moduli 1–2, costruzione dal Modulo 3. Sicurezza, limiti di costo e registri minimi si costruiscono subito e si rafforzano più avanti.
9. **n8n oggi, codice domani**: l'agente gira su n8n per arrivare prima a qualcosa di provabile, ma è costruito per passare a codice senza rifare nulla (sezione 4b). Per ora lo usa solo papà, nessuna commercializzazione.

## 4. Architettura

L'agente WhatsApp gira su **n8n** (automazioni visuali); archivio e regole stanno in **Supabase**;
codice solo dove serve (web app).

```
Papà (WhatsApp: testo, vocali, foto)      [in prova: bot Telegram]
        │
        ▼
WhatsApp Business Cloud API (Meta)  /  Telegram Bot API (solo prove)
        │  webhook
        ▼
n8n  — solo orchestrazione: riceve, smista, chiama, risponde
  ├─► Trascrizione vocali
  ├─► Claude API (Haiku / Sonnet) con i prompt presi da prompts/ nel repo
  └─► Supabase RPC (funzioni SQL): controllo limiti, salva bolletta, cerca, ...
                │
                ▼
     Supabase (dati strutturati, tenant_id + RLS)   Google Drive (file: foto e PDF)
        │                         │
        ▼                         ▼
Google Calendar ──► iPhone    Web app PWA su Vercel (Next.js)

n8n Schedule 7:00 ──► vista SQL "agenda di oggi" ──► template WhatsApp
```

**Stack**: n8n, Supabase (DB, storage, auth, funzioni SQL), WhatsApp Business Cloud API, Claude API,
trascrizione vocale, Google Calendar API, Next.js su Vercel per la web app, GitHub per codice, workflow e backlog.

## 4b. Come restiamo pronti a passare al codice

Regola: **n8n decide solo l'ordine dei passi, non contiene regole di business**. Tutto ciò che conta vive
fuori da n8n, versionato nel repo, così un domani si sostituisce n8n con codice che chiama le stesse cose.

| Cosa | Dove vive | Perché |
|---|---|---|
| Schema dati, con `tenant_id` su ogni tabella e RLS | `supabase/migrations/` | Multi-cliente già pronto |
| Regole (limiti, salvataggio, ricerche, scadenze) | Funzioni SQL Supabase chiamate via RPC | Le chiama n8n oggi, il codice domani |
| Prompt dell'AI | `prompts/*.md` nel repo, con versione | Si cambiano senza toccare i workflow |
| Strumenti dell'agente (nome, input, output) | `contracts/*.json` (JSON Schema) | Stesso contratto per n8n e per il codice |
| Workflow n8n | `n8n/workflows/*.json` esportati a ogni modifica | Storia delle versioni e ripristino |
| Dati dei documenti (fase di prova) | Google Sheet "Archivio documenti", tab `Documenti`, colonne ID, DataCaricamento, Tipo, Fornitore, NumeroDocumento, DataEmissione, Scadenza, Importo, Stato, DataPagamento, Note, RiferimentoFile, Riassunto, Confermato | Gratis e leggibile da papà; le stesse colonne diventeranno la tabella `documenti` su Supabase. Regole: ID univoco, date AAAA-MM-GG, importo solo numero, Stato solo Da pagare / Pagato / Informativo, Confermato solo No / Sì |
| File (foto, PDF) | Google Drive di un account Google dedicato al progetto; in Supabase solo il riferimento (`archivio`, `file_id`, `mime`) | Gratis oggi; cambiando archivio si aggiorna solo il riferimento |
| Canale di messaggistica | Un sotto-workflow "ingresso" per canale (Telegram per le prove, WhatsApp per papà) che produce lo stesso messaggio normalizzato | Il resto dei flussi non sa da quale canale arriva il messaggio |
| Segreti | Credenziali n8n e variabili Vercel/Supabase | Mai nel repo (pubblico) |

Divieti nei workflow: niente nodi "Code" con logica di business (solo piccole trasformazioni di formato),
niente query SQL scritte dentro n8n (solo chiamate RPC), niente prompt scritti dentro i nodi.
Un workflow per flusso: `ingresso-telegram` (prove), `ingresso-whatsapp`, `bolletta-da-foto`, `conferma`, `riepilogo-mattutino`.

## 5. Sezioni del prodotto (scaletta completa)

1. Visione e utenti
2. Canale WhatsApp (numero, verifica Meta, template, finestra 24 ore, pulsanti)
3. Ingresso messaggi (testo, vocali, foto, raggruppamento dei messaggi consecutivi)
4. Cervello AI (smistamento Haiku/Sonnet, strumenti, prompt caching, conferme)
5. Archivio
   - **Casa**: bollette, documenti personali e della casa ← si parte da qui
   - **Lavoro**: ordini, cantieri, clienti, fornitori, archivio materiali ← dopo
   - Note e promemoria
6. Calendario dell'iPhone
7. Riepilogo mattutino e promemoria
8. Web app PWA (vista papà, vista Ruben)
9. Multi-cliente e modello dati
10. Piani, limiti e blocco
11. Sicurezza e privacy (GDPR, backup, accessi)
12. Costi e monitoraggio
13. Infrastruttura e strumenti
14. Prova con papà
15. Metodo e portfolio
16. Rischi e domande aperte

## 6. I flussi principali

**Foto di bolletta**: foto → storage → Sonnet legge tipo, fornitore, importo, scadenza, periodo →
"Enel luce, 84,20 €, scade il 15 dicembre. La segno?" → Sì → archivio + promemoria 3 giorni prima e il giorno stesso.
Foto illeggibile → chiede di rifarla; al massimo 2 tentativi.

**Vocale o testo**: trascrizione → attesa di 20 secondi per raggruppare → Haiku capisce l'intenzione
(appuntamento, promemoria, nota, domanda) → conferma → calendario e archivio.

**Domanda** ("quanto ho pagato di gas quest'anno?"): Haiku usa strumenti di ricerca predefiniti, mai SQL libero → risposta in una riga.

**Riepilogo mattutino**: job alle 7:00 → legge appuntamenti e scadenze del giorno → messaggio da modello fisso, senza AI → inviato come template approvato da Meta.

**Limite raggiunto**: il messaggio viene salvato ma non elaborato → risposta unica di blocco → avviso a Ruben.

## 7. Come lavoriamo (Scrum su GitHub)

- **Sprint** con un obiettivo provabile, scelti da Ruben (product owner); una cosa alla volta.
- **Issue** = storia utente, scritta in italiano: "Come [ruolo] / Voglio / Così che", "Dettagli e ipotesi", "Criteri di accettazione" in forma Dato / Quando / Allora. Il ruolo è chi usa davvero la funzione (utente, amministratore…), mai il nome di una persona.
- **Epica** = issue madre con label `epic` e storie collegate come sub-issue. Si dettagliano solo le storie vicine: prima si chiude un'epica, poi si scrive la prossima.
- **Board GitHub Projects**: New issues → Icebox → Backlog → Sprint Backlog → In progress → Review/QA → Done.
- **Definizione di fatto (storia)**: tutti i criteri di accettazione verificati con un test reale sul bot; workflow e agente pubblicati.
- **Chiusura dello sprint**: sprint review (si guarda l'incremento e si aggiorna il backlog), voce nel diario, aggiornamento di questo file, scelta dello sprint successivo.
- I passi in n8n li fa Ruben per imparare; quando si va troppo lenti decide lui, caso per caso, se farli fare all'assistente.

## 8. Stato attuale (13 dicembre 2026)

**In funzione** (bot Telegram di prova, n8n Cloud):
- Workflow **"Telegram → Archivio documenti"** v0.7.4: riceve la foto, la legge (OCR), passa il testo all'agente, mostra i pulsanti Sì / Cambia; il Sì è gestito senza AI (segna Confermato, crea il PDF nella cartella del mese su Drive, aggiorna il registro). Controlla mittenti autorizzati, limite d'uso giornaliero, errori dell'agente (messaggio semplice all'utente, avviso all'amministratore).
- Agente **"Assistente documenti e bollette"** (n8n Agent, Claude Sonnet): estrae i dati, scrive nel foglio, controlla i doppioni, gestisce documenti di anni passati e addebiti automatici, risponde a domande sull'archivio. Budget dell'agente impostato come rete di sicurezza.
- Impostazioni in data table n8n ("Impostazioni assistente", "Utilizzo AI giornaliero").

**Sprint 1 — completato** (epica #34 Archivio documenti di casa):

| Storia | Risultato |
|---|---|
| #35 Leggere i dati da una foto di bolletta | Fatta |
| #36 Confermare o correggere i dati letti | Fatta (pulsanti Sì / Cambia) |
| #37 Archiviare la bolletta confermata: dati e PDF | Fatta |
| #41 Evitare doppioni | Fatta |
| #43 Limite giornaliero di messaggi elaborati | Fatta (ramo errori testato il 13/12) |
| #47 Gestire documenti di anni passati | Fatta (entrata a sprint in corso) |

**Cosa abbiamo imparato nella review**: l'incremento è usabile per le bollette fotografate, ma il vero blocco per l'uso quotidiano è che i documenti arrivano quasi sempre come PDF, e oggi il bot legge solo le foto. La #40 (pagata / non pagata) è fatta solo in parte: il criterio con la didascalia funziona, mancano la domanda sulla data e i pulsanti Sì / No.

## 9. Backlog dell'epica #34 (dopo la review)

| Issue | Storia | Note |
|---|---|---|
| #49 | Mandare un documento come file PDF o immagine | Nuova; blocco principale per l'uso reale |
| #50 | Limite di spesa in euro per l'uso dell'assistente | Nuova; sostituisce il limite a messaggi della #43 |
| #51 | Pulsanti dei messaggi vecchi senza effetti indesiderati | Nuova; logica fissa senza AI |
| #40 | Segnare una bolletta come pagata | Fatta in parte; da completare con pulsanti senza AI |
| #46 | Archiviare il documento nel mese a cui si riferisce | |
| #38 | Dare al PDF un nome leggibile | |
| #39 | Ritrovare un documento chiedendolo | |
| #42 | Collegare la ricevuta di pagamento alla bolletta | |
| #44 | Chiedere i dati mancanti prima di salvare | |
| #45 | Avviso immediato mentre il bot lavora | Non prioritaria |
| #48 | Ricordare i documenti non confermati | |

Prossime epiche candidate, da scrivere quando si chiude la #34: Agenda e promemoria, Canale WhatsApp, Base tecnica, Sezione lavoro.

## 10. Passi da seguire adesso (in ordine)

1. **[Ruben]** Scegliere le storie dello Sprint 2 e spostarle in Sprint Backlog.
2. Refinement delle storie scelte (criteri chiari, dipendenze, prove da fare).
3. Sviluppo e test sul bot, una storia alla volta.

**Dove gira n8n**

| Fase | Dove | Costo |
|---|---|---|
| Oggi | n8n Cloud, piano Starter, con crediti AI ricaricati sul gateway di n8n | abbonamento mensile + consumo AI |
| Prossimo passo deciso | Chiave API Anthropic propria sull'agente, al posto dei crediti del gateway | solo consumo AI |

I workflow si esportano in `n8n/workflows/`, così si spostano tra ambienti senza rifarli.

> Le chiavi e i segreti non vanno mai in questo file né nel repository (pubblico): solo nelle credenziali di n8n e nelle variabili d'ambiente di Vercel e Supabase.

## 11. Decisioni prese

| Data | Decisione |
|---|---|
| 29/11/2026 | Una sola web app installabile (PWA), niente app nativa |
| 29/11/2026 | Un numero WhatsApp per cliente; multi-cliente predisposto (tenant + RLS) |
| 29/11/2026 | Si parte da Casa (bollette e documenti), poi Lavoro (incluso archivio materiali) |
| 29/11/2026 | Repository pubblico: nessun dato reale o segreto nel repo |
| 29/11/2026 | Agente su n8n invece che in codice; regole, prompt e contratti pensati per passare al codice senza rifare |
| 29/11/2026 | Per ora uso solo familiare, nessuna commercializzazione |
| 29/11/2026 | File (PDF) su Google Drive di un account Google dedicato; dati in un Google Sheet in fase di prova, poi Supabase |
| 29/11/2026 | Bot Telegram come canale di prova prima di WhatsApp |
| 30/11/2026 | In archivio si salva solo il PDF del documento, non la foto originale |
| 30/11/2026 | Backlog riscritto da zero in italiano, una storia alla volta; Scrum con sprint scelti dal product owner |
| 08/12/2026 | Si dettagliano solo le storie vicine; prima si chiude un'epica, poi si scrive la prossima |
| 08/12/2026 | Niente elenco di case preimpostato: ogni documento registra indirizzo di fornitura, POD/PDR e intestatario; se mancano dati obbligatori l'assistente non salva e chiede |
| 08/12/2026 | Addebito automatico (RID/SDD): stato Pagato, data = scadenza, nota "addebito automatico" |
| 11/12/2026 | Si resta su n8n Cloud a pagamento; chiave API Anthropic propria per l'agente |
| 11/12/2026 | Cartella del PDF = mese della data di emissione; se manca, fine del periodo di consumo; se manca anche quello, mese di caricamento con avviso (#46) |
| 13/12/2026 | Limite d'uso sulla spesa in euro, solo mensile, con avviso all'80% a utente e amministratore (#50) |
| 13/12/2026 | Pulsanti con logica fissa senza AI per le decisioni frequenti e chiuse; testo libero sempre accettato e mandato all'agente |

## 12. Domande aperte

- Papà usa iPhone? (da confermare) Il calendario passa da Google Calendar o iCloud?
- Partita IVA e intestazione dell'account Meta Business: di chi?
- Politica Meta sugli assistenti AI su WhatsApp (da gennaio 2026): verificare che il nostro uso rientri prima di vendere ad altri.
- Quali documenti di casa servono per primi (libretto caldaia, contratti, garanzie, auto)?
- Valore iniziale del limite di spesa mensile (#50).

## 13. Riferimenti

- Business plan v1: https://claude.ai/artifact/MjYVpxGEMRd6PiNdGgNzyx
- Specifica MVP (documento vivo): https://claude.ai/artifact/1Ep5n7Ai9zyQaghzfoMiWu
