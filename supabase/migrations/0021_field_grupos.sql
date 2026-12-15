-- Field Record · grupos de rotación (Checo 2026-12-14). Variables por Combine: el Admin decide cuántos grupos,
-- qué posiciones lleva cada uno y un tope opcional (si un grupo lo rebasa se parte en a, b, …); luego ajusta a mano.
alter table combines add column if not exists field_grupos jsonb;   -- {"grupos":[{"nombre":"G1","posiciones":["OL_TACKLE",…]}],"tope":15}
alter table inscripciones add column if not exists grupo text;       -- grupo asignado (G1, G1b, …)
grant all on all tables in schema public to service_role;
