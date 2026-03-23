// Creates geobreak_scores table
const PAT = 'sbp_ac74d27cf267ed9504b64bf15a8216ecaf4d7b40'
const PROJECT = 'iegqxlnhzjestmefjhha'

const sql = `
CREATE TABLE IF NOT EXISTS geobreak_scores (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id  UUID REFERENCES operators(id) ON DELETE SET NULL,
  operator_name TEXT NOT NULL,
  score        INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE geobreak_scores ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='geobreak_scores' AND policyname='read_all') THEN
    CREATE POLICY "read_all" ON geobreak_scores FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='geobreak_scores' AND policyname='write_all') THEN
    CREATE POLICY "write_all" ON geobreak_scores FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='geobreak_scores' AND policyname='update_own') THEN
    CREATE POLICY "update_own" ON geobreak_scores FOR UPDATE USING (true);
  END IF;
END $$;
`

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${PAT}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: sql }),
})
console.log('Status:', res.status)
console.log('Body:', await res.text())
