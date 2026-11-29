# Organizer Papà — Contesto del progetto

> File di contesto unico: cosa stiamo costruendo, perché, con quali regole e in che ordine.
> Va messo nella radice del repository e aggiornato a ogni fine sprint.
> Ultimo aggiornamento: 29 novembre 2026.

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
3. **Una cosa alla volta**: Scrum iterativo, sprint di una settimana, ogni sprint chiude con qualcosa di provabile sul telefono di papà.
4. **Limiti imposti dal sistema**: ogni piano ha un tetto mensile e giornaliero; raggiunto il tetto l'assistente si blocca e si sblocca solo col pagamento successivo. Niente consumo a sorpresa, non ci si fida del comportamento dell'utente. Vale anche per papà.
5. **Multi-cliente da subito**: ogni dato ha un `tenant_id` con Row Level Security; un numero WhatsApp per cliente. Oggi c'è un solo cliente (papà), ma la struttura è già pronta per i colleghi.
6. **AI solo dove serve**: Haiku per messaggi semplici, Sonnet per foto e casi difficili; il riepilogo mattutino è generato da codice, senza AI.
7. **Tutto documentato**: è anche un progetto portfolio. Ogni scelta va spiegata nel diario delle fasi, per ricavarne un metodo riutilizzabile per digitalizzare altre imprese.

## 4. Architettura

```
Papà (WhatsApp: testo, vocali, foto)
        │
        ▼
WhatsApp Business Cloud API (Meta) ──► Webhook (Next.js su Vercel)
                                              │
                          ┌───────────────────┼────────────────────┐
                          ▼                   ▼                    ▼
                 Trascrizione vocali     Claude API            Controllo limiti
                                      (Haiku / Sonnet,        (tetto giornaliero
                                       strumenti, conferma)    e mensile)
                                              │
                                              ▼
                                Supabase (database + storage foto, RLS)
                                     │                     │
                                     ▼                     ▼
                       Google Calendar ──► iPhone     Web app PWA
                                                     (schede papà, gestione Ruben)
                                     │
                                     ▼
                     Job delle 7:00 ──► Riepilogo mattutino (template WhatsApp)
```

**Stack**: Next.js, Supabase (DB, storage, auth), WhatsApp Business Cloud API, Claude API,
servizio di trascrizione vocale, Google Calendar API, deploy su Vercel, GitHub per codice e backlog.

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

- **Issue** = storia utente o task. Le Issue grandi sono **Epic** con sotto-issue.
- **Milestone** = sprint di una settimana, con data di fine.
- **Board GitHub Projects**: Backlog → Da fare → In corso → In revisione → Fatto.
- **Etichette**: `epic:base`, `epic:casa`, `epic:lavoro`, `story`, `task`, `bug`.
- **Pull request** collegata alla sua Issue per ogni modifica al codice.
- **Definizione di fatto**: funziona sul telefono di papà, è testato, è scritto nel diario delle fasi.
- **Rito di fine sprint**: demo a papà, nota nel diario (cosa è andato, cosa no, cosa cambia), aggiornamento di questo file, pianificazione dello sprint successivo.

## 8. Roadmap degli sprint

| Sprint | Obiettivo | Si prova così |
|---|---|---|
| 0 | Fondamenta: repo, board, Supabase, Vercel, numero di prova | Il numero di test risponde "ricevuto" |
| 1 | Bolletta da foto | Papà fotografa una bolletta e la ritrova in archivio |
| 2 | Scadenze | Arrivano promemoria e riepilogo delle 7:00 |
| 3 | Documenti di casa | "Trovami il libretto della caldaia" restituisce il documento |
| 4 | Schede nella web app | Papà apre l'icona sulla Home e vede bollette e documenti |
| 5 | Note vocali e domande | Un vocale diventa un promemoria confermato |
| dopo | Appuntamenti e calendario, poi Epic Lavoro, poi multi-cliente e pagamenti | — |

## 9. Backlog di Sprint 0 e Sprint 1

