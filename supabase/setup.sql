-- EcoleDigitale : installation complète. Supabase > SQL Editor > New query > coller tout > Run.
-- Rejouable sans risque (instructions idempotentes). Aucune donnée n'est supprimée.
-- À exécuter dans Supabase > SQL Editor
create table if not exists public.progress(user_id uuid not null default auth.uid() references auth.users on delete cascade,resource_id text,done boolean default true,updated_at timestamptz default now(),primary key(user_id,resource_id));
create table if not exists public.messages(id bigserial primary key,name text not null check(char_length(name) between 1 and 100),email text not null check(char_length(email) between 5 and 200),message text not null check(char_length(message) between 2 and 3000),created_at timestamptz default now());
create table if not exists public.newsletter(id bigserial primary key,email text unique not null check(char_length(email) between 5 and 200 and email like '%_@_%.__%'),created_at timestamptz default now());
alter table public.progress enable row level security;alter table public.messages enable row level security;alter table public.newsletter enable row level security;
drop policy if exists "progress: chacun la sienne" on public.progress;
create policy "progress: chacun la sienne" on public.progress for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "messages: insertion publique" on public.messages;
create policy "messages: insertion publique" on public.messages for insert with check(true);
drop policy if exists "newsletter: insertion publique" on public.newsletter;
create policy "newsletter: insertion publique" on public.newsletter for insert with check(true);
-- Lecture de messages/newsletter : uniquement depuis le tableau de bord Supabase (aucune policy select = privé).

-- ===== Forum =====
create table if not exists public.topics(id bigserial primary key,course_id text default 'general',title text not null check(char_length(title) between 5 and 150),body text not null check(char_length(body) between 5 and 5000),user_id uuid not null default auth.uid() references auth.users on delete cascade,author_name text,solved boolean default false,created_at timestamptz default now());
create table if not exists public.replies(id bigserial primary key,topic_id bigint not null references public.topics on delete cascade,body text not null check(char_length(body) between 2 and 5000),user_id uuid not null default auth.uid() references auth.users on delete cascade,author_name text,is_answer boolean default false,created_at timestamptz default now());
alter table public.topics enable row level security;alter table public.replies enable row level security;
drop policy if exists "topics: lecture publique" on public.topics;
create policy "topics: lecture publique" on public.topics for select using(true);
drop policy if exists "topics: auteur crée" on public.topics;
create policy "topics: auteur crée" on public.topics for insert with check(auth.uid()=user_id);
drop policy if exists "topics: auteur modifie" on public.topics;
create policy "topics: auteur modifie" on public.topics for update using(auth.uid()=user_id);
drop policy if exists "topics: auteur supprime" on public.topics;
create policy "topics: auteur supprime" on public.topics for delete using(auth.uid()=user_id);
drop policy if exists "replies: lecture publique" on public.replies;
create policy "replies: lecture publique" on public.replies for select using(true);
drop policy if exists "replies: auteur crée" on public.replies;
create policy "replies: auteur crée" on public.replies for insert with check(auth.uid()=user_id);
drop policy if exists "replies: auteur supprime" on public.replies;
create policy "replies: auteur supprime" on public.replies for delete using(auth.uid()=user_id);
drop policy if exists "replies: l'auteur du sujet choisit la meilleure" on public.replies;
create policy "replies: l'auteur du sujet choisit la meilleure" on public.replies for update using(exists(select 1 from public.topics t where t.id=topic_id and t.user_id=auth.uid()));

