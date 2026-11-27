-- Migração v3 do Somnia (novos campos leves de perfil: detalhes de medidas, mimos coringas e universos favoritos)
-- Cole no SQL Editor do Supabase e clique em Run.

alter table public.somnia_members
  add column if not exists sizing_details text not null default '';

alter table public.somnia_members
  add column if not exists quick_treats text not null default '';

alter table public.somnia_members
  add column if not exists favorite_universes text not null default '';