| ID | Sprint | Storia | Fatto quando |
|---|---|---|---|
| B-01 | 0 | Come Ruben voglio un repository con README e diario delle fasi | Repo creato, README con visione e stack |
| B-02 | 0 | Come Ruben voglio una board con backlog e sprint | Board con colonne e Milestone Sprint 1 |
| B-03 | 0 | Come Ruben voglio database e storage pronti | Progetto Supabase con tabelle base e RLS |
| B-04 | 0 | Come Ruben voglio ricevere i messaggi WhatsApp di prova | Webhook su Vercel risponde "ricevuto" al numero di test |
| C-01 | 1 | Come papà voglio mandare la foto di una bolletta e sapere cosa è stato letto | Risposta con fornitore, importo, scadenza in meno di 30 secondi |
| C-02 | 1 | Come papà voglio confermare o correggere con un tocco | Pulsanti Sì / Cambia; la correzione aggiorna i dati |
| C-03 | 1 | Come papà voglio che la bolletta resti in archivio con la foto | Riga nella tabella bollette e immagine nello storage |
| C-04 | 1 | Come Ruben voglio un tetto giornaliero di messaggi elaborati | Oltre il tetto l'assistente risponde con il messaggio di blocco |
| C-05 | 1 | Come Ruben voglio testare la lettura su 10 bollette vere | Almeno 9 su 10 con importo e scadenza corretti |

## 10. Passi da seguire adesso (in ordine)

Le voci con **[Ruben]** richiedono le tue mani; le altre le fa l'assistente.

1. **[Ruben]** Creare su GitHub un repository privato vuoto (es. `organizer-papa`) e comunicarne il nome.
2. Caricare nel repo questo file, il README e il diario delle fasi (`docs/diario.md`).
3. Creare etichette, Milestone Sprint 0 e Sprint 1, le Issue B-01…C-05 e la board.
4. **[Ruben]** Creare un account Meta Business (business.facebook.com) e avviare la verifica dell'attività.
5. **[Ruben]** Procurarsi una SIM o un numero dedicato che NON sia già usato su WhatsApp (diventerà il numero dell'assistente).
6. **[Ruben]** Creare un'app su developers.facebook.com con il prodotto WhatsApp: si ottiene subito un numero di test gratuito per lo Sprint 0.
7. **[Ruben]** Creare gli account Supabase e Vercel (piani gratuiti) e la chiave API di Anthropic con un limite di spesa mensile.
8. Sprint 0: progetto Next.js, tabelle base con RLS, webhook WhatsApp, deploy su Vercel.
9. Sprint 1: flusso della bolletta da foto, conferma, archivio, tetto giornaliero, test su 10 bollette.
10. Fine Sprint 1: demo a papà e prima voce del diario.

> Le chiavi e i segreti non vanno mai in questo file né nel repository: solo nelle variabili d'ambiente di Vercel.

## 11. Decisioni prese

| Data | Decisione |
|---|---|
| 29/11/2026 | Una sola web app installabile (PWA), niente app nativa |
| 29/11/2026 | Limiti preimpostati per piano, blocco fino al pagamento successivo, più tetto giornaliero |
| 29/11/2026 | Un numero WhatsApp per cliente; multi-cliente predisposto (tenant + RLS) |
| 29/11/2026 | Haiku per messaggi semplici, Sonnet per foto; riepilogo mattutino senza AI |
| 29/11/2026 | Scrum iterativo, sprint di una settimana, backlog su GitHub |
| 29/11/2026 | Si parte da Casa (bollette e documenti), poi Lavoro (incluso archivio materiali) |

## 12. Domande aperte

- Papà usa iPhone? (da confermare) Il calendario passa da Google Calendar o iCloud?
- Partita IVA e intestazione dell'account Meta Business: di chi?
- Politica Meta sugli assistenti AI su WhatsApp (da gennaio 2026): verificare che il nostro uso rientri prima di vendere ad altri.
- Quali documenti di casa servono per primi (libretto caldaia, contratti, garanzie, auto)?

## 13. Riferimenti

- Business plan v1: https://claude.ai/artifact/MjYVpxGEMRd6PiNdGgNzyx
- Specifica MVP (documento vivo): https://claude.ai/artifact/1Ep5n7Ai9zyQaghzfoMiWu
