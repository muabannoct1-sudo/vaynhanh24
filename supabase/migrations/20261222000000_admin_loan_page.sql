create or replace function public.admin_loan_page(keyword text, status_filter text, page_no integer)
returns table (
  id uuid, contract_code text, full_name text, phone text, status text,
  pay_amount bigint, match_count bigint
)
language sql stable security invoker set search_path = ''
as $$
  with needle as materialized (
    select public.vn_unaccent(keyword) as term,
      case when keyword ~ '^[+0-9 ().-]+$'
        then nullif(regexp_replace(keyword, '[^0-9]', '', 'g'), '')
      end as digits
    where char_length(keyword) <= 80 and page_no between 1 and 100000
      and (select public.is_staff()) and (select public.staff_mfa_satisfied())
  )
  select l.id, l.contract_code, l.full_name, l.phone, l.status, l.pay_amount, count(*) over ()
  from public.loans l cross join needle n
  where case status_filter
    when 'all' then true
    when 'settled' then l.status = 'Đã tất toán'
    when 'urgent' then l.status in ('Sắp đến hạn', 'Chờ thanh toán kỳ này')
    when 'due' then l.status <> 'Đã tất toán' and l.pay_amount > 0
    else false
  end and (
    n.term = ''
    or strpos(l.phone, n.digits) > 0
    or strpos('0' || substr(l.phone, 3), n.digits) > 0
    or strpos(public.vn_unaccent(l.contract_code), n.term) > 0
    or strpos(public.vn_unaccent(l.full_name), n.term) > 0
  )
  order by l.created_at desc, l.id desc
  limit 20 offset greatest(page_no::bigint - 1, 0) * 20;
$$;

revoke all on function public.admin_loan_page(text, text, integer) from public, anon, authenticated;
grant execute on function public.admin_loan_page(text, text, integer) to authenticated;
