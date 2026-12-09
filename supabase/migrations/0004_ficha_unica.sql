-- El upsert de la Ficha Combine (onConflict atleta_id,combine_id) no funciona con un índice parcial.
-- Los NULL ya son distintos entre sí, así que un índice único normal permite varias fichas "previas" sin Combine.
drop index if exists ficha_por_combine;
create unique index ficha_por_combine on fichas_combine (atleta_id, combine_id);
