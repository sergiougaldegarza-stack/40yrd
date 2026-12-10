"""Genera la plantilla de captura de Position Drills (40 YRD).
Uso: python3 generar_plantilla_drills.py <drills.ts> <salida.xlsx> [--ejemplo]
"""
import re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import FormulaRule, CellIsRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment
from openpyxl.utils import get_column_letter as L

TS, SALIDA = sys.argv[1], sys.argv[2]
EJEMPLO = "--ejemplo" in sys.argv

# ---------- Drills desde la app (fuente única) ----------
src = open(TS, encoding="utf-8").read()
bloques = {}
for m in re.finditer(r'posicion: "([^"]+)", drills: \[(.*?)\] \}', src, re.S):
    bloques[m.group(1)] = re.findall(r'nombre: "([^"]+)", desc: "([^"]+)"', m.group(2))

GRUPOS = [  # hoja, título, drills, posiciones que entran
    ("DB", "Defensive Back", bloques["DB"], "CB · S · DB"),
    ("LB", "Linebacker", bloques["LB"], "LB"),
    ("DL", "Defensive Line", bloques["DL"], "DT · DE"),
    ("QB", "Quarterback", bloques["QB"], "QB"),
    ("RB-FB", "Running Back / Fullback", bloques["RB/FB"], "RB"),
    ("WR", "Wide Receiver", bloques["WR/TE"], "WR"),
    ("TE", "Tight End", bloques["WR/TE"] + bloques["TE"], "TE"),
    ("OL", "Offensive Line", bloques["OL"], "OL Tackle · Guard · Center"),
]

# ---------- Criterios (documento de Checo, basado en NFL Regional Combines) ----------
CRITERIOS = {
 "DB": [("Técnica de backpedal","Mantener postura y desplazamiento correcto hacia atrás."),("Cambio de dirección","Giros y transiciones de 45° y 90° con control."),("Velocidad de reacción","Responder rápido a las indicaciones del entrenador."),("Cobertura defensiva","Mantener la orientación y seguir el balón."),("Localización del balón","Identificar y seguir el balón en su trayectoria."),("Recepción e intercepción","Asegurar el balón durante la acción defensiva."),("Aceleración y cierre","Desplazamientos explosivos para finalizar la jugada.")],
 "LB": [("Agilidad","Superar obstáculos y desplazarse lateralmente."),("Control corporal","Equilibrio y estabilidad en los cambios de dirección."),("Lectura y reacción","Interpretar las señales del entrenador y responder a tiempo."),("Cobertura","Backpedal, transiciones y desplazamientos defensivos."),("Técnica de pass rush","Aplicar correctamente Swim y Rip."),("Recepción e intercepción","Localizar, atrapar y asegurar el balón."),("Explosividad","Acelerar y finalizar la acción con potencia.")],
 "DL": [("Técnica de manos","Punch y Hand Shiver correctos."),("Técnica de pass rush","Aplicar adecuadamente la técnica Rip."),("Potencia y explosividad","Fuerza en el primer movimiento y en el contacto."),("Agilidad","Desplazamientos laterales y cambios de dirección."),("Control corporal","Estabilidad y coordinación en los movimientos."),("Reacción defensiva","Responder a las indicaciones y cambios de dirección."),("Aceleración","Desplazamientos explosivos para finalizar.")],
 "QB": [("Técnica de lanzamiento","Movimiento de lanzamiento correcto."),("Precisión","Dirigir el balón al objetivo."),("Técnica de desplazamiento","Drops de 3, 5 y 7 pasos correctos."),("Movilidad en el pocket","Moverse adelante, atrás y lateral con control."),("Lanzamiento en movimiento","Lanzar desplazándose a ambos lados."),("Ejecución de rutas","Lanzar según la ruta indicada."),("Coordinación","Sincronizar desplazamiento, preparación y lanzamiento.")],
 "RB-FB": [("Técnica de recepción","Asegurar el balón en entregas y pases."),("Lectura de bloqueos","Interpretar obstáculos y reaccionar."),("Cambio de dirección","Cortes y desplazamientos en zigzag."),("Control del balón","Cambiar el balón de brazo al desplazarse."),("Tiempo de reacción","Responder al entrenador para elegir la trayectoria."),("Recepción en movimiento","Atrapar en desplazamientos y cambios de dirección."),("Aceleración","Velocidad después de obstáculos y cortes.")],
 "WR": [("Técnica de salida","Salida explosiva desde la posición inicial."),("Ejecución de rutas","Trayectorias correctas."),("Coordinación visual","Localizar el balón durante la carrera."),("Recepción","Asegurar el balón con control."),("Control en banda","Ambos pies dentro al completar la recepción."),("Agilidad","Cambiar de dirección y mantener velocidad en el Gauntlet."),("Concentración","Control y continuidad en recepciones consecutivas.")],
 "TE": [("Técnica de recepción","Asegurar el balón en distintas trayectorias."),("Ejecución de rutas","Rutas asignadas correctas."),("Control en banda","Recepciones con ambos pies dentro."),("Técnica de bloqueo","Contacto correcto contra el implemento."),("Flexión de cadera","Movilidad y uso de la cadera en el bloqueo."),("Explosividad","Potencia al iniciar el bloqueo."),("Agilidad","Desplazarse y recibir en el Gauntlet.")],
 "OL": [("Técnica de desplazamiento","Pasos laterales y de retroceso correctos."),("Agilidad","Cambiar de dirección y seguir al defensor."),("Técnica de bloqueo","Movimientos de protección y bloqueo."),("Técnica de pull","Jalones hacia ambos lados."),("Protección de pase","Posición, equilibrio y coordinación ante el defensivo."),("Potencia","Fuerza en el contacto y desplazamiento."),("Coordinación de cadera","Giros y cambios de orientación en Drop and Flip.")],
}

