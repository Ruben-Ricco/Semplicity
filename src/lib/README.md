# src/lib

Un modulo per ogni servizio esterno (es. `whatsapp.ts`, `claude.ts`, `trascrizione.ts`, `supabase.ts`).
Il resto del codice usa solo questi moduli: per cambiare fornitore si tocca un file solo.
Le regole di business non stanno qui ma nelle funzioni SQL di Supabase.
