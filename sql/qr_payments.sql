-- Pay by Maya QR, then the owner checks. Run once in the Supabase SQL editor (safe to re-run).
-- Needs sql/entitlements_trial_and_codes.sql, sql/maya_payments.sql and
-- sql/payments_admin_and_reminders.sql first.
--
-- Flow
--   1. A teacher scans the Sentenco Maya QR, pays, and types the reference number from their receipt
--      ("I have paid"). Name and last 4 digits are optional extras the form no longer asks for.
--   2. submit_qr_payment() saves it and turns the plan on right away for 3 days
--      (an entitlement with source 'pending'). The owner gets a bell notice.
--   3. The owner checks Maya and, on the Payments page, picks one of:
--        Confirm     -> the full 30-day / 1-year pass ('paid' entitlement), starting the day after the
--                       confirmation (Manila midnight). Access stays on until then.
--        Can't find  -> the teacher is told to check the details; access gets 2 more days.
--        Revoke      -> access ends now.
--      The teacher gets a bell notice for each.
--   4. A teacher can correct the details while the payment is waiting (update_qr_payment()).
-- Prices and lengths live in _pass_price() / _pass_length() below and must match src/passLengths.js.
-- Lengths: month (30 days), m3 (90), m6 (180), m9 (270), year (365).

-- 1. A 'pending' kind of access, for payments waiting for the check -----------------------
alter table public.entitlements drop constraint if exists entitlements_source_check;
alter table public.entitlements add constraint entitlements_source_check
  check (source in ('trial', 'grant', 'paid', 'pending'));

-- 2. QR details on the payments table --------------------------------------------------------
alter table public.payments drop constraint if exists payments_period_check;
alter table public.payments add constraint payments_period_check
  check (period in ('month', 'm3', 'm6', 'm9', 'year'));

alter table public.payments add column if not exists reference_no text;
alter table public.payments add column if not exists reference_key text;      -- reference without spaces/dashes, upper case
alter table public.payments add column if not exists claimed_paid_at timestamptz;
alter table public.payments add column if not exists payer_name text;
alter table public.payments add column if not exists payer_last4 text;
alter table public.payments add column if not exists review_status text;
alter table public.payments add column if not exists pending_entitlement_id uuid references public.entitlements(id) on delete set null;
alter table public.payments add column if not exists reviewed_at timestamptz;
alter table public.payments add column if not exists order_code text;           -- shown to the teacher on the payment card, e.g. SN-7K3Q9P

alter table public.payments drop constraint if exists payments_review_status_check;
alter table public.payments add constraint payments_review_status_check
  check (review_status is null or review_status in ('to_check', 'cant_find', 'confirmed', 'revoked'));

-- The same reference can't be used twice (except on a payment that was revoked).
create unique index if not exists payments_reference_key_unique
  on public.payments (reference_key)
  where reference_key is not null and review_status <> 'revoked';

-- 3. New bell notices ------------------------------------------------------------------------
alter table notifications drop constraint if exists notifications_type_check;
alter table notifications add constraint notifications_type_check
  check (type in ('post_reply', 'comment_reply', 'connect_request', 'connect_accepted', 'new_follower',
                  'code_redeemed', 'qr_payment', 'payment_confirmed', 'payment_cant_find', 'payment_revoked'));

-- 4. Helpers ---------------------------------------------------------------------------------
create or replace function public._pass_price(p_plan text, p_period text)
returns numeric
language sql
immutable
as $$
  select (case p_plan || ':' || p_period
    when 'pro:month' then 299
    when 'pro:m3' then 849
    when 'pro:m6' then 1599
    when 'pro:m9' then 2299
    when 'pro:year' then 2990
    when 'pro_plus:month' then 350
    when 'pro_plus:m3' then 999
    when 'pro_plus:m6' then 1899
    when 'pro_plus:m9' then 2699
    when 'pro_plus:year' then 3500
  end)::numeric;
$$;

create or replace function public._pass_length(p_period text)
returns interval
language sql
immutable
as $$
  select case p_period
    when 'm3' then interval '90 days'
    when 'm6' then interval '180 days'
    when 'm9' then interval '270 days'
    when 'year' then interval '365 days'
    else interval '30 days'
  end;
$$;

create or replace function public._pass_label(p_period text)
returns text
language sql
immutable
as $$
  select case p_period
    when 'm3' then '3 months' when 'm6' then '6 months' when 'm9' then '9 months'
    when 'year' then '1 year' else '1 month'
  end;
$$;

create or replace function public._plan_label(p_plan text)
returns text
language sql
immutable
as $$
  select case p_plan when 'pro_plus' then 'Pro+' when 'pro' then 'Pro' else 'Free' end;
