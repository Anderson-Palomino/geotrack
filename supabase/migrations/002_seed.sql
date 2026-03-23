-- ============================================================
-- GEOTRACK — Seed: operadores iniciales
-- Los PIN hash son de: 1234 (cambiar en producción)
-- Generar con: SELECT crypt('TU_PIN', gen_salt('bf'));
-- ============================================================

INSERT INTO operators (name, display_name, role, pin_hash, color_index) VALUES
  ('Jose Yauri',        'Jose',      'senior', crypt('1234', gen_salt('bf')), 0),
  ('Elsa Sanez',        'Elsa',      'senior', crypt('1234', gen_salt('bf')), 1),
  ('Katherine Grabiel', 'Katherine', 'junior', crypt('1234', gen_salt('bf')), 2),
  ('Jhojan Rivera',     'Jhojan',   'junior', crypt('1234', gen_salt('bf')), 3),
  ('Daniel Davila',     'Daniel',   'junior', crypt('1234', gen_salt('bf')), 4);

-- Habilitar extensión pgcrypto si no está activa
-- CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Proyectos de ejemplo
INSERT INTO projects (code, name, client, status, budget_hours) VALUES
  ('SUG-2024-001', 'EIA Sector Norte',        'Cliente A', 'active',    200),
  ('SUG-2024-002', 'Remediación Sitio Lima',   'Cliente B', 'active',    150),
  ('SUG-2024-003', 'Auditoría Ambiental Q1',  'Cliente C', 'active',     80),
  ('SUG-2024-004', 'Cartografía Zona Sur',    'Cliente D', 'active',    120),
  ('SUG-2024-005', 'Cierre Pasivo Ambiental', 'Cliente E', 'completed', 300);
