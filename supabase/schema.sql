-- Schema do Somnia para Supabase (PostgreSQL)
-- Cole e execute no SQL Editor do seu projeto Supabase.

create table if not exists public.somnia_members (
  id text primary key check (id in ('thiago', 'monique', 'amanda', 'lucas', 'rafael')),
  name text not null,
  pin_hash text,
  birthday_day integer check (birthday_day between 1 and 31),
  birthday_month integer check (birthday_month between 1 and 12),
  bio text not null default '',
  avatar_url text not null default '',
  avatar_emoji text not null default '✨',
  clothing_size text not null default '',
  shoe_size text not null default '',
  favorite_things text not null default '',
  avoid_things text not null default '',
  theme jsonb not null default '{"palette":"noite-astral","accent":"indigo","banner":"constelacao","bannerUrl":"","cardStyle":"vidro"}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.somnia_items (
  id uuid primary key,
  owner_id text not null references public.somnia_members(id) on delete cascade,
  title text not null,
  url text not null default '',
  image_url text not null default '',
  price_label text not null default '',
  priority text not null default 'quero_muito' check (priority in ('sonho', 'quero_muito', 'lembrancinha')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  checked_by text references public.somnia_members(id) on delete set null,
  checked_at timestamptz,
  revealed_to_owner boolean not null default false
);

create index if not exists somnia_items_owner_idx on public.somnia_items(owner_id);
create index if not exists somnia_items_checked_at_idx on public.somnia_items(checked_at);

-- Seed inicial dos 5 integrantes (idempotente)
insert into public.somnia_members (id, name, avatar_emoji, bio, theme)
values
  ('thiago', 'Thiago', '🌊', 'Meu cantinho no Somnia — ideias de presentes e desejos do momento.', '{"palette":"oceano-calmo","accent":"cyan","banner":"ondas","bannerUrl":"","cardStyle":"vidro"}'::jsonb),
  ('monique', 'Monique', '🌙', 'Pequenos sonhos guardados com carinho.', '{"palette":"noite-astral","accent":"violet","banner":"constelacao","bannerUrl":"","cardStyle":"vidro"}'::jsonb),
  ('amanda', 'Amanda', '🌸', 'Vitrine de coisas que eu amo e adoraria ganhar!', '{"palette":"rosa-quartzo","accent":"rose","banner":"aurora","bannerUrl":"","cardStyle":"solido"}'::jsonb),
  ('lucas', 'Lucas', '🌿', 'Lista prática do que estou de olho ultimamente.', '{"palette":"bosque-sereno","accent":"emerald","banner":"grade-suave","bannerUrl":"","cardStyle":"contorno"}'::jsonb),
  ('rafael', 'Rafael', '☀️', 'Achados favoritos e referências para datas especiais.', '{"palette":"terracota-solar","accent":"amber","banner":"horizonte","bannerUrl":"","cardStyle":"solido"}'::jsonb)
on conflict (id) do nothing;
