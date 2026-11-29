# Semplicity — Contesto del progetto

> File di contesto unico: cosa stiamo costruendo, perché, con quali regole e in che ordine.
> Va messo nella radice del repository e aggiornato alla chiusura di ogni incremento.
> Ultimo aggiornamento: 29 novembre 2026 (agente in codice nostro su piani gratuiti).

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
9. **Gratis e nostro, pronto a crescere**: l'agente è codice nostro su piani gratuiti, senza servizi a pagamento per l'orchestrazione. Per ora lo usa solo papà, nessuna commercializzazione; la struttura (sezione 4b) permette di passare a piani a pagamento e a più clienti senza rifare nulla.

## 4. Architettura

Un solo progetto **Next.js su Vercel (piano Hobby, gratuito)** contiene sia l'agente WhatsApp (route API)
sia la web app. Archivio e regole stanno in **Supabase (piano Free)**. Nessun servizio a pagamento
per l'orchestrazione: si pagano solo i consumi di Claude API e, oltre le soglie gratuite, WhatsApp.

```
Papà (WhatsApp: testo, vocali, foto)
        │
        ▼
WhatsApp Business Cloud API (Meta)
        │  webhook
        ▼
Next.js su Vercel Hobby — /api/whatsapp (orchestrazione, codice nostro)
  ├─► Trascrizione vocali
  ├─► Claude API (Haiku / Sonnet) con i prompt di prompts/
  └─► Supabase RPC (funzioni SQL): controllo limiti, salva bolletta, cerca, ...
                │
                ▼
     Supabase Free (database con tenant_id + RLS, storage foto)
        │                         │
        ▼                         ▼
Google Calendar ──► iPhone    Web app PWA (stesso progetto Next.js)

Vercel Cron 7:00 ──► /api/riepilogo ──► vista SQL "agenda di oggi" ──► template WhatsApp
```

**Stack**: Next.js (TypeScript) su Vercel Hobby, Supabase Free (DB, storage, auth, funzioni SQL),
WhatsApp Business Cloud API, Claude API, trascrizione vocale, Google Calendar API, GitHub per codice e backlog.

**Limiti dei piani gratuiti da tenere a mente** (verificare sulle pagine prezzi al momento):
- Vercel Hobby è solo per uso non commerciale: va bene finché lo usa papà; se si vende, si passa a Pro.
- Una funzione ha un tempo massimo di esecuzione: il webhook risponde subito a Meta e la lettura della foto continua in background.
- Il cron gratuito di Vercel gira al massimo una volta al giorno: basta per il riepilogo delle 7:00.
- Supabase Free mette in pausa i progetti inattivi per una settimana: con l'uso quotidiano non succede.

## 4b. Come restiamo pronti a crescere

Regola: **l'orchestrazione è sottile, le regole stanno fuori**. Il codice in `/api/whatsapp` decide solo
l'ordine dei passi; tutto ciò che conta vive in pezzi separati e versionati, riusabili da qualunque orchestratore
(il nostro codice oggi, un servizio a pagamento o n8n domani).

| Cosa | Dove vive | Perché |
|---|---|---|
| Schema dati, con `tenant_id` su ogni tabella e RLS | `supabase/migrations/` | Multi-cliente già pronto |
| Regole (limiti, salvataggio, ricerche, scadenze) | Funzioni SQL Supabase chiamate via RPC | Indipendenti da chi orchestra |
| Prompt dell'AI | `prompts/*.md` nel repo, con versione | Si cambiano senza toccare il codice |
| Strumenti dell'agente (nome, input, output) | `contracts/*.json` (JSON Schema) | Stesso contratto per qualunque orchestratore |
| Accesso ai servizi esterni (WhatsApp, Claude, trascrizione) | Un modulo per servizio in `src/lib/` | Si cambia fornitore toccando un solo file |
| Segreti | Variabili d'ambiente di Vercel e Supabase | Mai nel repo (pubblico) |

Un handler per flusso: `ingresso-whatsapp`, `bolletta-da-foto`, `conferma`, `riepilogo-mattutino`.

