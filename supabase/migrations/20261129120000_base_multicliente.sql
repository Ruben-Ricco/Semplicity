-- B-03 · Base multi-cliente
-- Tenant, membri, numeri WhatsApp, contatti autorizzati, messaggi grezzi e bucket privato dei media.
-- Ogni riga appartiene a un tenant; i client autenticati vedono solo i tenant di cui sono membri.
-- Le scritture operative (webhook, AI) avvengono lato server con la service role, che salta la RLS.
-- Le tabelle di dominio (bollette, documenti, promemoria) arrivano con le loro storie (Sprint 1+).

-- ---------------------------------------------------------------------------
-- Tipi
-- ---------------------------------------------------------------------------
create type public.ruolo_membro as enum ('admin', 'lettura');
create type public.direzione_messaggio as enum ('entrata', 'uscita');
create type public.tipo_messaggio as enum ('testo', 'audio', 'immagine', 'documento', 'altro');
create type public.stato_messaggio as enum ('ricevuto', 'elaborato', 'bloccato', 'errore');

-- ---------------------------------------------------------------------------
-- Tabelle
-- ---------------------------------------------------------------------------
create table public.tenants (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (length(trim(nome)) > 0),
  creato_il  timestamptz not null default now()
);
comment on table public.tenants is 'Un cliente (impresa o famiglia). Tutto il resto appartiene a un tenant.';

create table public.membri (
  tenant_id  uuid not null references public.tenants (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  ruolo      public.ruolo_membro not null default 'lettura',
  creato_il  timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
create index membri_user_idx on public.membri (user_id);
comment on table public.membri is 'Chi accede alla web app di un tenant: admin (gestione) o lettura (schede).';

create table public.numeri_whatsapp (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references public.tenants (id) on delete cascade,
  phone_number_id      text not null unique,
  numero_visualizzato  text not null,
  attivo               boolean not null default true,
  creato_il            timestamptz not null default now()
);
create index numeri_whatsapp_tenant_idx on public.numeri_whatsapp (tenant_id);
comment on table public.numeri_whatsapp is 'Un numero WhatsApp per cliente. phone_number_id arriva in ogni webhook Meta e identifica il tenant.';

create table public.contatti (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants (id) on delete cascade,
  wa_id        text not null,
  nome         text,
  autorizzato  boolean not null default true,
  creato_il    timestamptz not null default now(),
  unique (tenant_id, wa_id),
  unique (tenant_id, id)
);
comment on table public.contatti is 'Mittenti WhatsApp ammessi per un tenant: i messaggi di numeri non autorizzati non vengono elaborati.';

create table public.messaggi (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants (id) on delete cascade,
  contatto_id    uuid,
  wa_message_id  text not null unique,
  direzione      public.direzione_messaggio not null,
  tipo           public.tipo_messaggio not null,
  testo          text,
  media_path     text,
  stato          public.stato_messaggio not null default 'ricevuto',
  ricevuto_il    timestamptz not null default now(),
  -- il contatto deve appartenere allo stesso tenant del messaggio
  foreign key (tenant_id, contatto_id) references public.contatti (tenant_id, id) on delete set null (contatto_id),
  -- i file stanno nella cartella del proprio tenant: media/<tenant_id>/...
  check (media_path is null or split_part(media_path, '/', 1) = tenant_id::text)
);
create index messaggi_tenant_data_idx on public.messaggi (tenant_id, ricevuto_il desc);
comment on table public.messaggi is 'Registro grezzo di ogni messaggio in entrata e in uscita. wa_message_id unico rende idempotente il webhook.';

-- ---------------------------------------------------------------------------
-- Funzioni di appartenenza (schema privato, non esposto dalle API)
-- ---------------------------------------------------------------------------
create schema if not exists privato;

create function privato.is_membro(t uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membri m
    where m.tenant_id = t and m.user_id = (select auth.uid())
  );
$$;

create function privato.is_admin(t uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membri m
    where m.tenant_id = t and m.user_id = (select auth.uid()) and m.ruolo = 'admin'
  );
$$;

-- versione su testo per lo storage: la prima cartella del percorso è il tenant_id
create function privato.is_membro_cartella(cartella text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membri m
    where m.tenant_id::text = cartella and m.user_id = (select auth.uid())
  );
$$;

revoke all on schema privato from public;
grant usage on schema privato to authenticated;
revoke execute on all functions in schema privato from public;
grant execute on all functions in schema privato to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.tenants          enable row level security;
alter table public.membri           enable row level security;
alter table public.numeri_whatsapp  enable row level security;
alter table public.contatti         enable row level security;
alter table public.messaggi         enable row level security;

-- difesa in profondità: gli utenti non autenticati non toccano queste tabelle
revoke all on public.tenants, public.membri, public.numeri_whatsapp, public.contatti, public.messaggi from anon;

create policy "tenants: lettura membri" on public.tenants
  for select to authenticated using ((select privato.is_membro(id)));
create policy "tenants: modifica admin" on public.tenants
  for update to authenticated
  using ((select privato.is_admin(id))) with check ((select privato.is_admin(id)));

create policy "membri: lettura membri dello stesso tenant" on public.membri
  for select to authenticated using ((select privato.is_membro(tenant_id)));

create policy "numeri: lettura admin" on public.numeri_whatsapp
  for select to authenticated using ((select privato.is_admin(tenant_id)));

create policy "contatti: lettura membri" on public.contatti
  for select to authenticated using ((select privato.is_membro(tenant_id)));
create policy "contatti: inserimento admin" on public.contatti
  for insert to authenticated with check ((select privato.is_admin(tenant_id)));
create policy "contatti: modifica admin" on public.contatti
  for update to authenticated
  using ((select privato.is_admin(tenant_id))) with check ((select privato.is_admin(tenant_id)));
create policy "contatti: eliminazione admin" on public.contatti
  for delete to authenticated using ((select privato.is_admin(tenant_id)));

create policy "messaggi: lettura membri" on public.messaggi
  for select to authenticated using ((select privato.is_membro(tenant_id)));
-- nessuna policy di scrittura sui messaggi: li scrive solo il server

-- ---------------------------------------------------------------------------
-- Storage: bucket privato dei media, una cartella per tenant
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', false, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'application/pdf']
)
on conflict (id) do nothing;

create policy "media: lettura membri del tenant" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select privato.is_membro_cartella((storage.foldername(name))[1])));
-- caricamenti solo dal server (service role)
