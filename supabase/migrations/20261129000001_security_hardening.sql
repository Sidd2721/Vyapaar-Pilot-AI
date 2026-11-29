-- VANIK Security & Atomicity Hardening Migration (B1, B2, B3)
-- Non-negotiable invariants:
-- B1: Fail-closed RLS policies when app.merchant_id is unset or empty string
-- B2: Atomic approval claim ('EXECUTING', claimed_at, failure_reason) + executions UNIQUE(approval_id)
-- B3: Append-only audit_log enforced by trigger + privilege revocation

-- 1. B2: Extend approvals for atomic claim & failure tracking
ALTER TABLE approvals
  ADD COLUMN IF NOT EXISTS claimed_at timestamptz,
  ADD COLUMN IF NOT EXISTS failure_reason text;

DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT c.conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  WHERE t.relname = 'approvals'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) LIKE '%status%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE approvals DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE approvals
  ADD CONSTRAINT approvals_status_check
  CHECK (status IN ('PENDING','APPROVED','EXECUTING','REJECTED','EXPIRED','EXECUTED','FAILED'));

-- 2. B2: Executed actions table with UNIQUE(approval_id) + RLS
CREATE TABLE IF NOT EXISTS executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  approval_id uuid NOT NULL UNIQUE REFERENCES approvals(id) ON DELETE CASCADE,
  result jsonb NOT NULL DEFAULT '{}',
  at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE executions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_read ON executions;
CREATE POLICY tenant_read ON executions FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

GRANT SELECT ON executions TO analytics_readonly;

-- 3. B1: Harden tenant_read RLS policies to fail closed on unset OR empty app.merchant_id
DROP POLICY IF EXISTS tenant_read ON merchants;
CREATE POLICY tenant_read ON merchants FOR SELECT TO analytics_readonly
  USING (id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON products;
CREATE POLICY tenant_read ON products FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON transactions;
CREATE POLICY tenant_read ON transactions FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON inventory_events;
CREATE POLICY tenant_read ON inventory_events FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON agent_sessions;
CREATE POLICY tenant_read ON agent_sessions FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON evidence_nodes;
CREATE POLICY tenant_read ON evidence_nodes FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON evidence_edges;
CREATE POLICY tenant_read ON evidence_edges FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON approvals;
CREATE POLICY tenant_read ON approvals FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_read ON audit_log;
CREATE POLICY tenant_read ON audit_log FOR SELECT TO analytics_readonly
  USING (merchant_id = NULLIF(current_setting('app.merchant_id', true), '')::uuid);

-- 4. B3: Audit log immutability trigger + privilege revocation
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: % operations are forbidden', TG_OP
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_log_immutable ON audit_log;
CREATE TRIGGER trg_audit_log_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
  FOR EACH STATEMENT
  EXECUTE FUNCTION prevent_audit_log_mutation();

REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM PUBLIC, analytics_readonly;

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM %I', r);
    END IF;
  END LOOP;
END $$;