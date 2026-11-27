-- Migração v2 do Somnia (para quem já criou as tabelas anteriormente)
-- Cole no SQL Editor do Supabase e clique em Run.

alter table public.somnia_items
  add column if not exists purchase_status text not null default 'available'
    check (purchase_status in ('available', 'reserved', 'purchased'));

alter table public.somnia_items
  add column if not exists secret_note text not null default '';

update public.somnia_items
set purchase_status = 'purchased'
where checked_by is not null and purchase_status = 'available';

-- Segurança: ativa RLS (apenas o backend do Somnia com Secret key acessa os dados)
alter table public.somnia_members enable row level security;
alter table public.somnia_items enable row level security;

-- Bucket público para armazenar fotos enviadas pelo app
insert into storage.buckets (id, name, public)
values ('somnia-images', 'somnia-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Leitura publica somnia-images" on storage.objects;
create policy "Leitura publica somnia-images"
  on storage.objects for select
  using (bucket_id = 'somnia-images');
