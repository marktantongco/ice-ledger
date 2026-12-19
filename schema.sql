-- Ice Lot Ledger sync schema (Neon Postgres)
create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists login_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists login_codes_email on login_codes (email, created_at desc);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user on sessions (user_id);

create table if not exists lots (
  user_id uuid primary key references users(id) on delete cascade,
  price numeric not null default 13000,
  gross numeric not null default 5,
  plastic numeric not null default 0.36,
  bags numeric not null default 50,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists takings (
  id text primary key,
  user_id uuid not null references users(id) on delete cascade,
  ice numeric not null,
  scale numeric not null,
  sac smallint not null default 1,
  p numeric not null,
  client_ts bigint not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists takings_user on takings (user_id, client_ts);