ESCALA = [  # texto, estrellas, color fondo, color letra, descripción
 ("Élite", 5, "00C795", "FFFFFF", "Hace el drill completo como lo pide el director, sin errores, rápido y explosivo, y termina fuerte."),
 ("Muy bueno", 4, "8EE8CF", "0F172A", "Lo hace bien, con un detalle menor (un paso de más o un giro algo lento)."),
 ("Aceptable", 3, "FDE68A", "0F172A", "Lo completa, pero con 2 o 3 errores técnicos o pierde velocidad."),
 ("En desarrollo", 2, "FDBA74", "0F172A", "Errores claros: balón caído, pérdida de equilibrio o reacción tardía."),
 ("No lo completa", 1, "FCA5A5", "7F1D1D", "No completa el drill o hay que repetirlo."),
]
LISTA = ",".join(e[0] for e in ESCALA)

NAVY, PANEL, AQUA, AQUA_CL, GRIS, LINEA, BLANCO = "0F172A", "1E293B", "00C795", "E6FAF4", "64748B", "CBD5E1", "FFFFFF"
F = lambda c: PatternFill("solid", fgColor=c)
fino = Side(style="thin", color=LINEA)
BORDE = Border(left=fino, right=fino, top=fino, bottom=fino)
CENTRO = Alignment(horizontal="center", vertical="center", wrap_text=True)
IZQ = Alignment(horizontal="left", vertical="center", wrap_text=True)
FONT = "Arial"

def banda(ws, fila, c1, c2, texto, fondo=NAVY, color=AQUA, tam=11, alto=None, bold=True, alin=IZQ):
    ws.merge_cells(start_row=fila, start_column=c1, end_row=fila, end_column=c2)
    for c in range(c1, c2 + 1):
        ws.cell(fila, c).fill = F(fondo)
    cel = ws.cell(fila, c1, texto)
    cel.font = Font(name=FONT, bold=bold, color=color, size=tam)
    cel.alignment = alin
    if alto: ws.row_dimensions[fila].height = alto
    return cel

def encabezado(ws, ultima_col, subtitulo):
    banda(ws, 1, 1, ultima_col, "40 YRD  ·  POSITION DRILLS", tam=18, alto=34)
    ws.cell(1, 1).font = Font(name=FONT, bold=True, italic=True, color=AQUA, size=18)
    banda(ws, 2, 1, ultima_col, subtitulo, fondo=PANEL, color=BLANCO, tam=10, alto=20, bold=False)
    ws.sheet_view.showGridLines = False

wb = Workbook()

