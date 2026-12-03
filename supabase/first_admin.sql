-- Run only after the owner has registered and confirmed their email.
-- Replace OWNER_EMAIL_HERE with the exact owner account email.
update public.profiles
set role = 'admin'
where lower(email) = lower('OWNER_EMAIL_HERE');

select id, email, role
from public.profiles
where lower(email) = lower('OWNER_EMAIL_HERE');
