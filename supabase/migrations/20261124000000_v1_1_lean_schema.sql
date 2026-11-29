-- VANIK v1.1 LEAN Schema Migration
-- FROZEN Contract §1 & §10

-- 1. Create analytics_readonly role if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'analytics_readonly') THEN
    CREATE ROLE analytics_readonly NOLOGIN;
  END IF;
END $$;

-- 2. Lean Business & Trust Tables (9 tables)

CREATE TABLE IF NOT EXISTS merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  city text,
  tz text DEFAULT 'Asia/Kolkata',
  owner_auth_id text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text,
  unit_cost numeric NOT NULL,
  sell_price numeric NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  qty int NOT NULL,
  gross numeric NOT NULL,
  discount numeric DEFAULT 0,
  net numeric NOT NULL,
  payment_method text,
  occurred_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  delta_qty int NOT NULL,
  reason text CHECK (reason IN ('sale','restock','stockout','expiry')),
  occurred_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  user_id uuid,
  status text DEFAULT 'ACTIVE',
  memory jsonb DEFAULT '{}',
  budget_used int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES agent_sessions(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  kind text CHECK (kind IN ('metric','observation','hypothesis','evidence','assumption','recommendation')),
  title text NOT NULL,
  payload jsonb DEFAULT '{}',
  confidence numeric CHECK (confidence >= 0 AND confidence <= 1),
  provenance jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence_edges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  src uuid NOT NULL REFERENCES evidence_nodes(id) ON DELETE CASCADE,
  dst uuid NOT NULL REFERENCES evidence_nodes(id) ON DELETE CASCADE,
  relation text CHECK (relation IN ('SUPPORTS','REFUTES','INCONCLUSIVE','DECOMPOSES','LEADS_TO')),
  strength numeric CHECK (strength >= 0 AND strength <= 1),
  note text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  mission_action_id uuid,
  payload jsonb NOT NULL,
  payload_hash text NOT NULL,
  status text DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED','EXPIRED','EXECUTED','FAILED')),
  requested_by uuid,
  decided_by uuid,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes')
);

CREATE TABLE IF NOT EXISTS audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  merchant_id uuid REFERENCES merchants(id) ON DELETE SET NULL,
  actor uuid,
  actor_role text,
  action text NOT NULL,
  object_type text NOT NULL,
  object_id uuid,
  meta jsonb DEFAULT '{}',
  at timestamptz DEFAULT now()
);

-- 3. Row Level Security & Policies

ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Tenant Read Policies for analytics_readonly
DROP POLICY IF EXISTS tenant_read ON merchants;
CREATE POLICY tenant_read ON merchants FOR SELECT TO analytics_readonly
  USING (id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON products;
CREATE POLICY tenant_read ON products FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON transactions;
CREATE POLICY tenant_read ON transactions FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON inventory_events;
CREATE POLICY tenant_read ON inventory_events FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON agent_sessions;
CREATE POLICY tenant_read ON agent_sessions FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON evidence_nodes;
CREATE POLICY tenant_read ON evidence_nodes FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON evidence_edges;
CREATE POLICY tenant_read ON evidence_edges FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON approvals;
CREATE POLICY tenant_read ON approvals FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

DROP POLICY IF EXISTS tenant_read ON audit_log;
CREATE POLICY tenant_read ON audit_log FOR SELECT TO analytics_readonly
  USING (merchant_id = current_setting('app.merchant_id', true)::uuid);

-- 4. Permissions
GRANT USAGE ON SCHEMA public TO analytics_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analytics_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO analytics_readonly;

-- Invariant: Append-only audit log (REVOKE update/delete from all app roles)
REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM PUBLIC, analytics_readonly;
