create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$')
);
create table friendships (
  requester uuid not null references profiles on delete cascade,
  addressee uuid not null references profiles on delete cascade,
  accepted boolean not null default false,
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index one_pair on friendships (least(requester, addressee), greatest(requester, addressee));
create table messages (
  id bigint generated always as identity primary key,
  sender uuid not null references profiles on delete cascade,
  recipient uuid not null references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on messages (sender, recipient, id desc);

alter table profiles enable row level security;
alter table friendships enable row level security;
alter table messages enable row level security;

revoke all on profiles, friendships, messages from anon, authenticated;
grant select, insert (id, username) on profiles to authenticated;
grant select, delete, insert (requester, addressee), update (accepted) on friendships to authenticated;
grant select, insert (sender, recipient, body) on messages to authenticated;

create policy p_read on profiles for select to authenticated using (true);
create policy p_add on profiles for insert to authenticated with check (id = auth.uid());

create policy f_read on friendships for select to authenticated using (auth.uid() in (requester, addressee));
create policy f_add on friendships for insert to authenticated with check (requester = auth.uid() and not accepted);
create policy f_accept on friendships for update to authenticated using (addressee = auth.uid()) with check (addressee = auth.uid());
create policy f_remove on friendships for delete to authenticated using (auth.uid() in (requester, addressee));

create policy m_read on messages for select to authenticated using (auth.uid() in (sender, recipient));
create policy m_send on messages for insert to authenticated with check (
  sender = auth.uid() and exists (
    select 1 from friendships f where f.accepted and
    ((f.requester = sender and f.addressee = recipient) or (f.requester = recipient and f.addressee = sender))
  )
);

alter publication supabase_realtime add table messages, friendships;
