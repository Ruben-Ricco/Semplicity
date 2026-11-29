# n8n

- `workflows/`: export JSON dei workflow, aggiornato a ogni modifica (Workflow › Download).
- Regola: n8n orchestra soltanto. Niente regole di business nei nodi Code, niente SQL scritto nei nodi (solo RPC Supabase), niente prompt scritti nei nodi (si leggono da `prompts/`).
- Prima di esportare controlla che il JSON non contenga chiavi o dati personali: il repository è pubblico.
