-- The review RPC returns answer keys and must never be callable by anonymous users.
revoke execute on function public.get_assessment_attempt_review(uuid) from anon, public;
grant execute on function public.get_assessment_attempt_review(uuid) to authenticated;
