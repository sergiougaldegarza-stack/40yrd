"""Genera supabase/seed.sql a partir de la tabla oficial de parámetros y récords.
Uso: python3 -I scripts/generar_seed.py <records_historicos_combine_NFL.xlsx> <salida.sql>
"""
import re, sys
import openpyxl

PRUEBA = {"10-Yard Split": "10Y_SPLIT", "40-Yard Dash": "40Y_DASH", "20-Yard Shuttle": "20Y_SHUTTLE",
          "3-Cone Drill": "3CONE_DRILL", "Bench Press (225 lb)": "BENCH_PRESS", "Bench Press": "BENCH_PRESS",
          "Vertical Jump": "VERTICAL_JUMP", "Broad Jump": "BROAD_JUMP"}

def pulg(v):
    if v is None: return None
    if isinstance(v, (int, float)): return float(v)
    m = re.match(r"\s*(\d+)\s*'\s*(\d+(?:\.\d+)?)?", str(v))
    if m: return int(m.group(1)) * 12 + float(m.group(2) or 0)
    return float(v)

def q(s):
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"

def n(v):
    return "null" if v is None else repr(round(float(v), 3))

src, out = sys.argv[1], sys.argv[2]
ws = openpyxl.load_workbook(src, data_only=True)["Récords_por_posición"]
filas = []
for r in ws.iter_rows(min_row=2, values_only=True):
    pos, _, prueba, _, bajo, alto, v100, rec, rec_txt, atleta, anio = r[:11]
    if not pos: continue
    grupo = "OL" if str(pos).startswith("OL") else ("CB" if str(pos).startswith("CB") else str(pos).strip())
    codigo = PRUEBA[prueba.strip()]
    filas.append((grupo, codigo, pulg(bajo), pulg(alto), pulg(v100), pulg(rec_txt if rec is None else rec), atleta, anio))
assert len(filas) == 70, len(filas)

sql = ["-- Generado por scripts/generar_seed.py desde la tabla oficial aprobada por Checo (9-dic-2026)",
       "insert into estandares (grupo_posicion, prueba_codigo, rango_bajo, rango_alto, valor_100, record_valor, record_atleta, record_anio) values"]
sql.append(",\n".join(f"({q(g)}, {q(c)}, {n(b)}, {n(a)}, {n(v)}, {n(rv)}, {q(at)}, {anio if anio else 'null'})"
                      for g, c, b, a, v, rv, at, anio in filas) + ";")
open(out, "w").write(open(out.replace("seed.sql", "seed_base.sql")).read() + "\n" + "\n".join(sql) + "\n")
print("estándares:", len(filas))