-- ===== Bibliothèque (livres payants) =====
create table if not exists public.purchases(user_id uuid references auth.users on delete cascade,book_id text,created_at timestamptz default now(),primary key(user_id,book_id));
alter table public.purchases enable row level security;
drop policy if exists "achats: chacun voit les siens" on public.purchases;
create policy "achats: chacun voit les siens" on public.purchases for select using(auth.uid()=user_id);
create table if not exists public.purchase_requests(id bigserial primary key,user_id uuid not null default auth.uid() references auth.users on delete cascade,book_id text not null,wave_txn text not null check(char_length(wave_txn) between 4 and 60),email text not null check(char_length(email) between 5 and 200),amount int,promo boolean default false,author_name text,status text not null default 'pending' check(status in ('pending','approved','rejected')),created_at timestamptz default now());
alter table public.purchase_requests enable row level security;
drop policy if exists "demandes: chacun crée la sienne" on public.purchase_requests;
create policy "demandes: chacun crée la sienne" on public.purchase_requests for insert with check(auth.uid()=user_id and status='pending');
drop policy if exists "demandes: chacun voit les siennes" on public.purchase_requests;
create policy "demandes: chacun voit les siennes" on public.purchase_requests for select using(auth.uid()=user_id);
-- Validation (SQL Editor uniquement) : après avoir vérifié le paiement dans Wave Business -> select approve_request(ID_DE_LA_DEMANDE);
create or replace function public.approve_request(rid bigint) returns void language sql security definer set search_path=public as $$
 with r as (update purchase_requests set status='approved' where id=rid returning user_id,book_id)
 insert into purchases(user_id,book_id) select user_id,book_id from r on conflict do nothing; $$;
revoke execute on function public.approve_request(bigint) from public,anon,authenticated;
insert into storage.buckets(id,name,public) values('books','books',false) on conflict do nothing;
drop policy if exists "livres: lecture si acheté" on storage.objects;
create policy "livres: lecture si acheté" on storage.objects for select using(bucket_id='books' and exists(select 1 from public.purchases p where p.user_id=auth.uid() and p.book_id||'.pdf'=storage.objects.name));


create unique index if not exists purchase_requests_one_pending on public.purchase_requests(user_id,book_id) where status='pending';
-- Les auteurs ne peuvent modifier que ces colonnes (pas le texte des messages, pas l'auteur)
revoke update on public.replies from authenticated,anon;grant update(is_answer) on public.replies to authenticated;
revoke update on public.topics from authenticated,anon;grant update(solved) on public.topics to authenticated;
create index if not exists topics_created on public.topics(created_at desc);
create index if not exists replies_topic on public.replies(topic_id);

-- ===== Profils, XP, exercices, classement =====
create table if not exists public.profiles(id uuid primary key references auth.users on delete cascade,name text not null default 'Étudiant' check(char_length(name) between 1 and 60),bio text default '' check(char_length(bio)<=160),avatar text default 'c0',xp int not null default 0,streak int not null default 0,best_streak int not null default 0,last_day date,created_at timestamptz default now());
alter table public.profiles enable row level security;
drop policy if exists "profils publics" on public.profiles;
create policy "profils publics" on public.profiles for select using(true);
drop policy if exists "profil: modifier le sien" on public.profiles;
create policy "profil: modifier le sien" on public.profiles for update using(auth.uid()=id);
revoke update on public.profiles from authenticated,anon;grant update(name,bio,avatar) on public.profiles to authenticated;
create table if not exists public.activity(id bigserial primary key,user_id uuid not null references auth.users on delete cascade,kind text not null,ref text not null,xp int not null,created_at timestamptz default now(),unique(user_id,kind,ref));
alter table public.activity enable row level security;
drop policy if exists "activité: la mienne" on public.activity;
create policy "activité: la mienne" on public.activity for select using(auth.uid()=user_id);
create or replace function public.new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,name) values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'full_name',''),split_part(new.email,'@',1)),60)) on conflict do nothing;return new;end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_user();
insert into public.profiles(id,name) select id,split_part(email,'@',1) from auth.users on conflict do nothing;
create or replace function public._award(u uuid,k text,r text,x int) returns int language plpgsql security definer set search_path=public as $$
declare n int;d date;s int;begin
 insert into activity(user_id,kind,ref,xp) values(u,k,r,x) on conflict do nothing;get diagnostics n=row_count;if n=0 then return 0;end if;
 select last_day,streak into d,s from profiles where id=u;
 update profiles set xp=xp+x,streak=case when d=current_date then streak when d=current_date-1 then streak+1 else 1 end,last_day=current_date,best_streak=greatest(best_streak,case when d=current_date then streak when d=current_date-1 then streak+1 else 1 end) where id=u;return x;end $$;
