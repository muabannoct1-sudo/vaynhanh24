create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.staff where user_id = (select auth.uid()));
$$;
revoke all on function public.is_staff() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;

create function private.customer_phone()
returns text
language sql stable security definer set search_path = ''
as $$
  select ltrim(phone, '+') from auth.users
  where id = (select auth.uid()) and phone_confirmed_at is not null
    and ltrim(phone, '+') ~ '^84[35789][0-9]{8}$';
$$;
revoke all on function private.customer_phone() from public, anon, authenticated;
grant execute on function private.customer_phone() to authenticated;

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 100),
  phone text not null check (phone ~ '^84[35789][0-9]{8}$'),
  contract_code text not null unique check (char_length(btrim(contract_code)) between 1 and 60),
  status text not null check (status in (
    'Đang hoạt động', 'Chờ thanh toán kỳ này', 'Đã giải ngân', 'Sắp đến hạn', 'Đã tất toán'
  )),
  total_loan bigint not null check (total_loan between 0 and 999999999999),
  pay_amount bigint not null check (pay_amount between 0 and 999999999999),
  due_date text not null default '' check (char_length(due_date) <= 60),
  loan_term text not null default '' check (char_length(loan_term) <= 100),
  bank_code text not null check (bank_code ~ '^[A-Z0-9]{2,12}$'),
  bank_name text not null check (char_length(btrim(bank_name)) between 1 and 80),
  account_no text not null check (account_no ~ '^[0-9]{3,24}$'),
  account_name text not null check (char_length(btrim(account_name)) between 1 and 100),
  transfer_note text not null default '' check (char_length(transfer_note) <= 150),
  qr_mode text not null default 'auto' check (qr_mode in ('auto', 'custom')),
  qr_image text check (qr_image is null or (
    octet_length(qr_image) between 12 and 699052 and left(qr_image, 11) = 'iVBORw0KGgo'
  )),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((qr_mode = 'custom') = (qr_image is not null))
);

create index loans_phone_created_idx on public.loans (phone, created_at desc, id desc);
create index loans_created_idx on public.loans (created_at desc, id desc);

create function private.update_loan_version()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;

create trigger update_loan_version before update on public.loans
for each row execute function private.update_loan_version();

alter table public.loans enable row level security;
revoke all on table public.loans from public, anon, authenticated;
grant select on table public.loans to authenticated;
grant insert (full_name, phone, contract_code, status, total_loan, pay_amount, due_date, loan_term,
  bank_code, bank_name, account_no, account_name, transfer_note, qr_mode, qr_image)
  on public.loans to authenticated;
grant update (full_name, phone, contract_code, status, total_loan, pay_amount, due_date, loan_term,
  bank_code, bank_name, account_no, account_name, transfer_note, qr_mode, qr_image)
  on public.loans to authenticated;
grant delete on table public.loans to authenticated;

create policy "Customers read their own loans" on public.loans for select to authenticated
using (phone = (select private.customer_phone()));

create policy "Staff with MFA manage loans" on public.loans for all to authenticated
using ((select public.is_staff()) and (select auth.jwt() ->> 'aal') = 'aal2')
with check ((select public.is_staff()) and (select auth.jwt() ->> 'aal') = 'aal2');

create function public.search_loans(search_text text, start_at integer)
returns table (id uuid, contract_code text, full_name text, phone text, status text, pay_amount bigint)
language sql stable security invoker set search_path = ''
as $$
  select l.id, l.contract_code, l.full_name, l.phone, l.status, l.pay_amount
  from public.loans l
  where (select public.is_staff()) and (select auth.jwt() ->> 'aal') = 'aal2'
    and (search_text = ''
      or strpos(lower(l.full_name), lower(search_text)) > 0
      or strpos(lower(l.contract_code), lower(search_text)) > 0
      or strpos(l.phone, search_text) > 0
      or strpos('0' || substr(l.phone, 3), search_text) > 0)
  order by l.created_at desc, l.id desc
  limit 21 offset greatest(start_at, 0);
$$;
revoke all on function public.search_loans(text, integer) from public, anon, authenticated;
grant execute on function public.search_loans(text, integer) to authenticated;
