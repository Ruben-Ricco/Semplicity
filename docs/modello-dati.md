# Modello dati

Base multi-cliente introdotta con B-03 (Sprint 0). Le tabelle di dominio (bollette, documenti, promemoria) si aggiungono con le storie che le usano, non prima.

## Tabelle

| Tabella | Cosa contiene | Chi scrive | Chi legge (client) |
| --- | --- | --- | --- |
| `tenants` | Un cliente: impresa o famiglia | Server | Membri del tenant; solo l'admin modifica il nome |
| `membri` | Chi accede alla web app di un tenant, con ruolo `admin` o `lettura` | Server | Membri dello stesso tenant |
| `numeri_whatsapp` | Il numero WhatsApp del cliente (`phone_number_id` di Meta) | Server | Solo admin |
| `contatti` | Mittenti WhatsApp autorizzati per il tenant | Server, admin | Membri |
| `messaggi` | Registro grezzo di ogni messaggio in entrata e uscita | Solo server | Membri |
| bucket `media` | Foto, vocali e PDF, in `media/<tenant_id>/...` | Solo server | Membri del tenant |

## Regole e perché

- **Ogni riga ha un `tenant_id` e la RLS è attiva su tutte le tabelle.** Oggi c'è un solo cliente, ma rifare l'isolamento dopo costerebbe molto di più (principio 5 di CONTEXT.md).
- **Il server scrive, i client leggono.** Webhook e AI usano la service role, che salta la RLS. La web app usa l'utente autenticato e vede solo i propri tenant. Così un errore nella web app non può alterare i messaggi.
- **Il tenant si riconosce dal numero.** Ogni webhook Meta contiene `phone_number_id`: `numeri_whatsapp` dice a quale cliente appartiene.
- **Solo mittenti autorizzati.** Un messaggio da un numero non presente in `contatti` si registra ma non si elabora: nessun costo AI per estranei.
- **Idempotenza.** `wa_message_id` è unico: se Meta ripete lo stesso webhook, il messaggio non si duplica.
- **Coerenza tra tenant imposta dal database.** Un messaggio non può puntare al contatto di un altro tenant (chiave esterna composta) né salvare file nella cartella di un altro tenant (vincolo sul percorso).
- **Funzioni di appartenenza in uno schema `privato`**, non esposto dalle API: `is_membro`, `is_admin`, `is_membro_cartella`.

## Verifica

`supabase/tests/verifica-rls.mjs` applica le migrazioni su un Postgres locale (PGlite), simula le parti di Supabase usate e controlla 15 casi: isolamento in lettura, scritture consentite e negate, accesso anonimo, integrità dei dati.

```bash
cd supabase/tests && npm install && npm test
```

## Applicare al progetto Supabase

1. Creare il progetto Supabase in regione EU (es. `eu-central-1`).
2. Applicare la migrazione: `supabase link --project-ref <ref>` e `supabase db push`, oppure incollarla nell'editor SQL.
3. Controllare gli avvisi di sicurezza del progetto (Advisors) dopo l'applicazione.