$$;

-- Checks the form fields; raises a short error code the app turns into a friendly message.
-- Only the reference is required; time, name and last 4 digits are checked only when given.
create or replace function public._check_qr_fields(p_reference text, p_paid_at timestamptz, p_payer_name text, p_payer_last4 text)
returns void
language plpgsql
as $$
declare
  ref text := upper(regexp_replace(coalesce(p_reference, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if length(ref) < 6 or length(ref) > 30 then raise exception 'bad_reference'; end if;
  if coalesce(p_payer_last4, '') <> '' and p_payer_last4 !~ '^[0-9]{4}$' then raise exception 'bad_last4'; end if;
  if p_paid_at is not null and (p_paid_at > now() + interval '15 minutes' or p_paid_at < now() - interval '7 days') then
    raise exception 'bad_time';
  end if;
end;
$$;

create or replace function public._notify(p_recipient uuid, p_actor uuid, p_actor_name text, p_type text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_recipient is null then return; end if;
  insert into notifications (recipient_id, actor_id, actor_name, type)
  values (p_recipient, p_actor, p_actor_name, p_type);
exception when others then
  null;                              -- a failed notice must never block a payment
end;
$$;
revoke all on function public._notify(uuid, uuid, text, text) from public, anon, authenticated;

create or replace function public._owner_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from auth.users where lower(email) = 'caldrin1999@gmail.com';
$$;
revoke all on function public._owner_id() from public, anon, authenticated;

-- 5. Teacher: "I've paid" --------------------------------------------------------------------
create or replace function public.submit_qr_payment(
  p_plan text, p_period text, p_reference text, p_paid_at timestamptz,
  p_payer_name text, p_payer_last4 text, p_test boolean default false, p_order_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  amt numeric := _pass_price(p_plan, p_period);
  ref text := upper(regexp_replace(coalesce(p_reference, ''), '[^A-Za-z0-9]', '', 'g'));
  end_at timestamptz := now() + interval '3 days';
  ent_id uuid;
  pay_id uuid;
  who text;
  owner_uid uuid := _owner_id();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if amt is null then raise exception 'bad_plan'; end if;
  perform _check_qr_fields(p_reference, p_paid_at, p_payer_name, p_payer_last4);
  if exists (select 1 from payments where user_id = uid and provider = 'maya_qr' and review_status in ('to_check', 'cant_find')) then
    raise exception 'payment_waiting';
  end if;
  if exists (select 1 from payments where reference_key = ref and review_status <> 'revoked') then
    raise exception 'reference_used';
  end if;

  insert into entitlements (user_id, plan, source, starts_at, ends_at, note)
  values (uid, p_plan, 'pending', now(), end_at, 'Maya QR payment, waiting for the check')
  returning id into ent_id;

  insert into payments (user_id, plan, period, amount, provider, status, reference_no, reference_key,
                        claimed_paid_at, payer_name, payer_last4, review_status, pending_entitlement_id, test_mode, order_code)
  values (uid, p_plan, p_period, amt, 'maya_qr', 'pending', left(btrim(p_reference), 40), ref,
          p_paid_at, left(btrim(p_payer_name), 80), p_payer_last4, 'to_check', ent_id, coalesce(p_test, false),
          nullif(left(regexp_replace(coalesce(p_order_code, ''), '[^A-Za-z0-9-]', '', 'g'), 16), ''))
  returning id into pay_id;

  if owner_uid is not null and owner_uid <> uid then
    select email into who from auth.users where id = uid;
    perform _notify(owner_uid, uid,
      coalesce(who, 'Someone') || ' · ' || _plan_label(p_plan) || ' ' ||
      _pass_label(p_period) || ' · ₱' || to_char(amt, 'FM999,990'),
      'qr_payment');
  end if;

  return jsonb_build_object('payment_id', pay_id, 'plan', p_plan, 'ends_at', end_at);
exception when unique_violation then
  raise exception 'reference_used';
end;
$$;
revoke all on function public.submit_qr_payment(text, text, text, timestamptz, text, text, boolean, text) from public, anon;
grant execute on function public.submit_qr_payment(text, text, text, timestamptz, text, text, boolean, text) to authenticated;

-- 6. Teacher: correct the details while the payment is waiting --------------------------------
create or replace function public.update_qr_payment(
  p_payment_id uuid, p_reference text, p_paid_at timestamptz, p_payer_name text, p_payer_last4 text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  p payments%rowtype;
  ref text := upper(regexp_replace(coalesce(p_reference, ''), '[^A-Za-z0-9]', '', 'g'));
  who text;
  owner_uid uuid := _owner_id();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into p from payments where id = p_payment_id and user_id = uid and provider = 'maya_qr' for update;
  if not found then raise exception 'payment_not_found'; end if;
  if p.review_status not in ('to_check', 'cant_find') then raise exception 'not_waiting'; end if;
  perform _check_qr_fields(p_reference, p_paid_at, p_payer_name, p_payer_last4);
  if exists (select 1 from payments where reference_key = ref and id <> p.id and review_status <> 'revoked') then
    raise exception 'reference_used';
  end if;

  update payments
     set reference_no = left(btrim(p_reference), 40), reference_key = ref,
         claimed_paid_at = coalesce(p_paid_at, claimed_paid_at),
         payer_name = coalesce(nullif(left(btrim(p_payer_name), 80), ''), payer_name),
         payer_last4 = coalesce(nullif(p_payer_last4, ''), payer_last4), review_status = 'to_check'
   where id = p.id;

  if owner_uid is not null and owner_uid <> uid then
    select email into who from auth.users where id = uid;
    perform _notify(owner_uid, uid, coalesce(who, 'Someone') || ' · updated payment details', 'qr_payment');
  end if;

  return jsonb_build_object('status', 'to_check');
exception when unique_violation then
  raise exception 'reference_used';
end;
$$;
revoke all on function public.update_qr_payment(uuid, text, timestamptz, text, text) from public, anon;
grant execute on function public.update_qr_payment(uuid, text, timestamptz, text, text) to authenticated;

-- 7. Owner: Confirm / Can't find / Revoke ---------------------------------------------------
create or replace function public.admin_review_qr_payment(p_payment_id uuid, p_action text, p_reference text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  p payments%rowtype;
  pend_end timestamptz;
  next_day timestamptz;
  pend_id uuid;
  start_at timestamptz;
  end_at timestamptz;
  ent_id uuid;
  ref text;
begin
  if not is_site_admin() then raise exception 'not_authorized'; end if;
  select * into p from payments where id = p_payment_id and provider = 'maya_qr' for update;
  if not found then raise exception 'payment_not_found'; end if;

  if p_action = 'confirm' then
    if p.review_status = 'confirmed' then
      return jsonb_build_object('status', 'confirmed', 'already', true);
    end if;

    -- The owner may correct a mistyped reference while confirming.
    if p_reference is not null and btrim(p_reference) <> '' then
      ref := upper(regexp_replace(p_reference, '[^A-Za-z0-9]', '', 'g'));
      if exists (select 1 from payments where reference_key = ref and id <> p.id and review_status <> 'revoked') then
        raise exception 'reference_used';
      end if;
      update payments set reference_no = left(btrim(p_reference), 40), reference_key = ref where id = p.id;
    end if;

    -- The pass starts the day after the confirmation (next midnight, Manila time).
    -- Buying early stacks after the current pass. The pending access is kept on until
    -- the next midnight so there is no gap before the pass starts.
    next_day := ((now() at time zone 'Asia/Manila')::date + 1)::timestamp at time zone 'Asia/Manila';
    select greatest(next_day, coalesce(max(ends_at), next_day)) into start_at
      from entitlements
     where user_id = p.user_id and plan = p.plan and source in ('paid', 'grant') and ends_at > now();
    end_at := start_at + _pass_length(p.period);

    insert into entitlements (user_id, plan, source, starts_at, ends_at, note)
    values (p.user_id, p.plan, 'paid', start_at, end_at,
            'Maya QR ' || _pass_label(p.period) || ' pass, payment ' || p.id)
    returning id into ent_id;

    pend_id := p.pending_entitlement_id;
    update entitlements set ends_at = next_day
     where id = pend_id
     returning ends_at into pend_end;
    if pend_end is null then
      insert into entitlements (user_id, plan, source, starts_at, ends_at, note)
      values (p.user_id, p.plan, 'pending', now(), next_day, 'Maya QR payment confirmed, pass starts tomorrow')
      returning id into pend_id;
    end if;

    update payments
       set status = 'paid', paid_at = coalesce(claimed_paid_at, created_at), review_status = 'confirmed',
           reviewed_at = now(), entitlement_id = ent_id, pending_entitlement_id = pend_id
     where id = p.id;

    perform _notify(p.user_id, me,
      _plan_label(p.plan) || ', ' || to_char(start_at at time zone 'Asia/Manila', 'Mon FMDD') || ' to ' ||
      to_char(end_at at time zone 'Asia/Manila', 'Mon FMDD, YYYY'),
      'payment_confirmed');
    return jsonb_build_object('status', 'confirmed', 'starts_at', start_at, 'ends_at', end_at);

  elsif p_action = 'cant_find' then
    if p.review_status not in ('to_check', 'cant_find') then raise exception 'not_waiting'; end if;
    update entitlements set ends_at = greatest(ends_at, now()) + interval '2 days'
     where id = p.pending_entitlement_id
     returning ends_at into pend_end;
    if pend_end is null then
      insert into entitlements (user_id, plan, source, starts_at, ends_at, note)
      values (p.user_id, p.plan, 'pending', now(), now() + interval '2 days', 'Maya QR payment, details being fixed')
      returning id, ends_at into ent_id, pend_end;
      update payments set pending_entitlement_id = ent_id where id = p.id;
    end if;
    update payments set review_status = 'cant_find', reviewed_at = now() where id = p.id;
    perform _notify(p.user_id, me, _plan_label(p.plan), 'payment_cant_find');
    return jsonb_build_object('status', 'cant_find', 'ends_at', pend_end);

  elsif p_action = 'revoke' then
    update entitlements set ends_at = now()
     where id in (p.pending_entitlement_id, p.entitlement_id) and ends_at > now();
    update payments set review_status = 'revoked', status = 'cancelled', reviewed_at = now() where id = p.id;
    perform _notify(p.user_id, me, _plan_label(p.plan), 'payment_revoked');
    return jsonb_build_object('status', 'revoked');

  else
    raise exception 'bad_action';
  end if;
end;
$$;
revoke all on function public.admin_review_qr_payment(uuid, text, text) from public, anon;
grant execute on function public.admin_review_qr_payment(uuid, text, text) to authenticated;

-- 8. Owner list of payments, now with the QR details ---------------------------------------
drop function if exists public.admin_list_payments();
create function public.admin_list_payments()
returns table (
  id uuid,
  created_at timestamptz,
  paid_at timestamptz,
  email text,
  plan text,
  period text,
  amount numeric,
  currency text,
  status text,
  maya_payment_id text,
  test_mode boolean,
  starts_at timestamptz,
  ends_at timestamptz,
  provider text,
  reference_no text,
  claimed_paid_at timestamptz,
  payer_name text,
  payer_last4 text,
  review_status text,
  pending_ends_at timestamptz,
  order_code text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.created_at, p.paid_at, u.email::text, p.plan, p.period, p.amount, p.currency, p.status,
         p.maya_payment_id, p.test_mode, e.starts_at, e.ends_at,
         p.provider, p.reference_no, p.claimed_paid_at, p.payer_name, p.payer_last4, p.review_status, pe.ends_at, p.order_code
  from public.payments p
  left join auth.users u on u.id = p.user_id
  left join public.entitlements e on e.id = p.entitlement_id
  left join public.entitlements pe on pe.id = p.pending_entitlement_id
  where public.is_site_admin()
  order by p.created_at desc
  limit 1000;
$$;
revoke all on function public.admin_list_payments() from public, anon;
grant execute on function public.admin_list_payments() to authenticated;

-- 9. Renewal reminders: skip passes from revoked payments --------------------------------
create or replace function public.renewal_reminders_due()
returns table (
  entitlement_id uuid,
  user_id uuid,
  email text,
  plan text,
  ends_at timestamptz,
  kind text
)
language sql
stable
security definer
set search_path = public
as $$
  with candidates as (
    select e.id, e.user_id, e.plan, e.ends_at,
           case when e.ends_at > now() then 'ending_soon' else 'ended' end as kind
    from public.entitlements e
    where e.source = 'paid'
      and e.ends_at > now() - interval '2 days'
      and not exists (select 1 from public.payments t where t.entitlement_id = e.id and (t.test_mode or t.review_status = 'revoked'))
      and e.ends_at <= now() + interval '3 days'
  )
  select c.id, c.user_id, u.email::text, c.plan, c.ends_at, c.kind
  from candidates c
  join auth.users u on u.id = c.user_id
  where u.email is not null
    and not exists (
      select 1 from public.renewal_reminders r where r.entitlement_id = c.id and r.kind = c.kind
    )
    and not exists (
      select 1 from public.entitlements later
      where later.user_id = c.user_id
        and later.id <> c.id
        and later.source in ('paid', 'grant')
        and public.plan_rank(later.plan) >= public.plan_rank(c.plan)
        and later.ends_at > c.ends_at
    );
$$;
revoke all on function public.renewal_reminders_due() from public, anon, authenticated;
grant execute on function public.renewal_reminders_due() to service_role;
