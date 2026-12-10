-- Enable Postgres Changes for the workspace synchronization channels.
-- Row Level Security remains enabled and continues to decide which rows
-- each authenticated subscriber is allowed to receive.
ALTER PUBLICATION supabase_realtime
  ADD TABLE public.students, public.placement_drives, public.applications, public.notifications;
