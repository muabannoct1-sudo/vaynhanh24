create table private.customer_lookup_config (
  singleton boolean primary key default true check (singleton),
  key_hash bytea not null check (octet_length(key_hash) = 32)
);

create table private.customer_lookup_attempts (
  bucket text primary key,
  window_start timestamptz not null,
  attempts integer not null
);

create index customer_lookup_window_idx on private.customer_lookup_attempts (window_start);

create function private.can_lookup_customers(p_key text)
returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from private.customer_lookup_config
    where key_hash = sha256(convert_to(p_key, 'UTF8'))
  );
$$;

create function public.lookup_customer(p_phone text, p_loan uuid, p_key text, p_bucket text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  current_window timestamptz := date_bin('5 minutes', now(), '2000-01-01 00:00:00+00');
  matches uuid[];
begin
  if not private.can_lookup_customers(p_key) or p_bucket is null
    or p_bucket !~ '^[0-9a-f]{64}$' then
    return 'unavailable';
  end if;

  if random() < 0.01 then
    delete from private.customer_lookup_attempts where window_start < current_window - interval '1 hour';
  end if;

  insert into private.customer_lookup_attempts as attempts (bucket, window_start, attempts)
  values (p_bucket, current_window, 1)
  on conflict (bucket) do update set
    window_start = excluded.window_start,
    attempts = case when attempts.window_start = excluded.window_start then attempts.attempts + 1 else 1 end
  where attempts.window_start < excluded.window_start
     or (attempts.window_start = excluded.window_start and attempts.attempts < 20);

  if not found then return 'limited'; end if;

  matches := array(
    select l.id from public.loans l where l.phone = p_phone and (p_loan is null or l.id = p_loan) limit 2
  );
  return case cardinality(matches)
    when 0 then 'missing'
    when 1 then matches[1]::text
    else 'found'
  end;
end;
$$;

create function public.read_customer_loans(p_phone text, p_loan uuid, p_key text, p_start integer)
returns setof public.loans
language sql stable security definer set search_path = ''
as $$
  select l.*
  from public.loans l
  where (select private.can_lookup_customers(p_key))
    and l.phone = p_phone and (p_loan is null or l.id = p_loan)
  order by l.created_at desc, l.id desc
  limit 21 offset greatest(p_start, 0);
$$;

revoke all on function public.lookup_customer(text, uuid, text, text) from public, anon, authenticated;
revoke all on function public.read_customer_loans(text, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.lookup_customer(text, uuid, text, text) to anon;
grant execute on function public.read_customer_loans(text, uuid, text, integer) to anon;
