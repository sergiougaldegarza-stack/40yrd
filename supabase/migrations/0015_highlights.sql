-- Highlights (Checo 2026-12-14): un solo link por atleta a sus videos; 40 YRD solo guarda el link.
alter table atletas add column if not exists highlights_url text
  check (highlights_url is null or (highlights_url ~ '^https://' and length(highlights_url) <= 500));

-- Solo de atletas con perfil público (respeta el consentimiento).
create or replace view v_highlights_publicos as
select a.id as atleta_id, a.highlights_url
from atletas a
join v_atletas_publicos p on p.id = a.id
where a.highlights_url is not null;
grant select on v_highlights_publicos to anon, authenticated;
