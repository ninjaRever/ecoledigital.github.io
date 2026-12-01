-- À exécuter dans Supabase > SQL Editor
create table public.progress(user_id uuid references auth.users on delete cascade default auth.uid(),resource_id text,done boolean default true,updated_at timestamptz default now(),primary key(user_id,resource_id));
create table public.messages(id bigserial primary key,name text not null,email text not null,message text not null,created_at timestamptz default now());
create table public.newsletter(id bigserial primary key,email text unique not null,created_at timestamptz default now());
alter table public.progress enable row level security;alter table public.messages enable row level security;alter table public.newsletter enable row level security;
create policy "progress: chacun la sienne" on public.progress for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy "messages: insertion publique" on public.messages for insert with check(true);
create policy "newsletter: insertion publique" on public.newsletter for insert with check(true);
-- Lecture de messages/newsletter : uniquement depuis le tableau de bord Supabase (aucune policy select = privé).

-- ===== Forum =====
create table public.topics(id bigserial primary key,course_id text default 'general',title text not null check(char_length(title) between 5 and 150),body text not null check(char_length(body) between 5 and 5000),user_id uuid not null default auth.uid() references auth.users on delete cascade,author_name text,solved boolean default false,created_at timestamptz default now());
create table public.replies(id bigserial primary key,topic_id bigint not null references public.topics on delete cascade,body text not null check(char_length(body) between 2 and 5000),user_id uuid not null default auth.uid() references auth.users on delete cascade,author_name text,is_answer boolean default false,created_at timestamptz default now());
alter table public.topics enable row level security;alter table public.replies enable row level security;
create policy "topics: lecture publique" on public.topics for select using(true);
create policy "topics: auteur crée" on public.topics for insert with check(auth.uid()=user_id);
create policy "topics: auteur modifie" on public.topics for update using(auth.uid()=user_id);
create policy "topics: auteur supprime" on public.topics for delete using(auth.uid()=user_id);
create policy "replies: lecture publique" on public.replies for select using(true);
create policy "replies: auteur crée" on public.replies for insert with check(auth.uid()=user_id);
create policy "replies: auteur supprime" on public.replies for delete using(auth.uid()=user_id);
create policy "replies: l'auteur du sujet choisit la meilleure" on public.replies for update using(exists(select 1 from public.topics t where t.id=topic_id and t.user_id=auth.uid()));

-- ===== Bibliothèque (livres payants) =====
create table public.purchases(user_id uuid references auth.users on delete cascade,book_id text,created_at timestamptz default now(),primary key(user_id,book_id));
alter table public.purchases enable row level security;
create policy "achats: chacun voit les siens" on public.purchases for select using(auth.uid()=user_id);
create table public.purchase_requests(id bigserial primary key,user_id uuid not null default auth.uid() references auth.users on delete cascade,book_id text not null,wave_txn text not null,email text not null,author_name text,status text not null default 'pending',created_at timestamptz default now());
alter table public.purchase_requests enable row level security;
create policy "demandes: chacun crée la sienne" on public.purchase_requests for insert with check(auth.uid()=user_id and status='pending');
create policy "demandes: chacun voit les siennes" on public.purchase_requests for select using(auth.uid()=user_id);
-- Validation (SQL Editor uniquement) : après avoir vérifié le paiement dans Wave Business -> select approve_request(ID_DE_LA_DEMANDE);
create or replace function public.approve_request(rid bigint) returns void language sql security definer set search_path=public as $$
 with r as (update purchase_requests set status='approved' where id=rid returning user_id,book_id)
 insert into purchases(user_id,book_id) select user_id,book_id from r on conflict do nothing; $$;
revoke execute on function public.approve_request(bigint) from public,anon,authenticated;
insert into storage.buckets(id,name,public) values('books','books',false) on conflict do nothing;
create policy "livres: lecture si acheté" on storage.objects for select using(bucket_id='books' and exists(select 1 from public.purchases p where p.user_id=auth.uid() and p.book_id||'.pdf'=storage.objects.name));

-- ===== Commandes (demandes d'achat, visibles seulement par vous dans le tableau de bord) =====
create table public.orders(id bigserial primary key,user_id uuid not null default auth.uid() references auth.users on delete cascade,book_id text not null,email text,status text default 'en_attente',created_at timestamptz default now());
alter table public.orders enable row level security;
create policy "orders: chacun crée les siennes" on public.orders for insert with check(auth.uid()=user_id);
create policy "orders: chacun voit les siennes" on public.orders for select using(auth.uid()=user_id);
-- Flux : l'étudiant clique « Payer avec Wave » -> ligne dans orders (+ email, privé) -> vous vérifiez le paiement dans Wave Business -> vous ajoutez (user_id, book_id) dans purchases.
