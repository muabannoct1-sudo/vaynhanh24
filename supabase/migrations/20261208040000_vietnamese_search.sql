-- Accent-insensitive Vietnamese search (handles NFC, NFD, extra spaces, and đ/Đ) plus flexible phone search.

create or replace function public.vn_unaccent(input text)
returns text
language sql immutable parallel safe set search_path = ''
as $$
  select btrim(
    regexp_replace(
      translate(
        regexp_replace(
          normalize(lower(coalesce(input, '')), NFD),
          U&'[\0300-\036f]',
          '',
          'g'
        ),
        'đ',
        'd'
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

revoke all on function public.vn_unaccent(text) from public, anon, authenticated;
grant execute on function public.vn_unaccent(text) to authenticated;

create or replace function public.search_loans(search_text text, start_at integer)
returns table (id uuid, contract_code text, full_name text, phone text, status text, pay_amount bigint)
language sql stable security invoker set search_path = ''
as $$
  with needle as (
    select
      btrim(coalesce(search_text, '')) as raw,
      public.vn_unaccent(coalesce(search_text, '')) as norm,
      regexp_replace(coalesce(search_text, ''), '[^0-9]', '', 'g') as digits
  )
  select l.id, l.contract_code, l.full_name, l.phone, l.status, l.pay_amount
  from public.loans l, needle n
  where (select public.is_staff()) and (select public.staff_mfa_satisfied())
    and (
      n.norm = ''
      or strpos(public.vn_unaccent(l.full_name), n.norm) > 0
      or strpos(public.vn_unaccent(l.contract_code), n.norm) > 0
      or (
        n.raw ~ '^[+0-9 ().-]+$'
        and n.digits <> ''
        and (
          strpos(l.phone, n.digits) > 0
          or strpos('0' || substr(l.phone, 3), n.digits) > 0
        )
      )
    )
  order by l.created_at desc, l.id desc
  limit 21 offset greatest(start_at, 0);
$$;
