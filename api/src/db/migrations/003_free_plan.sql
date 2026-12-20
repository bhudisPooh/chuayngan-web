-- Free plan: opens without payment, host sees the first 10 transfer names.
alter table events drop constraint if exists events_plan_check;
alter table events add constraint events_plan_check check (plan in ('free', 'basic', 'standard', 'premium'));