revoke execute on function public._award(uuid,text,text,int) from public,anon,authenticated;
create or replace function public.award(p_kind text,p_ref text) returns int language plpgsql security definer set search_path=public as $$ begin
 if auth.uid() is null then return 0;end if;
 if p_kind='daily' then return _award(auth.uid(),'daily',current_date::text,2);
 elsif p_kind='challenge' then return _award(auth.uid(),'challenge',current_date::text,10);
 elsif p_kind='doc' and (select count(*) from activity where user_id=auth.uid() and kind='doc' and created_at>now()-interval '1 day')<15 then return _award(auth.uid(),'doc',left(p_ref,80),10);
 end if;return 0;end $$;
grant execute on function public.award(text,text) to authenticated;
create or replace function public.forum_xp() returns trigger language plpgsql security definer set search_path=public as $$ begin
 if tg_table_name='topics' then perform _award(new.user_id,'question',new.id::text,3);
 elsif tg_op='INSERT' then if (select count(*) from activity where user_id=new.user_id and kind='reply' and created_at>now()-interval '1 day')<10 then perform _award(new.user_id,'reply',new.id::text,5);end if;
 elsif new.is_answer and not old.is_answer and new.user_id<>(select user_id from topics where id=new.topic_id) and (select count(*) from activity where user_id=new.user_id and kind='best' and created_at>now()-interval '1 day')<3 then perform _award(new.user_id,'best',new.id::text,15);end if;return new;end $$;
create trigger t_xp after insert on public.topics for each row execute function public.forum_xp();
create trigger r_xp after insert or update on public.replies for each row execute function public.forum_xp();
create table if not exists public.questions(id bigserial primary key,course_id text not null,q text not null,choices jsonb not null,answer int not null,explain text default '');
alter table public.questions enable row level security; -- aucune policy : les réponses restent invisibles pour les navigateurs
create or replace function public.get_quiz(p_course text,p_n int default 5) returns table(id bigint,course_id text,q text,choices jsonb) language sql security definer set search_path=public as $$ select x.id,x.course_id,x.q,x.choices from questions x where coalesce(p_course,'')='' or x.course_id=p_course order by random() limit least(p_n,20) $$;
create or replace function public.check_answer(p_id bigint,p_choice int) returns table(correct boolean,answer int,explain text,xp int) language plpgsql security definer set search_path=public as $$ declare a int;e text;g int:=0;begin
 select x.answer,x.explain into a,e from questions x where x.id=p_id;
 if a=p_choice and auth.uid() is not null and (select count(*) from activity where user_id=auth.uid() and kind='quiz' and created_at>now()-interval '1 day')<20 then g:=_award(auth.uid(),'quiz',p_id::text,10);end if;
 return query select a=p_choice,a,e,g;end $$;
