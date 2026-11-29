# Semplicity — Contesto del progetto

> File di contesto unico: cosa stiamo costruendo, perché, con quali regole e in che ordine.
> Va messo nella radice del repository e aggiornato alla chiusura di ogni incremento.
> Ultimo aggiornamento: 29 novembre 2026 (agente su n8n).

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
3. **Una cosa alla volta**: lavoro a incrementi a obiettivo (backlog, priorità, refinement, revisione, retrospettiva), senza scadenze settimanali. Ogni incremento si chiude quando c'è qualcosa di provabile; al massimo 2 issue in corso insieme.
4. **Limiti imposti dal sistema**: ogni piano ha un tetto mensile e giornaliero; raggiunto il tetto l'assistente si blocca e si sblocca solo col pagamento successivo. Niente consumo a sorpresa, non ci si fida del comportamento dell'utente. Vale anche per papà.
5. **Multi-cliente da subito**: ogni dato ha un `tenant_id` con Row Level Security; un numero WhatsApp per cliente. Oggi c'è un solo cliente (papà), ma la struttura è già pronta per i colleghi.
6. **AI solo dove serve**: Haiku per messaggi semplici, Sonnet per foto e casi difficili; il riepilogo mattutino è generato da codice, senza AI.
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
| Dati dei documenti (fase di prova) | Google Sheet "Archivio documenti", tab `Documenti`, colonne ID, DataCaricamento, Tipo, Fornitore, NumeroDocumento, DataEmissione, Scadenza, Importo, Stato, DataPagamento, Note, RiferimentoFile, Riassunto | Gratis e leggibile da papà; le stesse colonne diventeranno la tabella `documenti` su Supabase. Regole: ID univoco, date AAAA-MM-GG, importo solo numero, Stato solo Da pagare / Pagato / Informativo |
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

## 7. Come lavoriamo (incrementi su GitHub)

- **Issue** = storia utente o task. Le Issue grandi sono **Epic** con sotto-issue.
- **Milestone** = incremento con un obiettivo provabile; la data è indicativa, non vincolante.
- **Board GitHub Projects**: Backlog → Da fare → In corso → In revisione → Fatto. Limite: al massimo 2 issue In corso.
- **Etichette**: `epic:base`, `epic:valore`, `epic:casa`, `epic:lavoro`, `story`, `task`, `spike`, `bug`.
- **Pull request** collegata alla sua Issue per ogni modifica al codice.
- **Refinement** prima di iniziare ogni incremento: criteri di accettazione chiari, duplicati eliminati, storie troppo grandi divise.
- **Definizione di fatto**
  - Storia utente: funziona sul telefono di papà, è testata, è scritta nel diario delle fasi.
  - Task abilitante: test automatici superati e documentazione aggiornata.
  - Spike: confronto scritto nel diario con la decisione e il motivo.
- **Rito di chiusura dell'incremento**: demo a papà (o revisione, se tecnico), nota nel diario (cosa è andato, cosa no, cosa cambia), aggiornamento di questo file, refinement del prossimo incremento.

## 8. Roadmap degli incrementi (allineata al corso)

| Incremento | Moduli del corso | Obiettivo | Si prova così |
|---|---|---|---|
| 0 Fondamenta | — | Repo, board, database con isolamento tra clienti | Test di isolamento superati, migrazione applicata su Supabase EU |
| 1 Valore e analisi | 1–2 | Perché e come: tecnologie per flusso, metriche di guardia, baseline e KPI, AS-IS e TO-BE con papà | Baseline misurata e KPI concordati con papà |
| 2 Canale | 3 | n8n acceso, webhook WhatsApp di prova, progettazione dell'assistente bollette | Il numero di test risponde "ricevuto" tramite n8n |
| 3 Bolletta da foto | 4–7 | Lettura, conferma, archivio, tetto giornaliero | Papà fotografa una bolletta e la ritrova in archivio |
| 4 Scadenze | 4–7 | Promemoria e riepilogo delle 7:00 | Arrivano promemoria e riepilogo |
| 5 Documenti di casa | 6–7 | Archivio e ricerca dei documenti | "Trovami il libretto della caldaia" restituisce il documento |
| 6 Schede nella web app | 7 | PWA in sola lettura | Papà apre l'icona sulla Home e vede bollette e documenti |
| 7 Vocali e domande | 6–7 | Vocali e domande sull'archivio | Un vocale diventa un promemoria confermato |
| poi | 8–10 | Misura dei costi e dell'accuratezza, sicurezza, prova estesa, Epic Lavoro, multi-cliente e pagamenti | — |

