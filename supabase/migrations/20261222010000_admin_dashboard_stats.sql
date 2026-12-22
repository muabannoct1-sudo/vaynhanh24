create or replace function public.admin_dashboard_stats()
returns table (
  total_count bigint, total_due_amount numeric, urgent_count bigint, bank_count bigint
)
language sql stable security invoker set search_path = ''
as $$
  select count(*),
    coalesce(sum(l.pay_amount) filter (where l.status <> 'Đã tất toán'), 0),
    count(*) filter (where l.status in ('Sắp đến hạn', 'Chờ thanh toán kỳ này')),
    (select count(*) from public.bank_accounts)
  from public.loans l
  having (select public.is_staff()) and (select public.staff_mfa_satisfied());
$$;

revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