create or replace function public.user_stats(p_user uuid) returns json language sql security definer set search_path=public as $$ select coalesce(json_object_agg(kind,n),'{}'::json) from (select kind,count(*) n from activity where user_id=p_user group by kind) t $$;
create or replace function public.top_week() returns table(id uuid,name text,avatar text,xp bigint) language sql security definer set search_path=public as $$ select p.id,p.name,p.avatar,sum(a.xp)::bigint from activity a join profiles p on p.id=a.user_id where a.created_at>now()-interval '7 days' group by p.id order by 4 desc limit 20 $$;
grant execute on function public.get_quiz(text,int),public.check_answer(bigint,int),public.user_stats(uuid),public.top_week() to anon,authenticated;
alter table public.profiles alter column avatar set default 'c0';
create index if not exists activity_user_time on public.activity(user_id,created_at);
create unique index if not exists questions_uq on public.questions(course_id,q);
-- Questions d'exemple (remplacez-les par les vôtres : course_id = id du cours dans catalog.json)
insert into public.questions(course_id,q,choices,answer,explain) values
('html','Quelle balise crée un lien hypertexte ?','["<link>", "<a>", "<href>", "<url>"]'::jsonb,1,'La balise <a> avec l’attribut href crée un lien.'),
('html','Quelle balise définit le titre principal du contenu d’une page ?','["<title>", "<head>", "<h1>", "<header>"]'::jsonb,2,'<h1> est le titre de niveau 1 ; <title> n’apparaît que dans l’onglet.'),
('js','Quel mot-clé déclare une variable modifiable en JavaScript moderne ?','["let", "const", "fixed", "static"]'::jsonb,0,'let déclare une variable réassignable ; const une constante.'),
('js','Que renvoie typeof 42 ?','["\"string\"", "\"number\"", "\"int\"", "\"object\""]'::jsonb,1,'Les nombres ont le type "number".'),
('algo','Quelle structure répète des instructions tant qu’une condition est vraie ?','["if", "switch", "while", "return"]'::jsonb,2,'while répète tant que la condition reste vraie.'),
('reseau','Quel protocole attribue automatiquement une adresse IP aux machines ?','["DNS", "DHCP", "HTTP", "FTP"]'::jsonb,1,'DHCP distribue les adresses IP du réseau.'),
('web','Que signifie CSS ?','["Computer Style Sheets", "Cascading Style Sheets", "Creative Style System", "Colorful Style Sheets"]'::jsonb,1,'CSS = Cascading Style Sheets.'),
('math','Combien vaut 2 puissance 5 ?','["10", "16", "25", "32"]'::jsonb,3,'2×2×2×2×2 = 32.')
on conflict do nothing;

-- ===== Gestion sans panneau admin : changer `status` dans le Table Editor suffit =====
-- approved = livre débloqué pour l'étudiant ; rejected / pending = accès retiré s'il avait été accordé.
create or replace function public.on_request_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status='approved' and old.status is distinct from 'approved' then
  insert into purchases(user_id,book_id) values(new.user_id,new.book_id) on conflict do nothing;
 elsif old.status='approved' and new.status<>'approved' then
  delete from purchases where user_id=new.user_id and book_id=new.book_id;
 end if;
 return new;
end $$;
drop trigger if exists t_request_status on public.purchase_requests;
create trigger t_request_status after update of status on public.purchase_requests for each row execute function public.on_request_status();