## 9. Backlog degli incrementi 0–3

| ID | Incremento | Storia | Fatto quando |
|---|---|---|---|
| B-01 | 0 | Come Ruben voglio un repository con README e diario delle fasi | Repo creato, README con visione e stack |
| B-02 | 0 | Come Ruben voglio una board con backlog e incrementi | Board con colonne e Milestone |
| B-03 | 0 | Come Ruben voglio database e storage pronti | Migrazione con tenant e RLS applicata su Supabase EU; test di isolamento superati |
| VAL-01 | 1 | Come Ruben voglio sapere quale tecnologia usa ogni flusso | Ogni flusso della sezione 6 ha tecnologia (codice, Haiku, Sonnet, agente) e motivo; flussi senza AI dichiarati |
| VAL-02 | 1 | Come Ruben voglio una metrica di guardia per ogni funzione AI | Ogni funzione ha schema, automazione o affiancamento, metrica di guardia |
| VAL-03 | 1 | Come Ruben voglio misurare la situazione di partenza di papà | Baseline misurata (scadenze perse in 12 mesi, minuti per ritrovare 5 documenti, ore settimanali sulle carte) e 3–5 KPI con partenza, obiettivo, fonte, frequenza |
| B-05 | 2 | Come Ruben voglio n8n acceso e raggiungibile in HTTPS a costo zero | n8n in locale con tunnel (o prova Cloud), credenziali impostate, export dei workflow nel repo |
| B-07 | 2 | Come Ruben voglio provare i flussi con un bot Telegram prima di WhatsApp | Il bot di prova riceve una foto, la salva su Drive e risponde con il riferimento salvato in Supabase |
| B-06 | 2 | Come Ruben voglio la struttura del repo per restare pronti al codice | Cartelle prompts/, contracts/, n8n/ con README e regole della sezione 4b |
| B-04 | 2 | Come Ruben voglio ricevere i messaggi WhatsApp di prova | Workflow n8n `ingresso-whatsapp` risponde "ricevuto" al numero di test |
| C-01 | 3 | Come papà voglio mandare la foto di una bolletta e sapere cosa è stato letto | Risposta con fornitore, importo, scadenza in meno di 30 secondi |
| C-02 | 3 | Come papà voglio confermare o correggere con un tocco | Pulsanti Sì / Cambia; la correzione aggiorna i dati |
| C-03 | 3 | Come papà voglio che la bolletta resti in archivio con la foto | Riga nella tabella bollette e foto su Google Drive, collegate dal riferimento |
| C-04 | 3 | Come Ruben voglio un tetto giornaliero di messaggi elaborati | Oltre il tetto l'assistente risponde con il messaggio di blocco |
| C-05 | 3 | Come Ruben voglio testare la lettura su 10 bollette vere | Almeno 9 su 10 con importo e scadenza corretti |

Gli elementi VAL nascono dai riquadri "Applicalo al tuo progetto" dei sottocapitoli 1.1, 1.2 e 1.3 del corso.

## 10. Passi da seguire adesso (in ordine)

Le voci con **[Ruben]** richiedono le tue mani; le altre le fa l'assistente.

