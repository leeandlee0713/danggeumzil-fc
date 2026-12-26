-- DGZ FC only. Run with a project database administrator. No credentials are kept here.
begin;
create schema if not exists dgz_fc;
revoke all on schema dgz_fc from public, anon, authenticated;
grant usage on schema dgz_fc to service_role;

create table if not exists dgz_fc.settings (
  singleton boolean primary key default true check(singleton),
  pin_hash text not null, ops_hash text not null,
  room uuid not null default gen_random_uuid(), inbox_room uuid not null default gen_random_uuid(),
  revision bigint not null default 0
);
create table if not exists dgz_fc.sessions (
  fingerprint text primary key, actor uuid not null, expires timestamptz not null,
  staff_until timestamptz
);
create index if not exists dgz_expiry on dgz_fc.sessions(expires);
create table if not exists dgz_fc.limits (
  bucket text primary key, attempts int not null default 1, until_at timestamptz not null
);
create table if not exists dgz_fc.players (
  id uuid primary key, profile jsonb not null, author uuid not null,
  owner_id uuid unique, version int not null default 1
);
create unique index if not exists dgz_number on dgz_fc.players(((profile->>'number')::int));
create table if not exists dgz_fc.matches (
  id uuid primary key, match_data jsonb not null, author uuid not null, version int not null default 1
);
create table if not exists dgz_fc.votes (
  match_id uuid references dgz_fc.matches(id) on delete cascade,
  actor uuid not null, choice text not null check(choice in ('참석','불참','미정')),
  player_id uuid references dgz_fc.players(id) on delete set null, changed_at timestamptz not null default now(),
  primary key(match_id,actor),unique(match_id,player_id)
);
create index if not exists dgz_vote_actor on dgz_fc.votes(actor);
create index if not exists dgz_vote_player on dgz_fc.votes(player_id);
create table if not exists dgz_fc.applications (
  id uuid primary key, kind text not null check(kind in ('join','friendly')), fields jsonb not null,
  created_at timestamptz not null default now(), status text not null default '신규' check(status in ('신규','확인','처리 완료'))
);
create index if not exists dgz_received on dgz_fc.applications(created_at desc);
-- Media bytes are not part of the realtime snapshot. Return individual images on demand.
create table if not exists dgz_fc.entries (
  id uuid primary key, author uuid not null, content jsonb not null,
  photo text check (length(photo)<=680000), version int not null default 1,
  created_at timestamptz not null default now(),
  check(content->>'kind' in ('글','기사','사진','영상','대회','전술'))
);
alter table dgz_fc.entries enable row level security;
alter table dgz_fc.settings enable row level security;
alter table dgz_fc.sessions enable row level security;
alter table dgz_fc.limits enable row level security;
alter table dgz_fc.players enable row level security;
alter table dgz_fc.matches enable row level security;
alter table dgz_fc.votes enable row level security;
alter table dgz_fc.applications enable row level security;
revoke all on all tables in schema dgz_fc from public,anon,authenticated;
grant select,insert,update,delete on all tables in schema dgz_fc to service_role;

