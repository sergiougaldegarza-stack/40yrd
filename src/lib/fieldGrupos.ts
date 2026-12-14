/** Grupos de rotación de Field Record (sin dependencias del servidor). */
export interface GrupoConfig { nombre: string; posiciones: string[] }
export interface ConfigGrupos { grupos: GrupoConfig[]; tope: number | null }

export const SIN_GRUPO = "Sin grupo";

/** Asigna cada inscrito al primer grupo que tenga su posición; si un grupo rebasa el tope se parte en a, b, c… (por folio). */
export function generarGrupos(cfg: ConfigGrupos, inscritos: { id: string; posicion: string; folio: number }[]) {
  const porGrupo = new Map<string, typeof inscritos>();
  for (const i of [...inscritos].sort((a, b) => a.folio - b.folio)) {
    const g = cfg.grupos.find((x) => x.posiciones.includes(i.posicion))?.nombre ?? SIN_GRUPO;
    porGrupo.set(g, [...(porGrupo.get(g) ?? []), i]);
  }
  const asignacion = new Map<string, string>();
  for (const [nombre, lista] of porGrupo) {
    const partes = cfg.tope && cfg.tope > 0 && nombre !== SIN_GRUPO ? Math.ceil(lista.length / cfg.tope) : 1;
    const tam = Math.ceil(lista.length / partes); // partes parejas
    lista.forEach((i, k) => asignacion.set(i.id, partes > 1 ? `${nombre}${String.fromCharCode(97 + Math.floor(k / tam))}` : nombre));
  }
  return asignacion;
}

/** Orden natural de los grupos (G1, G1a, G1b, G2, …, Sin grupo al final). */
export const ordenarGrupos = (nombres: string[]) =>
  [...new Set(nombres)].sort((a, b) => (a === SIN_GRUPO ? 1 : b === SIN_GRUPO ? -1 : a.localeCompare(b, "es", { numeric: true })));

/** Etiqueta corta de posición para chips y hojas. */
export const POS_CORTA: Record<string, string> = { OL_TACKLE: "OT", OL_GUARD: "OG", OL_CENTER: "C" };
export const posCorta = (p: string) => POS_CORTA[p] ?? p;

/**
 * Sugerencia de grupos balanceados en número (Checo): reparte las posiciones completas, de la más numerosa
 * a la menor, siempre al grupo que lleva menos atletas. El Admin la ajusta después.
 */
export function sugerirGrupos(conteos: Record<string, number>, n: number): GrupoConfig[] {
  const grupos = Array.from({ length: Math.max(1, n) }, (_, k) => ({ nombre: `G${k + 1}`, posiciones: [] as string[], total: 0 }));
  const pos = Object.entries(conteos).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  for (const [p, c] of pos) {
    const g = grupos.reduce((m, x) => (x.total < m.total ? x : m));
    g.posiciones.push(p);
    g.total += c;
  }
  return grupos.map(({ nombre, posiciones }) => ({ nombre, posiciones }));
}

/** Atletas por grupo según una configuración (para mostrar totales mientras se marcan posiciones). */
export const totalesPorGrupo = (grupos: GrupoConfig[], conteos: Record<string, number>) =>
  grupos.map((g) => g.posiciones.reduce((s, p) => s + (conteos[p] ?? 0), 0));
