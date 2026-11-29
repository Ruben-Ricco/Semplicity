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
