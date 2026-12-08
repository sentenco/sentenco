-- Class Ledger: the owner's private salary tracker (/library/class-ledger).
-- One row per saved item: 'rates', 'shift:YYYY-MM-DD', 'payslip:YYYY-MM-first|second'.
-- Only the owner account can read or write, and only their own rows.
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists class_ledger (
  owner_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, key)
);

alter table class_ledger enable row level security;

drop policy if exists "class_ledger_owner_all" on class_ledger;
create policy "class_ledger_owner_all" on class_ledger for all
  using (owner_id = auth.uid() and lower(auth.jwt() ->> 'email') = 'caldrin1999@gmail.com')
  with check (owner_id = auth.uid() and lower(auth.jwt() ->> 'email') = 'caldrin1999@gmail.com');
