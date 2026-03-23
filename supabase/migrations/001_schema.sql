-- ============================================================
-- GEOTRACK — Schema inicial
-- Ejecutar en Supabase SQL Editor en orden
-- ============================================================

-- OPERADORES
CREATE TABLE operators (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','senior','junior','intern','viewer')),
  pin_hash      TEXT NOT NULL,
  color_index   INT  NOT NULL DEFAULT 0,
  is_active     BOOL NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ
);

-- PROYECTOS
CREATE TABLE projects (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  client        TEXT NOT NULL DEFAULT '',
  description   TEXT,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','archived')),
  budget_hours  NUMERIC(8,2) NOT NULL DEFAULT 0,
  start_date    DATE,
  end_date      DATE,
  created_by    UUID REFERENCES operators(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- REGISTROS DE TIEMPO
CREATE TABLE time_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id   UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  project_id    UUID NOT NULL REFERENCES projects(id)  ON DELETE RESTRICT,
  date          DATE NOT NULL,
  hours         NUMERIC(5,2) NOT NULL CHECK (hours >= 0),
  description   TEXT,
  entry_type    TEXT NOT NULL DEFAULT 'manual' CHECK (entry_type IN ('manual','timer')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (operator_id, project_id, date)
);

-- TIMERS ACTIVOS
CREATE TABLE active_timers (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id         UUID NOT NULL UNIQUE REFERENCES operators(id) ON DELETE CASCADE,
  project_id          UUID NOT NULL REFERENCES projects(id),
  started_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  paused_at           TIMESTAMPTZ,
  accumulated_seconds INT  NOT NULL DEFAULT 0,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- MENSAJES DE CHAT
CREATE TABLE chat_messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id  UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  content      TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text','system')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- PUNTAJES GEOBREAK
CREATE TABLE game_scores (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id   UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  score         INT  NOT NULL,
  level_reached INT  NOT NULL DEFAULT 1,
  played_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ANUNCIOS
CREATE TABLE announcements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info','warning','success','urgent')),
  created_by  UUID REFERENCES operators(id),
  expires_at  TIMESTAMPTZ,
  is_active   BOOL NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE operators    ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects     ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_timers ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_scores   ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Acceso público (anon) — solo lectura para todas las tablas del equipo
CREATE POLICY "read_all" ON operators      FOR SELECT USING (true);
CREATE POLICY "read_all" ON projects       FOR SELECT USING (status != 'archived');
CREATE POLICY "read_all" ON time_entries   FOR SELECT USING (true);
CREATE POLICY "read_all" ON active_timers  FOR SELECT USING (true);
CREATE POLICY "read_all" ON chat_messages  FOR SELECT USING (true);
CREATE POLICY "read_all" ON game_scores    FOR SELECT USING (true);
CREATE POLICY "read_all" ON announcements  FOR SELECT USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

-- Escritura abierta (el control real está en la Edge Function validate-pin)
CREATE POLICY "write_all" ON projects      FOR ALL    USING (true) WITH CHECK (true);
CREATE POLICY "write_all" ON time_entries  FOR ALL    USING (true) WITH CHECK (true);
CREATE POLICY "write_all" ON active_timers FOR ALL    USING (true) WITH CHECK (true);
CREATE POLICY "write_all" ON chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "write_all" ON game_scores   FOR INSERT WITH CHECK (true);

-- ============================================================
-- REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE active_timers;