-- The only entry point grants execution solely to the backend role.
create or replace function public.dgz_fc_api(
  op text, payload jsonb, token_hash text, source_id text
) returns jsonb language plpgsql security invoker set search_path = pg_catalog,dgz_fc
as $api$
declare
  s settings%rowtype;
  me uuid;
  profile_id uuid;
  staff boolean;
  item uuid;
  cnt int;
  own uuid;
  merged jsonb;
  r int;
  creator uuid;
  topic text;
  result jsonb;
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  select * into strict s from settings where singleton;
  if op='highlights' then
    return jsonb_build_object('entries',coalesce((select jsonb_agg(row_data) from (
      select content||jsonb_build_object('version',version,'hasImage',photo is not null) as row_data
      from entries where content->>'public'='true' and content->>'kind' in ('기사','사진','영상')
      order by content->>'date' desc,created_at desc limit 3) as top_items),'[]'));
  end if;
  if op in ('apply','login','unlock') then
    delete from limits where until_at < now();
    delete from sessions where expires <= now();
    delete from applications where created_at <= now() - interval '30 days';
    insert into limits as l(bucket,until_at) values(op||source_id,now()+interval '10 minutes')
      on conflict (bucket) do update set attempts=l.attempts+1 returning attempts into cnt;
    if cnt>(case when op='apply' then 6 when op='unlock' then 8 else 16 end) then
      return '{"error":"rate"}';
    end if;
  end if;
  if op='apply' then
    insert into applications(id,kind,fields) values((payload->>'id')::uuid,payload->>'kind',payload->'fields')
      on conflict(id) do nothing;
    return jsonb_build_object('ok',true,'signal',s.inbox_room);
  end if;
  if op='login' then
    if extensions.crypt(payload->>'pin',s.pin_hash) is distinct from s.pin_hash then
      return '{"error":"pin"}';
    end if;
    delete from limits where bucket=op||source_id;
    insert into sessions(fingerprint,actor,expires) values(token_hash,(payload->>'actor')::uuid,now()+interval '30 days');
  end if;
  select actor,coalesce(staff_until>now(),false) into me,staff from sessions where fingerprint=token_hash and expires>now();
  if op='picture' then
    select jsonb_build_object('image',photo) into result from entries
      where id=(payload->>'id')::uuid and (me is not null or (content->>'public'='true' and content->>'kind' in ('기사','사진')));
    return coalesce(result,'{"error":"permission"}'::jsonb);
  end if;
  if me is null then return '{"error":"session"}';end if;
  if op='logout' then
    delete from sessions where fingerprint=token_hash;
    return '{"ok":true}';
  end if;
  if op='unlock' then
    if extensions.crypt(payload->>'password',s.ops_hash) is distinct from s.ops_hash then return '{"error":"password"}';end if;
    update sessions set staff_until=now()+interval '1 hour' where fingerprint=token_hash;
    delete from limits where bucket=op||source_id;
    staff:=true;
  end if;
  if op='lock' then
    update sessions set staff_until=null where fingerprint=token_hash;
    staff:=false;
  end if;
  if op in ('inbox','status','remove') then
    if not staff then return '{"error":"staff"}';end if;
    if op='status' then
      update applications set status=payload->>'status' where id=(payload->>'id')::uuid;
      topic:=s.inbox_room::text;
    elsif op='remove' then
      delete from applications where id=(payload->>'id')::uuid;
      topic:=s.inbox_room::text;
    end if;
    return jsonb_build_object('signal',topic,'requests',coalesce((
      select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'fields',fields,'created',created_at,'status',status)
        order by created_at desc) from applications where created_at>now()-interval '30 days'
    ),'[]'::jsonb));
  end if;

  if op in ('player','match','vote','link','release','delete_match','publish','unpublish') then
    -- Serialize changes for this small club. A vote never replaces a fixture or another vote.
    select * into s from settings where singleton for update;
    item:=nullif(payload->>'id','')::uuid;
    if op in ('publish','unpublish') then
      select author,version,content into creator,r,merged from entries where id=item;
      if found then
        if not staff and (me<>creator or merged->>'public'='true') then return '{"error":"permission"}';end if;
        if r is distinct from (payload->>'version')::int then return '{"error":"conflict"}';end if;
        if op='publish' and merged->>'kind'<>payload->>'kind' then return '{"error":"invalid"}';end if;
      elsif payload ? 'version' or op='unpublish' then return '{"error":"conflict"}';
      end if;
      if op='unpublish' then
        if merged->>'kind'='대회' and exists(select from matches where match_data->>'tournament'=item::text)
        then return '{"error":"inuse"}';end if;
        delete from entries where id=item;
      else
        if payload->>'public'='true' and not staff then return '{"error":"staff"}';end if;
        if payload->>'image'='keep' and not exists(select from entries where id=item and photo is not null)
          then return '{"error":"invalid"}';end if;
        insert into entries as e(id,author,content,photo)
          values(item,me,payload-'version'-'image',nullif(nullif(payload->>'image','keep'),''))
          on conflict(id) do update set content=excluded.content,version=e.version+1,
            photo=case when payload->>'image'='keep' then e.photo else excluded.photo end;
      end if;
    elsif op='player' then
      if exists(select from players where id<>item and (profile->>'number')::int=(payload->>'number')::int)
        then return '{"error":"number"}';end if;
      select version, author, owner_id into r,creator,own from players where id=item;
      if found then
        if not staff and me<>creator and me is distinct from own then return '{"error":"permission"}';end if;
        if r is distinct from (payload->>'version')::int then return '{"error":"conflict"}';end if;
        update players set profile=payload-'version',version=version+1 where id=item;
      else
        if payload ? 'version' then return '{"error":"conflict"}';end if;
        insert into players(id,profile,author) values(item,payload,me);
      end if;
    elsif op='match' then
      if coalesce(payload->>'tournament','')<>'' and not exists(
        select from entries where id=(payload->>'tournament')::uuid and content->>'kind'='대회')
        then return '{"error":"conflict"}';end if;
      select version,author into r,creator from matches where id=item;
      if found then
        if not staff and me<>creator then return '{"error":"permission"}';end if;
        if r is distinct from (payload->>'version')::int then return '{"error":"conflict"}';end if;
        update matches set match_data=payload-'version'-'votes', version=version+1 where id=item;
      else
        if payload ? 'version' then return '{"error":"conflict"}';end if;
        insert into matches(id,match_data,author) values(item,payload-'votes',me);
      end if;
    elsif op='delete_match' then
      if not staff then return '{"error":"staff"}';end if;
      delete from matches where id=item;
    elsif op='link' then
      if item is not null then
        select owner_id into own from players where id=item;
        if not found or (own is not null and own<>me) then return '{"error":"linked"}';end if;
      end if;
      update votes set actor=gen_random_uuid()
        where actor=me and player_id is not null and player_id is distinct from item;
      update players set owner_id=null where owner_id=me;
      update players set owner_id=me where id=item;
      if item is not null then
        -- Attach anonymous device votes without creating a second vote for a transferred player.
        delete from votes v where v.actor=me and v.player_id is null
          and exists(select from votes u where u.match_id=v.match_id and u.player_id=item);
        update votes set player_id=item where actor=me and player_id is null;
      end if;
    elsif op='release' then
      if not staff then return '{"error":"staff"}';end if;
      update votes set actor=gen_random_uuid() where player_id=item;
      update players set owner_id=null where id=item;
    elsif op='vote' then
      if not exists(select from matches where id=item and (match_data->>'date')::date >= today and not match_data?'result')
        then return '{"error":"closed"}';end if;
      select id into profile_id from players where owner_id=me;
      if profile_id is not null then
        delete from votes where match_id=item and player_id=profile_id and actor<>me;
      end if;
      insert into votes(match_id,actor,choice,player_id) values(item,me,payload->>'choice',profile_id)
        on conflict(match_id,actor) do update set choice=excluded.choice,player_id=excluded.player_id,changed_at=now();
    end if;
    update settings set revision=revision+1 where singleton returning * into s;
    topic:=s.room::text;
  elsif op not in ('sync','login','unlock','lock') then
    return '{"error":"invalid"}';
  end if;
  select id into profile_id from players where owner_id=me;
  select coalesce(jsonb_agg(p.profile||jsonb_build_object('version',p.version,'canEdit',
    staff or me=p.author or coalesce(me=p.owner_id,false),'linked',p.owner_id is not null) order by (p.profile->>'number')::int),'[]')
    into merged from players p;
  select coalesce(jsonb_agg(m.match_data||jsonb_build_object(
    'version',m.version,'canEdit',staff or me=m.author,'votes',coalesce((
      select jsonb_object_agg(coalesce(v.player_id::text,'guest-'||substr(encode(sha256(uuid_send(v.actor)||uuid_send(m.id)),'hex'),1,24)),v.choice)
        from votes v where v.match_id=m.id
    ),'{}'::jsonb),'myVote',(
      select choice from votes v where v.match_id=m.id and (case when profile_id is null then v.actor=me and v.player_id is null else v.player_id=profile_id end)
    )
  ) order by m.match_data->>'date'),'[]') into result from matches m;
  return jsonb_build_object('entries',coalesce((select jsonb_agg(e.content || jsonb_build_object(
    'canEdit',staff or (me=e.author and e.content->>'public'='false'),
    'version',e.version,'hasImage',e.photo is not null) order by e.created_at desc) from entries e),'[]'),
    'players',merged,'matches',result,'playerId',profile_id,'room',s.room,
    'staffRoom',case when staff then s.inbox_room else null end,
    'expires',(select staff_until from sessions where fingerprint=token_hash and staff),
    'revision',s.revision,'signal',topic);
end;
$api$;
revoke execute on function public.dgz_fc_api(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.dgz_fc_api(text,jsonb,text,text) to service_role;
notify pgrst,'reload schema';
commit;
