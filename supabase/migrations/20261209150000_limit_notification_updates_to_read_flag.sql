-- Recipients may acknowledge their own notifications, but must not rewrite
-- notification content or redirect notification ownership.
REVOKE UPDATE ON TABLE public.notifications FROM PUBLIC, anon, authenticated;
GRANT UPDATE (read) ON TABLE public.notifications TO authenticated;
