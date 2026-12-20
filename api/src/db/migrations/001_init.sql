-- Hosts sign in with LINE. Guests never have accounts.
create table hosts (
  id            uuid primary key default gen_random_uuid(),
  line_user_id  text not null unique,
  display_name  text not null default '',
  picture_url   text,
  created_at    timestamptz not null default now()
);

-- Only a hash of the session token is stored, so a database leak gives no live sessions.
create table sessions (
  token_hash  text primary key,
  host_id     uuid not null references hosts(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index sessions_host on sessions(host_id);

create table events (
  slug          text primary key,
  host_id       uuid not null references hosts(id) on delete cascade,
  type          text not null check (type in ('wedding', 'ordination', 'funeral', 'other')),
  title         text not null,
  hosts         text not null default '',
  date          date not null,
  venue         text not null default '',
  promptpay     text not null check (promptpay ~ '^([0-9]{10}|[0-9]{13})$'),
  account_name  text not null,
  plan          text not null check (plan in ('basic', 'standard', 'premium')),
  sign_theme    text,
  sign_size     text,
  photos        jsonb not null default '[]'::jsonb,
  paid          boolean not null default false,
  paid_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index events_host on events(host_id, created_at desc);

-- Money never passes through us: a gift row is what the guest reported, plus their slip.
create table gifts (
  id          uuid primary key default gen_random_uuid(),
  event_slug  text not null references events(slug) on delete cascade,
  name        text not null,
  message     text not null default '',
  amount      numeric(12, 2) not null check (amount > 0),
  method      text not null check (method in ('transfer', 'cash')),
  slip        bytea,
  slip_type   text,
  created_at  timestamptz not null default now()
);
create index gifts_event on gifts(event_slug, created_at);

-- Service fees: the plan when the event is created, then any upgrade.
create table payments (
  id            uuid primary key default gen_random_uuid(),
  event_slug    text not null references events(slug) on delete cascade,
  kind          text not null check (kind in ('plan', 'upgrade')),
  plan          text not null,
  amount        integer not null check (amount > 0),
  method        text not null,
  provider      text not null,
  provider_ref  text unique,
  status        text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at    timestamptz not null default now(),
  paid_at       timestamptz
);
create index payments_event on payments(event_slug, created_at desc);