-- ===== Administration =====
create table if not exists public.admins(user_id uuid primary key references auth.users on delete cascade,created_at timestamptz default now());
alter table public.admins enable row level security;
drop policy if exists "admins: voir sa ligne" on public.admins;
create policy "admins: voir sa ligne" on public.admins for select using(auth.uid()=user_id);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.admins where user_id=auth.uid()) $$;
grant execute on function public.is_admin() to anon,authenticated;
create table if not exists public.admin_log(id bigserial primary key,admin_id uuid,action text not null,detail text,created_at timestamptz default now());
alter table public.admin_log enable row level security;
drop policy if exists "journal: admin lit" on public.admin_log;
create policy "journal: admin lit" on public.admin_log for select using(public.is_admin());
create table if not exists public.books(id text primary key check(id ~ '^[a-z0-9-]{2,60}$'),title text not null check(char_length(title) between 2 and 200),author text default '',category text default '',description text default '' check(char_length(description)<=1000),price int not null default 0 check(price>=0),price_promo int check(price_promo>0),promo_level int default 4,file text,cover text,preview text,published boolean not null default true,created_at timestamptz default now());
alter table public.books enable row level security;
drop policy if exists "livres: lecture publique" on public.books;
create policy "livres: lecture publique" on public.books for select using(published or public.is_admin());
drop policy if exists "livres: admin écrit" on public.books;
create policy "livres: admin écrit" on public.books for all using(public.is_admin()) with check(public.is_admin());
alter table public.messages add column if not exists handled boolean not null default false;
revoke update on public.messages from authenticated,anon;grant update(handled) on public.messages to authenticated;
drop policy if exists "messages: admin lit" on public.messages;
create policy "messages: admin lit" on public.messages for select using(public.is_admin());
drop policy if exists "messages: admin modifie" on public.messages;
create policy "messages: admin modifie" on public.messages for update using(public.is_admin());
drop policy if exists "messages: admin supprime" on public.messages;
create policy "messages: admin supprime" on public.messages for delete using(public.is_admin());
drop policy if exists "newsletter: admin lit" on public.newsletter;
create policy "newsletter: admin lit" on public.newsletter for select using(public.is_admin());
drop policy if exists "newsletter: admin supprime" on public.newsletter;
create policy "newsletter: admin supprime" on public.newsletter for delete using(public.is_admin());
drop policy if exists "topics: admin supprime" on public.topics;
create policy "topics: admin supprime" on public.topics for delete using(public.is_admin());
drop policy if exists "replies: admin supprime" on public.replies;
create policy "replies: admin supprime" on public.replies for delete using(public.is_admin());
drop policy if exists "questions: admin gère" on public.questions;
create policy "questions: admin gère" on public.questions for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "demandes: admin lit" on public.purchase_requests;
create policy "demandes: admin lit" on public.purchase_requests for select using(public.is_admin());
insert into storage.buckets(id,name,public) values('library','library',true) on conflict (id) do update set public=true;
drop policy if exists "stockage: admin gère" on storage.objects;
create policy "stockage: admin gère" on storage.objects for all using(bucket_id in ('library','books') and public.is_admin()) with check(bucket_id in ('library','books') and public.is_admin());
create or replace function public.admin_stats() returns json language sql stable security definer set search_path=public as $$ select case when public.is_admin() then json_build_object('users',(select count(*) from auth.users),'users7',(select count(*) from auth.users where created_at>now()-interval '7 days'),'active7',(select count(distinct user_id) from public.activity where created_at>now()-interval '7 days'),'xp_week',(select coalesce(sum(xp),0) from public.activity where created_at>now()-interval '7 days'),'pending',(select count(*) from public.purchase_requests where status='pending'),'sales',(select count(*) from public.purchases),'topics',(select count(*) from public.topics),'unanswered',(select count(*) from public.topics t where not exists(select 1 from public.replies r where r.topic_id=t.id)),'messages',(select count(*) from public.messages where not handled),'newsletter',(select count(*) from public.newsletter)) end $$;
create or replace function public.admin_requests(p_status text) returns table(id bigint,email text,name text,book_id text,amount int,promo boolean,wave_txn text,status text,created_at timestamptz) language sql stable security definer set search_path=public as $$ select r.id,u.email::text,r.author_name,r.book_id,r.amount,coalesce(r.promo,false),r.wave_txn,r.status,r.created_at from public.purchase_requests r join auth.users u on u.id=r.user_id where public.is_admin() and r.status=p_status order by r.id desc limit 200 $$;
create or replace function public.admin_decide(p_id bigint,p_ok boolean) returns void language sql security definer set search_path=public as $$
 with up as (update public.purchase_requests set status=case when p_ok then 'approved' else 'rejected' end where id=p_id and status='pending' and public.is_admin() returning id,user_id,book_id),
 lg as (insert into public.admin_log(admin_id,action,detail) select auth.uid(),case when p_ok then 'paiement validé' else 'paiement refusé' end,'demande '||id||' · '||book_id from up)
 insert into public.purchases(user_id,book_id) select user_id,book_id from up where p_ok on conflict do nothing $$;