# ================= INICIO =================
ini = wb.active; ini.title = "Inicio"
ini.column_dimensions["A"].width = 3
ini.column_dimensions["B"].width = 26
ini.column_dimensions["C"].width = 16
ini.column_dimensions["D"].width = 70
encabezado(ini, 4, "Combine Analytics · México  ·  Formato de calificación del coach de posición (v0.1)")
fila = 4
banda(ini, fila, 2, 4, "DATOS DEL COMBINE", fondo=AQUA, color=NAVY, tam=10, alto=20); fila += 1
for etiqueta in ["Combine", "Folio del Combine", "Fecha", "Sede"]:
    ini.cell(fila, 2, etiqueta).font = Font(name=FONT, bold=True, color=NAVY)
    ini.merge_cells(start_row=fila, start_column=3, end_row=fila, end_column=4)
    for c in (3, 4):
        ini.cell(fila, c).fill = F(AQUA_CL); ini.cell(fila, c).border = BORDE
    ini.cell(fila, 3).font = Font(name=FONT, color=NAVY, bold=True)
    ini.row_dimensions[fila].height = 20
    fila += 1
DATOS_COMBINE = {"Combine": "C5", "Folio": "C6", "Fecha": "C7"}
if EJEMPLO:
    ini["C5"] = "Combine Querétaro 2026"; ini["C6"] = "QRO-EJEMPLO"; ini["C7"] = "12 de diciembre de 2026"; ini["C8"] = "Querétaro"
fila += 1
banda(ini, fila, 2, 4, "CÓMO SE USA", fondo=AQUA, color=NAVY, tam=10, alto=20); fila += 1
pasos = [
 "1. Antes del Combine: pega la lista de inscritos en la hoja 'Inscritos' (Folio, Nombre, Posición, Categoría, Equipo). Cada atleta aparece solo en la hoja de su posición.",
 "2. Imprime la hoja de cada posición (o ábrela en la tablet) y entrégala al coach de esa posición.",
 "3. Cada drill se evalúa por separado: el coach ve a cada atleta en ese drill y marca una sola opción en su casilla.",
 "4. Si un atleta no hizo un drill, deja la casilla vacía: el promedio se calcula solo con los drills marcados y el Estado dirá cuántos faltan.",
 "5. Al terminar, revisa la hoja 'Resumen': ahí está la calificación general de cada atleta (promedio y estrellas) lista para cargarse a la plataforma.",
]
for p in pasos:
    ini.merge_cells(start_row=fila, start_column=2, end_row=fila, end_column=4)
    c = ini.cell(fila, 2, p); c.font = Font(name=FONT, color=NAVY); c.alignment = IZQ
    ini.row_dimensions[fila].height = 32; fila += 1
fila += 1
banda(ini, fila, 2, 4, "ESCALA DE CALIFICACIÓN (la misma para todos los drills)", fondo=AQUA, color=NAVY, tam=10, alto=20); fila += 1
for txt, est, fondo, color, desc in ESCALA:
    a = ini.cell(fila, 2, txt); a.fill = F(fondo); a.font = Font(name=FONT, bold=True, color=color); a.alignment = CENTRO; a.border = BORDE
    b = ini.cell(fila, 3, "★" * est + "☆" * (5 - est)); b.font = Font(name=FONT, color=AQUA, size=13, bold=True); b.alignment = CENTRO; b.border = BORDE
    d = ini.cell(fila, 4, desc); d.font = Font(name=FONT, color=NAVY); d.alignment = IZQ; d.border = BORDE
    ini.row_dimensions[fila].height = 26; fila += 1
fila += 1
ini.merge_cells(start_row=fila, start_column=2, end_row=fila, end_column=4)
n = ini.cell(fila, 2, "Calificación general = promedio de los drills de su posición, redondeado a estrella entera (ej. 3.6 → ★★★★). Son estrellas propias de Position Drills (verde aqua): no cuentan en la puntuación, las estrellas del Combine ni los rankings.")
n.font = Font(name=FONT, italic=True, color=GRIS); n.alignment = IZQ; ini.row_dimensions[fila].height = 34
fila += 2
banda(ini, fila, 2, 4, "HOJAS", fondo=AQUA, color=NAVY, tam=10, alto=20); fila += 1
for hoja, titulo, drills, pos in GRUPOS:
    c = ini.cell(fila, 2, hoja); c.hyperlink = f"#'{hoja}'!A1"; c.font = Font(name=FONT, bold=True, color=AQUA, underline="single")
    ini.cell(fila, 3, f"{len(drills)} drills").font = Font(name=FONT, color=GRIS)
    ini.cell(fila, 4, f"{titulo} ({pos})").font = Font(name=FONT, color=NAVY)
    fila += 1
