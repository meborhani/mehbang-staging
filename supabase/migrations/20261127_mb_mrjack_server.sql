-- Server-authoritative 1v1 Mr Jack rooms. Roles and Jack identity are assigned and retained server-side.
create table if not exists mb_mrjack(
 code text primary key,status text not null default 'wait',ver int not null default 0,n int not null default 2,
 host bigint not null,st jsonb,views jsonb,created timestamptz not null default now(),upd timestamptz not null default now(),closed timestamptz,why text);
create table if not exists mb_mrjack_seat(
 code text not null references mb_mrjack(code) on delete cascade,seat int not null,account bigint not null,
 name text not null default '',av int not null default -1,seen timestamptz not null default now(),gone boolean not null default false,
 primary key(code,seat),unique(code,account));
create index if not exists mb_mrjack_status on mb_mrjack(status);
create index if not exists mb_mrjack_seat_acc on mb_mrjack_seat(account);
alter table mb_mrjack enable row level security;
alter table mb_mrjack_seat enable row level security;

create or replace function mrjack_expire(p_code text) returns void language plpgsql security definer set search_path to 'public','extensions' as $$
declare r mb_mrjack;
begin
 select * into r from mb_mrjack where code=p_code;
 if not found then return; end if;
 if r.status='wait' and r.upd<now()-interval '3 minutes' then update mb_mrjack set status='closed',closed=now(),why='expired',upd=now(),ver=ver+1 where code=p_code and status='wait';
 elsif r.status in ('play','done') and r.upd<now()-interval '48 hours' then update mb_mrjack set status='closed',closed=now(),why='expired',upd=now(),ver=ver+1 where code=p_code and status in ('play','done'); end if;
end $$;

create or replace function mrjack_create(p_token text,p_name text,p_av int) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare a bigint:=mb__session(p_token);c text;i int:=0;ex text;
begin
 if a is null then return jsonb_build_object('ok',false,'why','login'); end if;
 for ex in select s.code from mb_mrjack_seat s join mb_mrjack r on r.code=s.code where s.account=a and r.status in ('wait','play') loop perform mrjack_expire(ex); end loop;
 select s.code into ex from mb_mrjack_seat s join mb_mrjack r on r.code=s.code where s.account=a and r.status in ('wait','play') and not s.gone limit 1;
 if ex is not null then return jsonb_build_object('ok',true,'code',ex,'rejoin',true); end if;
 loop c:=lpad((floor(random()*100000))::int::text,5,'0');i:=i+1;exit when not exists(select 1 from mb_mrjack where code=c and status in ('wait','play')) or i>50;end loop;
 insert into mb_mrjack(code,n,host) values(c,2,a) on conflict(code) do update set status='wait',ver=0,n=2,host=excluded.host,st=null,views=null,created=now(),upd=now(),closed=null,why=null;
 insert into mb_mrjack_seat(code,seat,account,name,av) values(c,0,a,left(coalesce(nullif(p_name,''),'میزبان'),24),coalesce(p_av,-1)) on conflict(code,seat) do update set account=excluded.account,name=excluded.name,av=excluded.av,seen=now(),gone=false;
 return jsonb_build_object('ok',true,'code',c,'seat',0);
end $$;

create or replace function mrjack_join(p_token text,p_code text,p_name text,p_av int) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare a bigint:=mb__session(p_token);r mb_mrjack;sx int;other text;nm text:=left(coalesce(nullif(p_name,''),'مهمان'),24);
begin
 if a is null then return jsonb_build_object('ok',false,'why','login');end if;
 if p_code is null or p_code !~ '^[0-9]{5}$' then return jsonb_build_object('ok',false,'why','کد اتاق درست نیست');end if;
 perform mrjack_expire(p_code);select * into r from mb_mrjack where code=p_code for update;
 if not found or r.status in ('closed','done') then return jsonb_build_object('ok',false,'why','اتاق بسته شده یا وجود ندارد');end if;
 select s.code into other from mb_mrjack_seat s join mb_mrjack x on x.code=s.code where s.account=a and s.code<>p_code and not s.gone and x.status in ('wait','play') limit 1;
 if other is not null then return jsonb_build_object('ok',false,'why','در اتاق بازی دیگری هستی');end if;
 select seat into sx from mb_mrjack_seat where code=p_code and account=a;
 if sx is not null then update mb_mrjack_seat set seen=now(),gone=false,name=case when r.status='wait' then nm else name end,av=coalesce(p_av,av) where code=p_code and seat=sx;return jsonb_build_object('ok',true,'seat',sx,'rejoin',true);end if;
 if r.status<>'wait' then return jsonb_build_object('ok',false,'why','بازی شروع شده است');end if;
 select g into sx from generate_series(0,1) g where not exists(select 1 from mb_mrjack_seat where code=p_code and seat=g and not gone) order by g limit 1;
 if sx is null then return jsonb_build_object('ok',false,'why','اتاق دو نفره پر است');end if;
 insert into mb_mrjack_seat(code,seat,account,name,av) values(p_code,sx,a,nm,coalesce(p_av,-1));
 update mb_mrjack set upd=now(),ver=ver+1 where code=p_code;
 return jsonb_build_object('ok',true,'seat',sx,'rejoin',false);
end $$;

