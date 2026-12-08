-- Allow staff to opt in or opt out of TOTP 2FA.
-- If a staff user has a verified MFA factor, aal2 is still strictly required by RLS.
-- If a staff user has no verified MFA factor, email + password (aal1) is permitted.

create or replace function public.staff_mfa_satisfied()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select (select auth.jwt() ->> 'aal') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors
      where user_id = (select auth.uid())
        and status = 'verified'
    );
$$;

revoke all on function public.staff_mfa_satisfied() from public, anon, authenticated;
grant execute on function public.staff_mfa_satisfied() to authenticated;

drop policy if exists "Staff with MFA manage loans" on public.loans;
create policy "Staff manage loans" on public.loans for all to authenticated
using ((select public.is_staff()) and (select public.staff_mfa_satisfied()))
with check ((select public.is_staff()) and (select public.staff_mfa_satisfied()));

create or replace function public.search_loans(search_text text, start_at integer)
returns table (id uuid, contract_code text, full_name text, phone text, status text, pay_amount bigint)
language sql stable security invoker set search_path = ''
as $$
  select l.id, l.contract_code, l.full_name, l.phone, l.status, l.pay_amount
  from public.loans l
  where (select public.is_staff()) and (select public.staff_mfa_satisfied())
    and (search_text = ''
      or strpos(lower(l.full_name), lower(search_text)) > 0
      or strpos(lower(l.contract_code), lower(search_text)) > 0
      or strpos(l.phone, search_text) > 0
      or strpos('0' || substr(l.phone, 3), search_text) > 0)
  order by l.created_at desc, l.id desc
  limit 21 offset greatest(start_at, 0);
$$;
