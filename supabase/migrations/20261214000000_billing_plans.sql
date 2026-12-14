-- Pricing v1: Board / Portfolio / Firm (self-serve) and Scale (invoiced).
-- The webhook stores the plan resolved from the subscription's price, so plan
-- limits keep working even if price ids in the environment change later.
alter table public.billing_customers
  add column if not exists plan text
    check (plan is null or plan in ('board', 'portfolio', 'firm', 'scale')),
  add column if not exists billing_interval text
    check (billing_interval is null or billing_interval in ('month', 'year'));

comment on column public.billing_customers.plan is
  'Plan id from lib/billing/plans.ts. Set by the Stripe webhook; set manually to scale for invoiced customers.';

-- New rows should not claim a subscription before Stripe confirms one.
alter table public.billing_customers alter column status set default 'checkout_started';