create or replace function mrjack_leave(p_token text,p_code text) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare a bigint:=mb__session(p_token);r mb_mrjack;
begin
 select * into r from mb_mrjack where code=p_code for update;
 if a is null or not found then return jsonb_build_object('ok',false);end if;
 if r.status='wait' then update mb_mrjack_seat set gone=true,seen=now() where code=p_code and account=a;if r.host=a then update mb_mrjack set status='closed',closed=now(),why='host',upd=now(),ver=ver+1 where code=p_code;end if;
 elsif r.status='play' then update mb_mrjack_seat set gone=true where code=p_code and account=a;update mb_mrjack set upd=now() where code=p_code;end if;
 return jsonb_build_object('ok',true);
end $$;

create or replace function mrjack_poll(p_token text,p_code text,p_ver int) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare a bigint:=mb__session(p_token);r mb_mrjack;me int;seats jsonb;
begin
 if a is null then return jsonb_build_object('ok',false,'why','login');end if;
 perform mrjack_expire(p_code);select * into r from mb_mrjack where code=p_code;
 if not found then return jsonb_build_object('ok',false,'why','closed');end if;
 select seat into me from mb_mrjack_seat where code=p_code and account=a;
 if me is null then return jsonb_build_object('ok',false,'why','not seated');end if;
 if r.status in ('wait','play') then update mb_mrjack_seat set seen=now(),gone=false where code=p_code and seat=me;end if;
 select coalesce(jsonb_agg(jsonb_build_object('seat',seat,'name',name,'av',av,'on',seen>now()-interval '6 seconds','gone',gone) order by seat),'[]'::jsonb) into seats from mb_mrjack_seat where code=p_code;
 return jsonb_build_object('ok',true,'status',r.status,'ver',r.ver,'n',2,'you',me,'host',r.host=a,'seats',seats,'why',r.why,'now',(extract(epoch from clock_timestamp())*1000)::bigint,'view',r.views -> (me::text));
end $$;

create or replace function mrjack_ctx(p_token text,p_code text) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare a bigint:=mb__session(p_token);r mb_mrjack;me int;ss jsonb;
begin
 if a is null then return jsonb_build_object('ok',false,'why','login');end if;
 select * into r from mb_mrjack where code=p_code;
 if not found then return jsonb_build_object('ok',false,'why','closed');end if;
 select seat into me from mb_mrjack_seat where code=p_code and account=a and not gone;
 if me is null then return jsonb_build_object('ok',false,'why','not seated');end if;
 select coalesce(jsonb_agg(jsonb_build_object('seat',seat,'name',name,'av',av,'age',greatest(0,extract(epoch from now()-seen)*1000)::bigint,'gone',gone) order by seat),'[]'::jsonb) into ss from mb_mrjack_seat where code=p_code;
 return jsonb_build_object('ok',true,'status',r.status,'ver',r.ver,'n',2,'host',r.host=a,'seat',me,'seats',ss,'st',r.st);
end $$;

create or replace function mrjack_save(p_code text,p_ver int,p_st jsonb,p_views jsonb,p_status text) returns boolean language plpgsql security definer set search_path to 'public','extensions' as $$
declare k int;
begin update mb_mrjack set st=p_st,views=p_views,status=p_status,ver=ver+1,upd=now() where code=p_code and ver=p_ver and status in ('wait','play');get diagnostics k=row_count;return k=1;end $$;

create or replace function mrjack_done(p_code text,p_res jsonb) returns void language plpgsql security definer set search_path to 'public','extensions' as $$
declare r mb_mrjack;e jsonb;s record;ops jsonb;nm text;f bigint;won boolean;
begin
 select * into r from mb_mrjack where code=p_code for update;if not found or r.status not in ('play','done') or r.closed is not null then return;end if;
 update mb_mrjack set status='done',closed=now(),why='done',upd=now(),ver=ver+1 where code=p_code;
 for e in select * from jsonb_array_elements(p_res) loop
  select * into s from mb_mrjack_seat where code=p_code and seat=(e->>'seat')::int;if not found then continue;end if;
  select coalesce(jsonb_agg(name order by seat),'[]'::jsonb) into ops from mb_mrjack_seat where code=p_code and seat<>s.seat;
  perform jz__hist(s.account,jsonb_build_object('s',s.seat,'g','مستر جک لندن','r',e->>'r','n',2,'o',1,'ops',ops,'rp',e->'rp'));
  won:=(e->>'r')='w';insert into mb_games(account,game,win,pts,online) values(s.account,'mrjack',won,greatest(0,least(coalesce((e->>'pts')::int,0),30)),true);
  select username into nm from accounts where id=s.account;
  for f in select mb__fids(s.account) loop insert into mb_ntf(account,msg) values(f,nm||' در مستر جک لندن'||(case when won then ' برد 🏆' else ' بازی کرد' end));end loop;
 end loop;
end $$;

revoke all on function mrjack_ctx(text,text),mrjack_save(text,int,jsonb,jsonb,text),mrjack_done(text,jsonb),mrjack_expire(text) from public,anon,authenticated;
grant execute on function mrjack_ctx(text,text),mrjack_save(text,int,jsonb,jsonb,text),mrjack_done(text,jsonb),mrjack_expire(text) to service_role;
grant execute on function mrjack_create(text,text,int),mrjack_join(text,text,text,int),mrjack_leave(text,text),mrjack_poll(text,text,int) to anon,authenticated;
