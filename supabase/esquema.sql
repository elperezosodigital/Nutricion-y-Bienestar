-- NutriDúo: nube para comparar el progreso en pareja.
-- Solo se comparte un resumen por día (calorías, macros, peso tendencia, pasos, sueño);
-- las comidas, fotos y notas se quedan en cada teléfono.
-- Correr una vez en Supabase › SQL Editor.

create table if not exists public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null default '',
  codigo text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  pareja_id uuid references public.perfiles (id) on delete set null,
  actualizado timestamptz not null default now()
);

create table if not exists public.resumen_diario (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  fecha date not null,
  kcal integer,
  proteina integer,
  grasa integer,
  carbos integer,
  peso_tendencia numeric(5, 1),
  pasos integer,
  sueno_min integer,
  kcal_activas integer,
  primary key (usuario_id, fecha)
);

-- Anillos, entrenos y recuperación (se agregan sin borrar lo que ya existe).
alter table public.resumen_diario add column if not exists mover integer;
alter table public.resumen_diario add column if not exists mover_meta integer;
alter table public.resumen_diario add column if not exists ejercicio_min integer;
alter table public.resumen_diario add column if not exists ejercicio_meta integer;
alter table public.resumen_diario add column if not exists de_pie integer;
alter table public.resumen_diario add column if not exists de_pie_meta integer;
alter table public.resumen_diario add column if not exists entrenos integer;
alter table public.resumen_diario add column if not exists recuperacion integer;

alter table public.perfiles enable row level security;
alter table public.resumen_diario enable row level security;

-- La pareja de quien hace la consulta (sin pasar por RLS, para no hacer un ciclo).
create or replace function public.mi_pareja() returns uuid
language sql stable security definer set search_path = public as $$
  select pareja_id from public.perfiles where id = auth.uid()
$$;

drop policy if exists "ver perfil propio y de la pareja" on public.perfiles;
create policy "ver perfil propio y de la pareja" on public.perfiles
  for select using (id = auth.uid() or id = public.mi_pareja());

drop policy if exists "crear perfil propio" on public.perfiles;
create policy "crear perfil propio" on public.perfiles
  for insert with check (id = auth.uid() and pareja_id is null);

drop policy if exists "editar perfil propio" on public.perfiles;
create policy "editar perfil propio" on public.perfiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Desde la app solo se puede cambiar el nombre; la pareja se une con las funciones de abajo.
revoke update on public.perfiles from authenticated, anon;
grant update (nombre, actualizado) on public.perfiles to authenticated;

drop policy if exists "ver resumen propio y de la pareja" on public.resumen_diario;
create policy "ver resumen propio y de la pareja" on public.resumen_diario
  for select using (usuario_id = auth.uid() or usuario_id = public.mi_pareja());

drop policy if exists "escribir resumen propio" on public.resumen_diario;
create policy "escribir resumen propio" on public.resumen_diario
  for all using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

-- Unirse con el código de 6 letras de la otra persona.
create or replace function public.unir_pareja(codigo_pareja text) returns text
language plpgsql security definer set search_path = public as $$
declare
  otro uuid;
  otro_pareja uuid;
begin
  if auth.uid() is null then
    raise exception 'Sin sesión';
  end if;
  select id, pareja_id into otro, otro_pareja from public.perfiles where codigo = upper(trim(codigo_pareja));
  if otro is null then
    raise exception 'Código no encontrado';
  end if;
  if otro = auth.uid() then
    raise exception 'Ese es tu propio código';
  end if;
  if otro_pareja is not null and otro_pareja <> auth.uid() then
    raise exception 'Esa persona ya está unida a otra cuenta';
  end if;
  update public.perfiles set pareja_id = null where pareja_id = auth.uid() and id <> otro;
  update public.perfiles set pareja_id = otro where id = auth.uid();
  update public.perfiles set pareja_id = auth.uid() where id = otro;
  return (select nombre from public.perfiles where id = otro);
end;
$$;

create or replace function public.separar_pareja() returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.perfiles set pareja_id = null where id = auth.uid() or pareja_id = auth.uid();
end;
$$;

revoke execute on function public.unir_pareja(text) from anon;
revoke execute on function public.separar_pareja() from anon;
grant execute on function public.unir_pareja(text) to authenticated;
grant execute on function public.separar_pareja() to authenticated;
