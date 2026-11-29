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

## Sprint 0 — B-03 Database e storage (29 novembre 2026)

**Refinement della storia**
- B-03 è un task abilitante, non una storia utente: il "voglio database e storage pronti" descrive un'implementazione, non un bisogno di papà. Per questo resta etichettato `task`.
- "Tabelle base" era ambiguo. Criteri di accettazione precisati: solo tenant, membri, numeri WhatsApp, contatti autorizzati, registro messaggi e bucket media; tutte con `tenant_id` e RLS. Le tabelle di dominio (bollette) restano a C-03, per non anticipare lavoro dello Sprint 1.
- La definizione di fatto ("funziona sul telefono di papà") non si applica ai task abilitanti. Per questi vale: verificato con test automatici e documentato.

**Cosa abbiamo fatto**
- Migrazione `supabase/migrations/20261129120000_base_multicliente.sql`.
- Test di isolamento tra tenant su Postgres locale: 15 verifiche superate; controllato anche che il test fallisca se manca la RLS.
- Documentato il modello in `docs/modello-dati.md`.

**Decisioni e perché**
- Il server scrive, i client leggono: un errore nella web app non può alterare i messaggi.
- Mittenti non autorizzati registrati ma non elaborati: nessun costo AI per estranei.
- `wa_message_id` unico: il webhook regge le ripetizioni di Meta.

**Prossimo passo**
- Creare il progetto Supabase in regione EU e applicare la migrazione; poi B-04 (webhook WhatsApp di prova).

---

## Metodo — Incrementi a obiettivo e progetto al passo del corso (29 novembre 2026)

**Cosa abbiamo deciso**
- Niente sprint settimanali: incrementi che si chiudono quando l'obiettivo è provabile, con al massimo 2 issue in corso. Restano backlog, priorità, refinement, revisione e retrospettiva.
- Il progetto avanza al passo del corso Full Stack AI Business Transformation Specialist: prima strategia e analisi (incremento 1, Moduli 1–2), poi il canale WhatsApp (incremento 2, Modulo 3).
- Ogni sottocapitolo del corso chiude con un riquadro "Applicalo al tuo progetto" che diventa una o più issue qui. Le prime: VAL-01, VAL-02, VAL-03.
- n8n e Make saranno provati con uno spike come alternative all'orchestrazione in codice.

**Perché**
- Il contesto aveva il TO-BE ma non un AS-IS misurato: si era partiti dalla soluzione. Senza baseline non potremo dimostrare che Semplicity serve.
- Le settimane non sono l'unità giusta per un progetto portato avanti insieme allo studio: conta chiudere obiettivi provabili.