ini.print_options.horizontalCentered = True
ini.page_setup.orientation = "portrait"; ini.page_setup.fitToWidth = 1; ini.page_setup.fitToHeight = 0
ini.sheet_properties.pageSetUpPr.fitToPage = True
ini.sheet_properties.tabColor = AQUA

# ================= INSCRITOS =================
ins = wb.create_sheet("Inscritos")
cols = [("Folio", 12), ("Nombre completo", 34), ("Posición", 14), ("Categoría", 16), ("Equipo", 26), ("Hoja de drills", 14), ("N.º en hoja", 11), ("Clave", 10)]
encabezado(ins, len(cols), "Lista de inscritos al Combine  ·  pega aquí la descarga de Pre-registros / inscripciones (desde la fila 4)")
for i, (t, w) in enumerate(cols, 1):
    c = ins.cell(3, i, t); c.fill = F(NAVY if i <= 5 else PANEL); c.font = Font(name=FONT, bold=True, color=AQUA if i <= 5 else "94A3B8"); c.alignment = CENTRO; c.border = BORDE
    ins.column_dimensions[L(i)].width = w
ins.row_dimensions[3].height = 28
POSICIONES = ["QB", "RB", "WR", "TE", "OL_TACKLE", "OL_GUARD", "OL_CENTER", "DT", "DE", "LB", "CB", "S", "DB"]
dvp = DataValidation(type="list", formula1='"' + ",".join(POSICIONES) + '"', allow_blank=True, showErrorMessage=True, errorTitle="Posición", error="Elige una posición del catálogo.")
ins.add_data_validation(dvp)
MAXI = 300
for r in range(4, 4 + MAXI):
    dvp.add(f"C{r}")
    ins[f"F{r}"] = (f'=IF(C{r}="","",IF(OR(C{r}="CB",C{r}="S",C{r}="DB"),"DB",IF(OR(C{r}="DT",C{r}="DE"),"DL",'
                    f'IF(C{r}="RB","RB-FB",IF(LEFT(C{r},2)="OL","OL",C{r})))))')
    ins[f"G{r}"] = f'=IF(F{r}="","",COUNTIF($F$4:F{r},F{r}))'
    ins[f"H{r}"] = f'=IF(F{r}="","",F{r}&"-"&G{r})'
    for c in range(1, 9):
        cel = ins.cell(r, c); cel.border = BORDE; cel.font = Font(name=FONT, color=NAVY if c <= 5 else GRIS)
        cel.alignment = CENTRO if c != 2 and c != 5 else IZQ
        if r % 2 == 1 and c <= 5: cel.fill = F("F8FAFC")
        if c > 5: cel.fill = F("F1F5F9")
ins.freeze_panes = "A4"
ins.sheet_properties.tabColor = NAVY

EJ = [("QRO-001","Diego Ejemplo Ramírez","QB","Juvenil","TIGRES BLANCOS QRO"),("QRO-002","Mateo Ejemplo Hernández","RB","Juvenil","CIMARRONES QRO"),
      ("QRO-003","Santiago Ejemplo López","WR","Juvenil","WOLVERINES QRO"),("QRO-004","Emiliano Ejemplo Torres","LB","Juvenil","AGUILAS DORADAS QRO"),
      ("QRO-005","Leonardo Ejemplo Castro","OL_TACKLE","Juvenil","ZORROS ACADEMY QRO"),("QRO-006","Sebastián Ejemplo Ruiz","CB","Juvenil","THUNDERS DE QRO"),
      ("QRO-007","Iker Ejemplo Morales","S","Juvenil","TIGRES BLANCOS QRO"),("QRO-008","Rodrigo Ejemplo Vega","DE","Juvenil","CIMARRONES QRO"),
      ("QRO-009","Andrés Ejemplo Silva","TE","Juvenil","WOLVERINES QRO"),("QRO-010","Pablo Ejemplo Núñez","OL_GUARD","Juvenil","AGUILAS DORADAS QRO"),
      ("QRO-011","Tomás Ejemplo Reyes","WR","Juvenil","ZORROS ACADEMY QRO"),("QRO-012","Gael Ejemplo Ortiz","DT","Juvenil","THUNDERS DE QRO")]