**n8n come esperimento**: Ruben lo prova in locale (Docker o `npx n8n`) per capire come funziona,
fuori dal percorso critico. Con le regole già in SQL e i prompt in `prompts/`, un workflow n8n può chiamare
le stesse cose: è anche la prova che la separazione funziona.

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
| 2 Canale | 3 | Progetto Next.js su Vercel, webhook WhatsApp di prova, progettazione dell'assistente bollette | Il numero di test risponde "ricevuto" |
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
| B-05 | 2 | Come Ruben voglio il progetto Next.js online su Vercel Hobby | Deploy automatico da GitHub, variabili d'ambiente impostate, pagina di stato raggiungibile in HTTPS |
| B-06 | 2 | Come Ruben voglio la struttura del repo per restare pronti al codice | Cartelle prompts/, contracts/, src/lib/ con README e regole della sezione 4b |
| B-04 | 2 | Come Ruben voglio ricevere i messaggi WhatsApp di prova | La route `/api/whatsapp` risponde "ricevuto" al numero di test |
| C-01 | 3 | Come papà voglio mandare la foto di una bolletta e sapere cosa è stato letto | Risposta con fornitore, importo, scadenza in meno di 30 secondi |
| C-02 | 3 | Come papà voglio confermare o correggere con un tocco | Pulsanti Sì / Cambia; la correzione aggiorna i dati |
| C-03 | 3 | Come papà voglio che la bolletta resti in archivio con la foto | Riga nella tabella bollette e immagine nello storage |
| C-04 | 3 | Come Ruben voglio un tetto giornaliero di messaggi elaborati | Oltre il tetto l'assistente risponde con il messaggio di blocco |
| C-05 | 3 | Come Ruben voglio testare la lettura su 10 bollette vere | Almeno 9 su 10 con importo e scadenza corretti |

Gli elementi VAL nascono dai riquadri "Applicalo al tuo progetto" dei sottocapitoli 1.1, 1.2 e 1.3 del corso.

## 10. Passi da seguire adesso (in ordine)

Le voci con **[Ruben]** richiedono le tue mani; le altre le fa l'assistente.

1. **[Ruben]** Unire la PR del contesto (B-01), poi quella del database (B-03); chiudere la issue di B-02.
2. **[Ruben]** Creare il progetto Supabase in regione EU (o autorizzare l'assistente a crearlo); applicare la migrazione e controllare gli avvisi di sicurezza. Chiude l'incremento 0.
3. Incremento 1, in parallelo allo studio dei Moduli 1–2 del corso: VAL-01 e VAL-02 (al tavolo), VAL-03 con papà (due settimane di misura).
4. **[Ruben]** Durante l'incremento 1, preparare il canale: account Meta Business e verifica dell'attività, numero dedicato non usato su WhatsApp, app su developers.facebook.com con numero di test.
5. **[Ruben]** Facoltativo: provare n8n in locale per capire come funziona (`npx n8n`, poi http://localhost:5678).
6. Incremento 2, con il Modulo 3 del corso: B-05 progetto Next.js su Vercel, B-06 struttura del repo, B-04 route `/api/whatsapp`, progettazione dell'assistente bollette.
7. Incremento 3: flusso della bolletta da foto, conferma, archivio, tetto giornaliero, test su 10 bollette.
8. Chiusura dell'incremento 3: demo a papà e voce nel diario.

> Le chiavi e i segreti non vanno mai in questo file né nel repository (pubblico): solo nelle variabili d'ambiente di Vercel e Supabase.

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
| 29/11/2026 | Agente su n8n invece che in codice (superata lo stesso giorno, riga sotto) |
| 29/11/2026 | Agente in codice nostro su piani gratuiti (Vercel Hobby + Supabase Free); n8n solo come esperimento in locale; regole in SQL, prompt e contratti nel repo |
| 29/11/2026 | Per ora uso solo familiare, nessuna commercializzazione |

## 12. Domande aperte

- Papà usa iPhone? (da confermare) Il calendario passa da Google Calendar o iCloud?
- Partita IVA e intestazione dell'account Meta Business: di chi?
- Politica Meta sugli assistenti AI su WhatsApp (da gennaio 2026): verificare che il nostro uso rientri prima di vendere ad altri.
- Quali documenti di casa servono per primi (libretto caldaia, contratti, garanzie, auto)?

## 13. Riferimenti

- Business plan v1: https://claude.ai/artifact/MjYVpxGEMRd6PiNdGgNzyx
- Specifica MVP (documento vivo): https://claude.ai/artifact/1Ep5n7Ai9zyQaghzfoMiWu
