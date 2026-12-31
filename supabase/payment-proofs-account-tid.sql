-- SmartToolz AI: account holder name + TID on payment proofs.
-- Run once in Supabase SQL Editor. The site already works without this
-- (values are kept in ai_detail); after running it, they save in their own columns.
alter table public.payment_proofs
  add column if not exists account_name text,
  add column if not exists tid text;
