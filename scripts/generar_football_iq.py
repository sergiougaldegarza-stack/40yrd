"""Genera src/lib/footballIq/contenido.ts desde contenido/football-iq/limpio.json (texto ya sin notas internas).
Uso: python3 scripts/generar_football_iq.py   (necesita pandoc). El JSON sale del compendio de Football IQ."""
import json, os, re, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(f"{R}/contenido/football-iq/limpio.json"))

def html(md):
    md = re.sub(r"(?m)^\| -", "| -", md)
    h = subprocess.run(["pandoc", "-f", "gfm", "-t", "html", "--wrap=none"], input=md, capture_output=True, text=True, check=True).stdout
    h = re.sub(r' style="[^"]*"', "", h)
    h = re.sub(r"<(h[1-6]) id=\"[^\"]*\">", r"<\1>", h)
    return h.replace("<table>", '<div class="iq-tabla"><table>').replace("</table>", "</table></div>")

def secciones(md, nivel="## "):
    out = {}
    for s in re.split(rf"(?m)^(?={re.escape(nivel)})", md):
        if s.startswith(nivel):
            t, _, c = s.partition("\n"); out[t[len(nivel):].strip()] = c.strip()
    return out

POS = {"QB": "QB", "RB y FB": "RB", "RB": "RB", "WR": "WR", "TE": "TE", "OL": "OL", "OL (C, G y T)": "OL", "DL": "DL", "DL (DT y DE)": "DL", "LB": "LB", "CB": "CB", "S": "S"}

comp = d["Football IQ: compendio por posición"]
comp = comp.replace("Las rutas 3 a 8 quiebran a 12–15 yardas en la referencia consultada;\npara infantil habría que acortarlas.", "Las rutas 3 a 8 suelen quebrar a 12–15 yardas; en Infantil se corren más cortas.")
i = comp.index("## QB")
inicio, qb = comp[:i], comp[i:]
qbs = secciones(qb.split("\n", 1)[1], "### ")

pb = d["Playbook: 60 jugadas"].replace(
    "Las 10 vienen en el playbook oficial Rookie Tackle de USA\nFootball,\nhecho para niños y con 7 jugadores. Aquí se adaptan a formaciones con el\nQB bajo el centro; no hay Shotgun.",
    "Jugadas básicas pensadas para niños, con el QB bajo el centro; en Infantil no hay Shotgun.").replace("| Playbook oficial |", "| Ligas infantiles |")

C = {
    "inicio": html(inicio),
    # En Playbook del QB las jugadas van en tarjetas: aquí solo queda el texto (errores comunes).
    "qb": {k: html(re.sub(r"(?s)^\|.*?\n\n", "", v) if k.startswith("5.") else v) for k, v in qbs.items()},
    "posiciones": {POS[k]: html(v) for k, v in secciones(d["Contenido por posición"]).items() if k in POS},
    "carreras": html(d["Carreras: RB, OL y DL"]),
    "playbook": html(pb),
    "jugadas30": {POS[k]: html(v) for k, v in secciones(d["Las 30 jugadas de cada posición"]).items() if k in POS},
    "glosario": html(d["Glosario"]),
}

# Preguntas de práctica: tablas Nivel | Situación y opciones | Respuesta y explicación
preg = []
pos = None
for l in d["Preguntas de muestra"].split("\n"):
    if l.startswith("## "): pos = POS.get(l[3:].strip())
    if l.startswith("### QB"): pos = "QB"
    m = re.match(r"\|\s*(Infantil|Juvenil|College|PRO)\s*\|(.+)\|(.+)\|\s*$", l)
    if not (m and pos): continue
    nivel, sit, resp = m.group(1), m.group(2).strip(), m.group(3).strip()
    partes = re.split(r"\s([abc])\)\s", " " + sit)
    texto = partes[0].strip()
    ops = {partes[k]: partes[k + 1].strip() for k in range(1, len(partes) - 1, 2)}
    r = re.match(r"\*\*([abc])\)[^*]*\*\*\s*(.*)", resp)
    expl = re.sub(r"\s*\(fuente\)\s*", "", r.group(2)).strip()
    preg.append({"posicion": pos, "nivel": nivel, "situacion": texto, "opciones": [ops["a"], ops["b"], ops["c"]], "correcta": "abc".index(r.group(1)), "explicacion": expl + ("" if expl.endswith(".") else ".")})
C["preguntas"] = preg

# Jugadas del Playbook como datos (para tarjetas): nivel, nombre, desde, contra, qué reconoce, quién la usó.
def filas(md):
    for l in md.split("\n"):
        if l.startswith("|") and not re.match(r"\|\s*-", l):
            yield [c.strip() for c in l.strip().strip("|").split("|")]
jug = []
for niv, cuerpo in secciones(pb).items():
    if niv not in ("Infantil", "Juvenil", "College", "PRO"): continue
    rows = list(filas(cuerpo))
    for r in rows[1:]:
        if len(r) >= 5: jug.append({"nivel": niv, "nombre": r[0], "desde": r[1], "contra": r[2], "reconoce": r[3], "quien": r[4]})
C["jugadas"] = jug
# Las 30 de cada posición, por nivel (nombres).
C["lista30"] = {}
for k, v in secciones(d["Las 30 jugadas de cada posición"]).items():
    if k not in POS: continue
    C["lista30"][POS[k]] = {re.sub(r"\s*\(\d+\)", "", r[0]): [x.strip() for x in r[1].split(",")] for r in list(filas(v))[1:]}

with open(f"{R}/src/lib/footballIq/contenido.ts", "w") as f:
    f.write("// Generado por scripts/generar_football_iq.py. No editar a mano.\n")
    f.write("export const CONTENIDO = " + json.dumps(C, ensure_ascii=False, indent=1) + " as const;\n")
print(len(preg), "preguntas;", len(jug), "jugadas;", list(C["qb"]), list(C["posiciones"]), list(C["jugadas30"]))
