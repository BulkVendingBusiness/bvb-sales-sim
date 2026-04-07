CREATE TABLE IF NOT EXISTS leads (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  age integer,
  gender text,
  machine_goal text,
  budget numeric,
  credit_score integer,
  persona_type text,
  initial_objection text,
  voice_id text,
  urgency text default 'Attention',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

CREATE TABLE IF NOT EXISTS simulations (
  id uuid default gen_random_uuid() primary key,
  lead_id uuid references leads(id) on delete cascade not null,
  chat_history jsonb not null default '[]'::jsonb,
  performance_grades jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

CREATE TABLE IF NOT EXISTS calls (
  id uuid default gen_random_uuid() primary key,
  lead_id uuid references leads(id) on delete cascade not null,
  status text not null default 'active',
  transcript jsonb not null default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Company Configuration table
CREATE TABLE IF NOT EXISTS company_rules (
  rule_key text primary key,
  description text not null
);

-- Hardcode 90-day relocation
INSERT INTO company_rules (rule_key, description) 
VALUES ('relocation_policy', 'Free relocation < 90 days, $50 relocation > 90 days.')
ON CONFLICT (rule_key) DO UPDATE SET description = EXCLUDED.description;
