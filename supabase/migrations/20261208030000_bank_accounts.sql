-- Saved staff receiving bank accounts for quick selection when creating loans.

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  label text not null default '' check (char_length(label) <= 60),
  bank_code text not null check (bank_code ~ '^[A-Z0-9]{2,12}$'),
  bank_name text not null check (char_length(btrim(bank_name)) between 1 and 80),
  account_no text not null check (account_no ~ '^[0-9]{3,24}$'),
  account_name text not null check (char_length(btrim(account_name)) between 1 and 100),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists bank_accounts_default_created_idx
  on public.bank_accounts (is_default desc, created_at desc);

alter table public.bank_accounts enable row level security;
revoke all on table public.bank_accounts from public, anon, authenticated;
grant select, insert, update, delete on table public.bank_accounts to authenticated;

drop policy if exists "Staff manage bank accounts" on public.bank_accounts;
create policy "Staff manage bank accounts" on public.bank_accounts for all to authenticated
using ((select public.is_staff()) and (select public.staff_mfa_satisfied()))
with check ((select public.is_staff()) and (select public.staff_mfa_satisfied()));