if EJEMPLO:
    for i, fila_e in enumerate(EJ):
        for j, v in enumerate(fila_e): ins.cell(4 + i, 1 + j, v)

# ================= HOJAS POR POSICIÓN =================
CAP = 30  # atletas por hoja (una hoja carta con la guía)
dvm = lambda: DataValidation(type="list", formula1=f'"{LISTA}"', allow_blank=True, showErrorMessage=True,
                             errorTitle="Calificación", error="Elige: Élite, Muy bueno, Aceptable, En desarrollo o No lo completa.",
                             showInputMessage=True, promptTitle="Calificación del drill", prompt="Élite / Muy bueno / Aceptable / En desarrollo / No lo completa")
CONFIG = []
import random
random.seed(7)
for hoja, titulo, drills, pos in GRUPOS:
    ws = wb.create_sheet(hoja)
    nd = len(drills)
    c_ini = 4                      # A #, B Folio, C Nombre
    c_fin = c_ini + nd - 1
    c_n, c_prom, c_est, c_estado, c_obs = c_fin + 1, c_fin + 2, c_fin + 3, c_fin + 4, c_fin + 5
    ultima = c_obs
    encabezado(ws, ultima, f"{hoja}  ·  {titulo}  ·  Posiciones: {pos}  ·  {nd} drills")
    # Datos del Combine y coach
    fila = 3
    ws.row_dimensions[fila].height = 22
    ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=3)
    c = ws.cell(fila, 1, '="Combine:  "&IF(Inicio!C5="","________________",Inicio!C5)'); c.font = Font(name=FONT, bold=True, color=NAVY, size=10); c.alignment = IZQ
    ws.merge_cells(start_row=fila, start_column=c_ini, end_row=fila, end_column=c_fin)
    c = ws.cell(fila, c_ini, '="Fecha:  "&IF(Inicio!C7="","____________",Inicio!C7)'); c.font = Font(name=FONT, bold=True, color=NAVY, size=10); c.alignment = IZQ
    ws.merge_cells(start_row=fila, start_column=c_n, end_row=fila, end_column=c_prom)
    c = ws.cell(fila, c_n, "Coach evaluador:"); c.font = Font(name=FONT, bold=True, color=GRIS, size=9); c.alignment = Alignment(horizontal="right", vertical="center")
    ws.merge_cells(start_row=fila, start_column=c_est, end_row=fila, end_column=c_obs)
    for c in range(c_est, c_obs + 1):
        ws.cell(fila, c).border = Border(bottom=Side(style="medium", color=AQUA))
    if EJEMPLO: ws.cell(fila, c_est, "Coach Ejemplo").font = Font(name=FONT, color=NAVY, bold=True)
    # Leyenda de escala (fila 4)
    fila = 4
    ws.row_dimensions[fila].height = 20
    pos_ley = 2
    leyenda = [(e[0] + "  " + "★" * e[1], e[2], e[3]) for e in ESCALA]
    # repartir 5 chips en columnas B..(última-1)
    disponibles = list(range(1, ultima + 1))
    tramo = max(1, len(disponibles) // 5)
    for k, (txt, fondo, color) in enumerate(leyenda):
        a = disponibles[k * tramo]; b = disponibles[min(len(disponibles) - 1, (k + 1) * tramo - 1)] if k < 4 else disponibles[-1]
        ws.merge_cells(start_row=fila, start_column=a, end_row=fila, end_column=b)
        for c in range(a, b + 1): ws.cell(fila, c).fill = F(fondo)
        cel = ws.cell(fila, a, txt); cel.font = Font(name=FONT, bold=True, color=color, size=9); cel.alignment = CENTRO
    # Encabezados de tabla (filas 6 y 7)
    banda(ws, 6, 1, 3, "ATLETA", fondo=NAVY, color=AQUA, tam=9, alin=CENTRO)
    banda(ws, 6, c_ini, c_fin, "DRILLS DE LA POSICIÓN  ·  marca una opción por casilla", fondo=AQUA, color=NAVY, tam=9, alin=CENTRO)
    banda(ws, 6, c_n, c_estado, "CALIFICACIÓN GENERAL (automática)", fondo=PANEL, color=AQUA, tam=9, alin=CENTRO)
    banda(ws, 6, c_obs, c_obs, "NOTAS", fondo="475569", color=BLANCO, tam=9, alin=CENTRO)
    ws.row_dimensions[6].height = 18
    heads = [("#", NAVY, AQUA), ("Folio", NAVY, AQUA), ("Nombre", NAVY, AQUA)]
    heads += [(d[0], "0F766E", BLANCO) for d in drills]
    heads += [("Drills\nmarcados", PANEL, "CBD5E1"), ("Promedio", PANEL, "CBD5E1"), ("Estrellas\nPosition Drills", PANEL, AQUA), ("Estado", PANEL, "CBD5E1"), ("Observaciones del coach", "475569", BLANCO)]
    for i, (t, fondo, color) in enumerate(heads, 1):
        c = ws.cell(7, i, t); c.fill = F(fondo); c.font = Font(name=FONT, bold=True, color=color, size=9); c.alignment = CENTRO; c.border = BORDE
        if c_ini <= i <= c_fin:
            pass  # Sin comentarios de celda: exceljs (la app) no los lee bien. La descripción de cada drill está en 40yrd.mx/pruebas.
    ws.row_dimensions[7].height = 48
    anchos = {1: 4, 2: 10, 3: 28}
    for c in range(c_ini, c_fin + 1): anchos[c] = 14
    anchos.update({c_n: 9, c_prom: 9, c_est: 14, c_estado: 13, c_obs: 30})
    for c, w in anchos.items(): ws.column_dimensions[L(c)].width = w
    # Filas de atletas
    f0 = 8
    dv = dvm(); ws.add_data_validation(dv)
    rango_m = lambda r: f"{L(c_ini)}{r}:{L(c_fin)}{r}"
    for k in range(1, CAP + 1):
        r = f0 + k - 1
        clave = f'"{hoja}-{k}"'
        ws.cell(r, 1, k)
        ws.cell(r, 2, f'=IFERROR(INDEX(Inscritos!$A$4:$A${3+MAXI},MATCH({clave},Inscritos!$H$4:$H${3+MAXI},0)),"")')
        ws.cell(r, 3, f'=IFERROR(INDEX(Inscritos!$B$4:$B${3+MAXI},MATCH({clave},Inscritos!$H$4:$H${3+MAXI},0))&"  ("&INDEX(Inscritos!$C$4:$C${3+MAXI},MATCH({clave},Inscritos!$H$4:$H${3+MAXI},0))&")","")')
        rg = rango_m(r)
        ws.cell(r, c_n, f'=IF($B{r}="","",COUNTA({rg}))')
        suma = "+".join(f'COUNTIF({rg},"{e[0]}")*{e[1]}' for e in ESCALA)
        ws.cell(r, c_prom, f'=IF(OR($B{r}="",COUNTA({rg})=0),"",ROUND(({suma})/COUNTA({rg}),1))')
        ws.cell(r, c_est, f'=IF({L(c_prom)}{r}="","",REPT("★",ROUND({L(c_prom)}{r},0))&REPT("☆",5-ROUND({L(c_prom)}{r},0)))')
        ws.cell(r, c_estado, f'=IF($B{r}="","",IF(COUNTA({rg})={nd},"Completo","Faltan "&({nd}-COUNTA({rg}))))')
        dv.add(rg)
        alto = 21
        ws.row_dimensions[r].height = alto
        for c in range(1, ultima + 1):
            cel = ws.cell(r, c); cel.border = BORDE
            cel.alignment = IZQ if c in (3, c_obs) else CENTRO
            if c < c_ini: cel.font = Font(name=FONT, color=NAVY if c > 1 else GRIS, size=10 if c > 1 else 8, bold=(c == 3))
            elif c <= c_fin: cel.font = Font(name=FONT, size=9, bold=True, color=NAVY)
            elif c == c_est: cel.font = Font(name=FONT, size=13, bold=True, color=AQUA)
            elif c == c_prom: cel.font = Font(name=FONT, size=11, bold=True, color=NAVY)
            else: cel.font = Font(name=FONT, size=9, color=GRIS)
            if k % 2 == 0 and not (c_ini <= c <= c_fin): cel.fill = F("F8FAFC")
            if c_ini <= c <= c_fin: cel.fill = F("FFFFFF")
        ws.cell(r, c_prom).number_format = "0.0"
    ult = f0 + CAP - 1
    zona = f"{L(c_ini)}{f0}:{L(c_fin)}{ult}"
    for txt, est, fondo, color, _ in ESCALA:
        ws.conditional_formatting.add(zona, CellIsRule(operator="equal", formula=[f'"{txt}"'], fill=F(fondo), font=Font(color=color, bold=True)))
    # Casillas pendientes de un atleta presente: borde aqua claro
    ws.conditional_formatting.add(zona, FormulaRule(formula=[f'AND($B{f0}<>"",{L(c_ini)}{f0}="")'], fill=F(AQUA_CL)))
    est_z = f"{L(c_estado)}{f0}:{L(c_estado)}{ult}"
    ws.conditional_formatting.add(est_z, CellIsRule(operator="equal", formula=['"Completo"'], fill=F("D1FAE5"), font=Font(color="065F46", bold=True)))
    ws.conditional_formatting.add(est_z, FormulaRule(formula=[f'LEFT({L(c_estado)}{f0},6)="Faltan"'], fill=F("FEF3C7"), font=Font(color="92400E", bold=True)))
    # Guía del coach (debajo de la tabla)
    g = ult + 2
    banda(ws, g, 1, ultima, f"GUÍA DEL COACH  ·  Qué debe demostrar el atleta ({hoja})", fondo=NAVY, color=AQUA, tam=10, alto=20)
    g += 1
    mitad = max(c_fin, 4)
    for crit, desc in CRITERIOS[hoja]:
        ws.merge_cells(start_row=g, start_column=1, end_row=g, end_column=3)
        a = ws.cell(g, 1, crit); a.font = Font(name=FONT, bold=True, color="0F766E", size=9); a.alignment = IZQ; a.fill = F(AQUA_CL)
        ws.merge_cells(start_row=g, start_column=4, end_row=g, end_column=ultima)
        b = ws.cell(g, 4, desc); b.font = Font(name=FONT, color=NAVY, size=9); b.alignment = IZQ
        for c in range(1, ultima + 1): ws.cell(g, c).border = Border(bottom=Side(style="hair", color=LINEA))
        ws.row_dimensions[g].height = 18; g += 1
    g += 1
    ws.merge_cells(start_row=g, start_column=1, end_row=g, end_column=ultima)
    nota = ws.cell(g, 1, "Cómo se ejecuta cada drill: sección Pruebas en 40yrd.mx. Fuente: NFL Regional Combines – Tests and Drills (ejercicios y procedimiento). Criterios: documento 40 YRD.")
    nota.font = Font(name=FONT, italic=True, color=GRIS, size=8); nota.alignment = IZQ
    # Firma
    g += 2
    ws.cell(g, 2, "Firma del coach:").font = Font(name=FONT, bold=True, color=GRIS, size=9)
    for c in range(3, 5): ws.cell(g, c).border = Border(bottom=Side(style="medium", color=NAVY))
    ws.cell(g, c_n, "Revisó (Admin Combine):").font = Font(name=FONT, bold=True, color=GRIS, size=9)
    for c in range(c_est, c_obs + 1): ws.cell(g, c).border = Border(bottom=Side(style="medium", color=NAVY))
    ws.freeze_panes = ws.cell(f0, c_ini)
    ws.print_title_rows = "6:7"
    ws.print_area = f"A1:{L(ultima)}{g}"
    ws.page_setup.orientation = "landscape"; ws.page_setup.paperSize = ws.PAPERSIZE_LETTER
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 1
    ws.page_margins.left = ws.page_margins.right = 0.3; ws.page_margins.top = ws.page_margins.bottom = 0.4
    ws.oddFooter.center.text = f"40 YRD · Position Drills · {hoja} · Página &P de &N"
    ws.sheet_properties.tabColor = "0F766E"
    CONFIG.append((hoja, nd, L(c_n), L(c_prom), L(c_est), L(c_estado), f0))
    if EJEMPLO:
        n_ej = sum(1 for e in EJ if (lambda p: "DB" if p in ("CB","S","DB") else "DL" if p in ("DT","DE") else "RB-FB" if p=="RB" else "OL" if p.startswith("OL") else p)(e[2]) == hoja)
        for k in range(n_ej):
            for j in range(nd):
                if k == 1 and j == nd - 1: continue  # una casilla vacía para mostrar "Faltan 1"
                ws.cell(f0 + k, c_ini + j, random.choices([e[0] for e in ESCALA], weights=[3,4,3,1.5,0.5])[0])
        if n_ej: ws.cell(f0, c_obs, "Buen giro de cadera; asegurar el balón al terminar.")

# ================= RESUMEN =================
res = wb.create_sheet("Resumen", 2)
cols = [("Folio", 12), ("Nombre completo", 32), ("Posición", 12), ("Hoja", 9), ("Drills de la posición", 11), ("Drills marcados", 11), ("Promedio", 10), ("Estrellas Position Drills", 16), ("Estado", 14)]
encabezado(res, len(cols), "Calificación general por atleta  ·  esta hoja es la que se carga a la plataforma")
for i, (t, w) in enumerate(cols, 1):
    c = res.cell(3, i, t); c.fill = F(NAVY); c.font = Font(name=FONT, bold=True, color=AQUA, size=9); c.alignment = CENTRO; c.border = BORDE
    res.column_dimensions[L(i)].width = w
res.row_dimensions[3].height = 32
# tabla auxiliar en Config
cfg = wb.create_sheet("Config")
cfg.append(["Hoja", "Drills", "Col_Marcados", "Col_Promedio", "Col_Estrellas", "Col_Estado", "Fila_inicial"])
for row in CONFIG: cfg.append(list(row))
cfg.sheet_state = "hidden"
nG = len(CONFIG) + 1
look = lambda colidx, r: f'INDEX(Config!${colidx}$2:${colidx}${nG},MATCH($D{r},Config!$A$2:$A${nG},0))'
for r in range(4, 4 + MAXI):
    i = r
    res[f"A{r}"] = f'=IF(Inscritos!A{i}="","",Inscritos!A{i})'
    res[f"B{r}"] = f'=IF(Inscritos!B{i}="","",Inscritos!B{i})'
    res[f"C{r}"] = f'=IF(Inscritos!C{i}="","",Inscritos!C{i})'
    res[f"D{r}"] = f'=IF(Inscritos!F{i}="","",Inscritos!F{i})'
    res[f"E{r}"] = f'=IF(D{r}="","",{look("B", r)})'
    celda = lambda col: f'INDIRECT("\'"&$D{r}&"\'!"&{look(col, r)}&({look("G", r)}+Inscritos!G{i}-1))'
    res[f"F{r}"] = f'=IF(D{r}="","",{celda("C")})'
    res[f"G{r}"] = f'=IF(D{r}="","",{celda("D")})'
    res[f"H{r}"] = f'=IF(D{r}="","",{celda("E")})'
    res[f"I{r}"] = f'=IF(D{r}="","",{celda("F")})'
    for c in range(1, 10):
        cel = res.cell(r, c); cel.border = BORDE; cel.alignment = IZQ if c == 2 else CENTRO
        cel.font = Font(name=FONT, color=AQUA, size=13, bold=True) if c == 8 else Font(name=FONT, color=NAVY, size=10, bold=(c in (2, 7)))
        if r % 2 == 1: cel.fill = F("F8FAFC")
    res[f"G{r}"].number_format = "0.0"
zr = f"I4:I{3+MAXI}"
res.conditional_formatting.add(zr, CellIsRule(operator="equal", formula=['"Completo"'], fill=F("D1FAE5"), font=Font(color="065F46", bold=True)))
res.conditional_formatting.add(zr, FormulaRule(formula=['LEFT(I4,6)="Faltan"'], fill=F("FEF3C7"), font=Font(color="92400E", bold=True)))
res.freeze_panes = "A4"
res.sheet_properties.tabColor = AQUA
res.page_setup.orientation = "landscape"; res.sheet_properties.pageSetUpPr.fitToPage = True; res.page_setup.fitToWidth = 1; res.page_setup.fitToHeight = 0
res.print_title_rows = "3:3"
res.print_area = "A1:I103"
ins.print_area = "A1:E103"
ins.page_setup.orientation = "landscape"; ins.sheet_properties.pageSetUpPr.fitToPage = True; ins.page_setup.fitToWidth = 1; ins.page_setup.fitToHeight = 0

wb.move_sheet("Inscritos", -(len(wb.sheetnames) - 2))
wb.save(SALIDA)
print("OK", SALIDA, wb.sheetnames)