create or replace function public.admin_grant(p_email text,p_book text) returns boolean language sql security definer set search_path=public as $$
 with u as (select id from auth.users where lower(email)=lower(p_email) and public.is_admin()),
 i as (insert into public.purchases(user_id,book_id) select id,p_book from u on conflict do nothing returning 1),
 lg as (insert into public.admin_log(admin_id,action,detail) select auth.uid(),'accès accordé',p_email||' · '||p_book from u)
 select exists(select 1 from u) $$;
create or replace function public.admin_users() returns table(id uuid,email text,name text,xp int,created_at timestamptz,last_sign_in_at timestamptz) language sql stable security definer set search_path=public as $$ select p.id,u.email::text,p.name,p.xp,u.created_at,u.last_sign_in_at from public.profiles p join auth.users u on u.id=p.id where public.is_admin() order by u.created_at desc limit 500 $$;
revoke execute on function public.admin_stats(),public.admin_requests(text),public.admin_decide(bigint,boolean),public.admin_grant(text,text),public.admin_users() from public,anon;
grant execute on function public.admin_stats(),public.admin_requests(text),public.admin_decide(bigint,boolean),public.admin_grant(text,text),public.admin_users() to authenticated;
-- Premier administrateur (à exécuter UNE fois, avec votre email) :
-- insert into public.admins(user_id) select id from auth.users where email='VOTRE_EMAIL';

-- ===== Durcissement sécurité =====
-- Droits minimaux : la barrière principale reste le RLS, ceci est une seconde ligne de défense.
revoke all on public.admins from anon,authenticated;grant select on public.admins to authenticated;
revoke insert,update,delete,truncate on public.purchases,public.activity,public.admin_log from anon,authenticated;
revoke update,delete,truncate on public.purchase_requests from anon,authenticated;
revoke insert,update,delete,truncate on public.profiles,public.topics,public.replies,public.progress,public.purchase_requests,public.books from anon;
revoke all on public.questions from anon;
alter table public.profiles drop constraint if exists profiles_avatar_len;
alter table public.profiles add constraint profiles_avatar_len check(char_length(avatar)<=16);
-- Un numéro de transaction Wave ne peut servir qu'une fois (sauf demande refusée)
create unique index if not exists purchase_requests_txn on public.purchase_requests(upper(wave_txn)) where status<>'rejected';
-- Le nom d'auteur vient du profil, pas du navigateur (empêche l'usurpation)
create or replace function public.set_author() returns trigger language plpgsql security definer set search_path=public as $$ begin new.author_name:=(select name from public.profiles where id=new.user_id);return new;end $$;
drop trigger if exists a_topics on public.topics;create trigger a_topics before insert on public.topics for each row execute function public.set_author();
drop trigger if exists a_replies on public.replies;create trigger a_replies before insert on public.replies for each row execute function public.set_author();
drop trigger if exists a_requests on public.purchase_requests;create trigger a_requests before insert on public.purchase_requests for each row execute function public.set_author();
-- Anti-spam : plafonds d'envois (global pour les formulaires publics, par utilisateur pour le reste)
create or replace function public.rate_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare n int;q text;begin
 q:=format('select count(*) from public.%I where created_at>now()-%L::interval',tg_table_name,tg_argv[2]);
 if tg_argv[0]='user' then q:=q||' and user_id=$1';execute q into n using new.user_id;else execute q into n;end if;
 if n>=tg_argv[1]::int then raise exception 'Trop de requêtes, réessayez plus tard.';end if;return new;end $$;
