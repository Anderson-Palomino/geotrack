// Creates chat_messages table via Supabase Management API
const PAT = 'sbp_ac74d27cf267ed9504b64bf15a8216ecaf4d7b40'
const PROJECT = 'iegqxlnhzjestmefjhha'

const sql = `
CREATE TABLE IF NOT EXISTS chat_messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id  UUID REFERENCES operators(id) ON DELETE SET NULL,
  operator_name TEXT NOT NULL,
  text         TEXT NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='chat_messages' AND policyname='read_all') THEN
    CREATE POLICY "read_all" ON chat_messages FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='chat_messages' AND policyname='write_all') THEN
    CREATE POLICY "write_all" ON chat_messages FOR INSERT WITH CHECK (true);
  END IF;
END $$;
`

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${PAT}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ query: sql }),
})

const body = await res.text()
console.log('Status:', res.status)
console.log('Body:', body)
