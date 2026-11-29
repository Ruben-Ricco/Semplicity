// Verifica locale della migrazione B-03 senza Docker né progetto Supabase.
// Usa PGlite (Postgres in WebAssembly), simula le parti di Supabase che la migrazione usa
// (schema auth, ruoli, schema storage) e controlla l'isolamento tra tenant.
// Uso: cd supabase/tests && npm install && npm test

import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const qui = dirname(fileURLToPath(import.meta.url));
const cartellaMigrazioni = join(qui, '..', 'migrations');

const STUB_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id), name text, owner uuid);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema storage to anon, authenticated, service_role;
  grant execute on function storage.foldername(text) to anon, authenticated, service_role;
`;

// privilegi predefiniti come su Supabase: le API vedono le tabelle, la RLS decide le righe
const GRANT_COME_SUPABASE = `
  grant usage on schema public to anon, authenticated, service_role;
  grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
  grant select, insert, update, delete on storage.objects to authenticated, service_role;
`;

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const UA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'; // admin del tenant A
const UB = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'; // sola lettura del tenant B

let falliti = 0;
function verifica(nome, condizione, dettaglio = '') {
  console.log(`${condizione ? 'OK  ' : 'FAIL'} ${nome}${dettaglio ? ' — ' + dettaglio : ''}`);
  if (!condizione) falliti++;
}

async function comeUtente(db, utente, sql) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${utente}', false);`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

async function errore(fn) {
  try { await fn(); return null; } catch (e) { return e.message; }
}

const db = new PGlite();
await db.exec(STUB_SUPABASE);
for (const f of readdirSync(cartellaMigrazioni).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(join(cartellaMigrazioni, f), 'utf8'));
  console.log(`Migrazione applicata: ${f}`);
}
await db.exec(GRANT_COME_SUPABASE);

// dati di prova inseriti come server (ruolo proprietario, salta la RLS)
await db.exec(`
  insert into auth.users values ('${UA}'), ('${UB}');
  insert into public.tenants (id, nome) values ('${A}', 'Impresa A'), ('${B}', 'Impresa B');
  insert into public.membri values ('${A}', '${UA}', 'admin'), ('${B}', '${UB}', 'lettura');
  insert into public.numeri_whatsapp (tenant_id, phone_number_id, numero_visualizzato)
    values ('${A}', 'pnid-a', '+39 000 0000001'), ('${B}', 'pnid-b', '+39 000 0000002');
  insert into public.contatti (id, tenant_id, wa_id, nome) values
    ('c1111111-1111-1111-1111-111111111111', '${A}', '390000000001', 'Titolare A'),
    ('c2222222-2222-2222-2222-222222222222', '${B}', '390000000002', 'Titolare B');
  insert into public.messaggi (tenant_id, contatto_id, wa_message_id, direzione, tipo, testo, media_path) values
    ('${A}', 'c1111111-1111-1111-1111-111111111111', 'wamid.A1', 'entrata', 'immagine', null, '${A}/bolletta.jpg'),
    ('${B}', 'c2222222-2222-2222-2222-222222222222', 'wamid.B1', 'entrata', 'testo', 'ciao', null);
  insert into storage.objects (bucket_id, name) values ('media', '${A}/bolletta.jpg'), ('media', '${B}/doc.pdf');
`);

// 1. isolamento in lettura
let r = await comeUtente(db, UA, 'select tenant_id from public.messaggi');
verifica('Admin A vede solo i messaggi di A', r.rows.length === 1 && r.rows[0].tenant_id === A, `${r.rows.length} righe`);
r = await comeUtente(db, UB, 'select tenant_id from public.messaggi');
verifica('Lettura B vede solo i messaggi di B', r.rows.length === 1 && r.rows[0].tenant_id === B, `${r.rows.length} righe`);
r = await comeUtente(db, UA, 'select id from public.tenants');
verifica('Admin A vede solo il proprio tenant', r.rows.length === 1 && r.rows[0].id === A);
r = await comeUtente(db, UB, 'select id from public.numeri_whatsapp');
verifica('Utente in sola lettura non vede i numeri WhatsApp', r.rows.length === 0);
r = await comeUtente(db, UA, 'select name from storage.objects');
verifica('Storage: admin A vede solo i file nella cartella di A', r.rows.length === 1 && r.rows[0].name.startsWith(A));

// 2. scritture consentite e negate
r = await comeUtente(db, UA, `update public.tenants set nome = 'Impresa A srl' where id = '${A}' returning id`);
verifica('Admin A può rinominare il proprio tenant', r.rows.length === 1);
r = await comeUtente(db, UA, `update public.tenants set nome = 'X' where id = '${B}' returning id`);
verifica('Admin A non può modificare il tenant B', r.rows.length === 0);
r = await comeUtente(db, UB, `update public.tenants set nome = 'X' where id = '${B}' returning id`);
verifica('Utente in sola lettura non può modificare il proprio tenant', r.rows.length === 0);
let e = await errore(() => comeUtente(db, UA,
  `insert into public.messaggi (tenant_id, wa_message_id, direzione, tipo) values ('${A}', 'wamid.X', 'entrata', 'testo')`));
verifica('Nessun client può scrivere messaggi (solo il server)', e !== null, e ?? 'inserimento riuscito');
e = await errore(() => comeUtente(db, UA,
  `insert into public.contatti (tenant_id, wa_id) values ('${B}', '390000000009')`));
verifica('Admin A non può aggiungere contatti al tenant B', e !== null, e ?? 'inserimento riuscito');
r = await comeUtente(db, UA, `insert into public.contatti (tenant_id, wa_id, nome) values ('${A}', '390000000003', 'Collega') returning id`);
verifica('Admin A può aggiungere contatti al proprio tenant', r.rows.length === 1);

// 3. utenti non autenticati
await db.exec('set role anon');
e = await errore(() => db.query('select * from public.messaggi'));
await db.exec('reset role');
verifica('Utente anonimo non può leggere i messaggi', e !== null, e ?? 'lettura riuscita');

// 4. integrità dei dati
e = await errore(() => db.exec(`insert into public.messaggi (tenant_id, wa_message_id, direzione, tipo)
  values ('${A}', 'wamid.A1', 'entrata', 'testo')`));
verifica('Lo stesso messaggio WhatsApp non si registra due volte', e !== null, e ?? 'duplicato accettato');
e = await errore(() => db.exec(`insert into public.messaggi (tenant_id, contatto_id, wa_message_id, direzione, tipo)
  values ('${A}', 'c2222222-2222-2222-2222-222222222222', 'wamid.A2', 'entrata', 'testo')`));
verifica('Un messaggio di A non può puntare a un contatto di B', e !== null, e ?? 'riferimento accettato');
e = await errore(() => db.exec(`insert into public.messaggi (tenant_id, wa_message_id, direzione, tipo, media_path)
  values ('${A}', 'wamid.A3', 'entrata', 'immagine', '${B}/furbo.jpg')`));
verifica('Un file di A non può stare nella cartella di B', e !== null, e ?? 'percorso accettato');

console.log(falliti === 0 ? '\nTutte le verifiche superate.' : `\n${falliti} verifiche fallite.`);
process.exit(falliti === 0 ? 0 : 1);
