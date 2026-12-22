-- Run once in Supabase SQL Editor, after your other SQL files.
alter table profiles add column if not exists bio text check (char_length(bio) <= 160);
alter table profiles add column if not exists avatar text check (avatar like 'data:image/jpeg;base64,%' and char_length(avatar) < 30000);
grant update (bio, avatar) on profiles to authenticated;
create policy p_edit on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant delete on posts, comments, messages, group_messages to authenticated;
create policy own_del on posts for delete to authenticated using (author = auth.uid());
create policy own_del on comments for delete to authenticated using (author = auth.uid());
create policy own_del on messages for delete to authenticated using (sender = auth.uid());
create policy own_del on group_messages for delete to authenticated using (sender = auth.uid());

create table blocks (
  blocker uuid not null default auth.uid() references profiles on delete cascade,
  blocked uuid not null references profiles on delete cascade,
  primary key (blocker, blocked)
);
alter table blocks enable row level security;
grant select, insert, delete on blocks to authenticated;
create policy own on blocks to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());
create function is_blocked(x uuid, y uuid) returns boolean language sql security definer set search_path = public as
$$ select exists (select 1 from blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x)) $$;
create policy not_blocked on friendships as restrictive for insert to authenticated with check (not is_blocked(requester, addressee));

create function add_member(gid groups.id%type, friend uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from group_members where group_id = gid and user_id = auth.uid()) then raise exception 'You are not in this group'; end if;
  if not exists (select 1 from friendships where accepted and ((requester = auth.uid() and addressee = friend) or (addressee = auth.uid() and requester = friend))) then raise exception 'Add them as a friend first'; end if;
  insert into group_members (group_id, user_id) values (gid, friend);
end $$;