drop trigger if exists g_messages on public.messages;create trigger g_messages before insert on public.messages for each row execute function public.rate_guard('all','20','1 minute');
drop trigger if exists g_newsletter on public.newsletter;create trigger g_newsletter before insert on public.newsletter for each row execute function public.rate_guard('all','40','1 minute');
drop trigger if exists g_topics on public.topics;create trigger g_topics before insert on public.topics for each row execute function public.rate_guard('user','10','1 hour');
drop trigger if exists g_replies on public.replies;create trigger g_replies before insert on public.replies for each row execute function public.rate_guard('user','40','1 hour');
drop trigger if exists g_requests on public.purchase_requests;create trigger g_requests before insert on public.purchase_requests for each row execute function public.rate_guard('user','10','1 day');

-- ===== Profil étendu : parcours (public) + informations privées =====
alter table public.profiles add column if not exists cursus text,add column if not exists track text,add column if not exists level text,add column if not exists serie text;
alter table public.profiles drop constraint if exists profiles_path_len;
alter table public.profiles add constraint profiles_path_len check(char_length(coalesce(cursus,''))<=20 and char_length(coalesce(track,''))<=30 and char_length(coalesce(level,''))<=20 and char_length(coalesce(serie,''))<=20);
grant update(name,bio,avatar,cursus,track,level,serie) on public.profiles to authenticated;
create table if not exists public.profile_private(id uuid primary key references auth.users on delete cascade,full_name text check(char_length(full_name)<=120),school text check(char_length(school)<=120),city text check(char_length(city)<=80),consent_at timestamptz,updated_at timestamptz default now());
alter table public.profile_private enable row level security;
drop policy if exists "privé: le mien" on public.profile_private;
create policy "privé: le mien" on public.profile_private for all using(auth.uid()=id) with check(auth.uid()=id);
drop policy if exists "privé: admin lit" on public.profile_private;
create policy "privé: admin lit" on public.profile_private for select using(public.is_admin());
revoke all on public.profile_private from anon;
-- À l'inscription, le site transmet le parcours et les infos facultatives : le serveur les range (valeurs tronquées, jamais de rejet)
create or replace function public.new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb:=coalesce(new.raw_user_meta_data,'{}'::jsonb);
begin
 insert into public.profiles(id,name,cursus,track,level,serie) values(new.id,
  left(coalesce(nullif(m->>'display_name',''),nullif(m->>'full_name',''),split_part(new.email,'@',1)),60),
  nullif(left(m->>'cursus',20),''),nullif(left(m->>'track',30),''),nullif(left(m->>'level',20),''),nullif(left(m->>'serie',20),'')) on conflict do nothing;
 insert into public.profile_private(id,full_name,school,city,consent_at) values(new.id,
  nullif(left(m->>'full_name',120),''),nullif(left(m->>'school',120),''),nullif(left(m->>'city',80),''),case when m->>'consent'='1' then now() end) on conflict do nothing;
 return new;end $$;
-- Suppression du compte par l'utilisateur (efface profil, progression, demandes, messages du forum)
create or replace function public.delete_account() returns void language plpgsql security definer set search_path=public as $$ begin
 if auth.uid() is null then raise exception 'non connecté';end if;
 delete from auth.users where id=auth.uid();end $$;
revoke execute on function public.delete_account() from public,anon;grant execute on function public.delete_account() to authenticated;
-- Liste des membres pour l'administration (avec parcours et infos privées)
drop function if exists public.admin_users();
create or replace function public.admin_users() returns table(id uuid,email text,name text,full_name text,cursus text,track text,level text,serie text,school text,city text,xp int,created_at timestamptz,last_sign_in_at timestamptz) language sql stable security definer set search_path=public as $$ select p.id,u.email::text,p.name,pp.full_name,p.cursus,p.track,p.level,p.serie,pp.school,pp.city,p.xp,u.created_at,u.last_sign_in_at from public.profiles p join auth.users u on u.id=p.id left join public.profile_private pp on pp.id=p.id where public.is_admin() order by u.created_at desc limit 500 $$;
revoke execute on function public.admin_users() from public,anon;grant execute on function public.admin_users() to authenticated;