1. **[Ruben]** Unire la PR del contesto (B-01), poi quella del database (B-03); chiudere la issue di B-02.
2. **[Ruben]** Creare il progetto Supabase in regione EU (o autorizzare l'assistente a crearlo); applicare la migrazione e controllare gli avvisi di sicurezza. Chiude l'incremento 0.
3. Incremento 1, in parallelo allo studio dei Moduli 1–2 del corso: VAL-01 e VAL-02 (al tavolo), VAL-03 con papà (due settimane di misura).
4. **[Ruben]** Durante l'incremento 1, preparare il canale: account Meta Business e verifica dell'attività, numero dedicato non usato su WhatsApp, app su developers.facebook.com con numero di test.
5. **[Ruben]** Installare n8n in locale (`npx n8n`, poi http://localhost:5678) per imparare; la prova Cloud si attiva solo quando Supabase e WhatsApp di test sono pronti.
6. Incremento 2, con il Modulo 3 del corso: B-05 n8n, B-06 struttura del repo, B-04 workflow `ingresso-whatsapp`, progettazione dell'assistente bollette.
7. Incremento 3: flusso della bolletta da foto, conferma, archivio, tetto giornaliero, test su 10 bollette.
8. Chiusura dell'incremento 3: demo a papà e voce nel diario.

**Dove far girare n8n: costo zero all'inizio**

| Fase | Dove | Costo | Note |
|---|---|---|---|
| Ora: imparare e sviluppare | n8n in locale (`npx n8n` o Docker) + tunnel gratuito (es. Cloudflare Tunnel) per ricevere il webhook di Meta | 0 € | Funziona solo col computer acceso: va bene per sviluppo e prove |
| Prove | Prova gratuita di n8n Cloud (14 giorni), attivata il 29/11 | 0 € | Scade a metà dicembre: entro allora va scelta la soluzione definitiva |
| Uso quotidiano | Da decidere alla fine della prova: VPS con Docker (circa 5 €/mese) o n8n Cloud (circa 20-25 €/mese) | da valutare | Prezzi indicativi, da verificare |

I workflow si esportano sempre in `n8n/workflows/`, così si spostano da locale a Cloud o VPS senza rifarli.

> Le chiavi e i segreti non vanno mai in questo file né nel repository (pubblico): solo nelle credenziali di n8n e nelle variabili d'ambiente di Vercel e Supabase.

## 11. Decisioni prese

| Data | Decisione |
|---|---|
| 29/11/2026 | Una sola web app installabile (PWA), niente app nativa |
| 29/11/2026 | Limiti preimpostati per piano, blocco fino al pagamento successivo, più tetto giornaliero |
| 29/11/2026 | Un numero WhatsApp per cliente; multi-cliente predisposto (tenant + RLS) |
| 29/11/2026 | Haiku per messaggi semplici, Sonnet per foto; riepilogo mattutino senza AI |
| 29/11/2026 | Scrum iterativo, sprint di una settimana, backlog su GitHub (superata, vedi sotto) |
| 29/11/2026 | Si parte da Casa (bollette e documenti), poi Lavoro (incluso archivio materiali) |
| 29/11/2026 | Incrementi a obiettivo invece di sprint settimanali; limite di 2 issue in corso |
| 29/11/2026 | Il progetto avanza al passo del corso: analisi prima del codice (incremento 1 Valore e analisi prima del canale WhatsApp) |
| 29/11/2026 | n8n e Make valutati come alternative all'orchestrazione in codice con uno spike; web app e Supabase restano (superata il 29/11: scelto n8n, riga sotto) |
| 29/11/2026 | Due definizioni di fatto: storie utente e task abilitanti |
| 29/11/2026 | Repository pubblico: nessun dato reale o segreto nel repo |
| 29/11/2026 | Agente su n8n invece che in codice; regole in Supabase, prompt e contratti nel repo, per passare al codice senza rifare |
| 29/11/2026 | Per ora uso solo familiare, nessuna commercializzazione |
| 29/11/2026 | File (foto, PDF) su Google Drive di un account Google dedicato, perché gratis; dati strutturati su Supabase |
| 29/11/2026 | Bot Telegram come canale di prova prima di WhatsApp |
| 29/11/2026 | In fase di prova i dati dei documenti stanno in un Google Sheet; si passa a Supabase quando servono limiti, più utenti o la web app |
| 29/11/2026 | n8n confermato (valutata e scartata un'orchestrazione tutta in codice); costo zero: locale con tunnel, poi prova Cloud di 14 giorni |

## 12. Domande aperte

- Papà usa iPhone? (da confermare) Il calendario passa da Google Calendar o iCloud?
- Partita IVA e intestazione dell'account Meta Business: di chi?
- Politica Meta sugli assistenti AI su WhatsApp (da gennaio 2026): verificare che il nostro uso rientri prima di vendere ad altri.
- Quali documenti di casa servono per primi (libretto caldaia, contratti, garanzie, auto)?

## 13. Riferimenti

- Business plan v1: https://claude.ai/artifact/MjYVpxGEMRd6PiNdGgNzyx
- Specifica MVP (documento vivo): https://claude.ai/artifact/1Ep5n7Ai9zyQaghzfoMiWu
