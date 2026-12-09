# Initial project-owner setup

The project-owner identity is environment-specific and must not be hard-coded in a migration.

After the initial owner account exists in `public.profiles`, provision the singleton row once using that account's profile UUID:

```sql
insert into public.project_governance (singleton, owner_profile_id)
values (true, '<PROJECT_OWNER_PROFILE_UUID>')
on conflict (singleton) do nothing;
```

The designated owner account can then use the owner dashboard to promote or demote platform administrators. The owner cannot change their own role through that workflow. Do not replace an existing singleton owner row as part of routine deployment.
