create table if not exists public.master_products (
    id uuid not null default gen_random_uuid(),
    search_key text not null, -- e.g. "TAKA B36"
    product_code text not null, -- e.g. "CR.BT.036"
    product_name text,
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now(),
    constraint master_products_pkey primary key (id),
    constraint master_products_search_key_key unique (search_key)
);

-- Enable RLS
alter table public.master_products enable row level security;

-- Policies (Public for now as internal tool, or restricted to auth)
create policy "Enable read access for authenticated users"
on public.master_products for select
to authenticated
using (true);

create policy "Enable insert for authenticated users"
on public.master_products for insert
to authenticated
with check (true);

create policy "Enable update for authenticated users"
on public.master_products for update
to authenticated
using (true);

create policy "Enable delete for authenticated users"
on public.master_products for delete
to authenticated
using (true);

-- Indices
create index idx_master_products_search_key on public.master_products(search_key);
