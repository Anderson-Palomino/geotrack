-- ============================================================
-- Función para verificar PIN con pgcrypto
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION verify_operator_pin(p_operator_id UUID, p_pin TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_hash TEXT;
BEGIN
  SELECT pin_hash INTO v_hash FROM operators WHERE id = p_operator_id AND is_active = true;
  IF v_hash IS NULL THEN RETURN false; END IF;
  RETURN v_hash = crypt(p_pin, v_hash);
END;
$$;
