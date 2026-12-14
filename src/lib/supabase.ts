import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl =
  (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() ?? "";
const supabaseAnonKey =
  ((import.meta.env["VITE_SUPABASE_ANON_KEY"] ??
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]) as string | undefined)?.trim() ?? "";

export const isSupabaseConfigured = (): boolean =>
  Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

export type SupabaseConnectionStatus =
  | "connected"
  | "tables_missing"
  | "not_configured"
  | "error";

export function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    error.code === "42501" ||
    (error.message?.toLowerCase().includes("schema cache") ?? false) ||
    (error.message?.toLowerCase().includes("does not exist") ?? false) ||
    (error.message?.toLowerCase().includes("permission denied") ?? false)
  );
}

export async function checkSupabaseConnection(): Promise<SupabaseConnectionStatus> {
  if (!supabase) return "not_configured";
  try {
    const { error } = await supabase.from("appointments").select("id").limit(1);
    if (!error) return "connected";
    if (isMissingTableError(error)) return "tables_missing";
    return "error";
  } catch {
    return "error";
  }
}

export const SUPABASE_SCHEMA_SQL = `-- Beauty Studio (Phase 7, Mohali) Supabase Schema
-- Run this SQL in your Supabase Dashboard -> SQL Editor

create table if not exists public.appointments (
  id text primary key,
  customer_name text not null,
  phone_number text not null,
  email text not null default '',
  service_category text not null,
  preferred_date text not null,
  preferred_time text not null,
  notes text not null default '',
  source text not null,
  status text not null default 'Pending',
  estimated_amount integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  session_id text not null,
  referrer_source text not null default 'direct',
  device_type text not null default 'desktop',
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.category_clicks (
  id bigint generated always as identity primary key,
  category_label text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.appointments enable row level security;
alter table public.site_visits enable row level security;
alter table public.category_clicks enable row level security;
alter table public.admin_settings enable row level security;

drop policy if exists "Allow public appointments access" on public.appointments;
create policy "Allow public appointments access"
  on public.appointments for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public site_visits access" on public.site_visits;
create policy "Allow public site_visits access"
  on public.site_visits for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public category_clicks access" on public.category_clicks;
create policy "Allow public category_clicks access"
  on public.category_clicks for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public admin_settings access" on public.admin_settings;
create policy "Allow public admin_settings access"
  on public.admin_settings for all
  to anon, authenticated
  using (true)
  with check (true);

grant usage on schema public to anon, authenticated;
grant all on table public.appointments to anon, authenticated;
grant all on table public.site_visits to anon, authenticated;
grant all on table public.category_clicks to anon, authenticated;
grant all on table public.admin_settings to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
`;
