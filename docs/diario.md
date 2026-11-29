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

## Decisione — codice nostro su piani gratuiti, n8n solo per imparare (29 novembre 2026)

**Cosa abbiamo deciso**
Poche ore dopo aver scelto n8n, Ruben ha preferito un'alternativa gratuita costruita da noi.
L'agente diventa una route di un progetto Next.js su Vercel Hobby, con Supabase Free come archivio.
n8n resta un esperimento in locale per capire come funziona, fuori dal percorso critico.

**Perché**
- Costo zero per l'orchestrazione: n8n ospitato costerebbe da circa 5 a 25 € al mese.
- Un solo progetto per agente e web app: meno pezzi da tenere in piedi.
- Il lavoro fatto per n8n non va perso: regole in SQL, prompt in `prompts/` e contratti in `contracts/` servono identici al codice.

**Cosa abbiamo imparato (per il metodo)**
Separare le regole dall'orchestratore ha reso il cambio quasi gratuito: sono cambiati solo lo schema
dell'architettura e due voci del backlog. È la stessa separazione che ci permetterà di passare
a piani a pagamento o a più clienti.

**Limiti da tenere d'occhio**
Vercel Hobby è solo per uso non commerciale: se il prodotto si vende, si passa a Vercel Pro.

---

## Conferma — n8n all'inizio, a costo zero (29 novembre 2026)

Valutata anche un'orchestrazione tutta in codice su piani gratuiti, Ruben ha confermato n8n per iniziare:
vuole capire come funziona e la separazione della sezione 4b lascia comunque aperto il passaggio al codice.
Per spendere zero: n8n in locale con un tunnel gratuito durante lo sviluppo, poi la prova di 14 giorni
di n8n Cloud solo quando Supabase e il numero WhatsApp di test sono pronti. La soluzione definitiva
(VPS o Cloud) si decide alla fine della prova.
