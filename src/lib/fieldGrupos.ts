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

/** Posiciones afines, en orden de preferencia, para que la sugerencia junte lo que tiene sentido (ej. QB con WR). */
const AFINES: Record<string, string[]> = {
  QB: ["WR", "TE", "RB"], WR: ["QB", "TE", "RB"], RB: ["TE", "QB", "WR"], TE: ["RB", "WR", "QB"],
  OL_TACKLE: ["OL_GUARD", "OL_CENTER", "DT"], OL_GUARD: ["OL_TACKLE", "OL_CENTER", "DT"], OL_CENTER: ["OL_GUARD", "OL_TACKLE", "DT"],
  DT: ["DE", "OL_GUARD", "OL_TACKLE"], DE: ["DT", "LB"], LB: ["DE", "S", "DT"],
  CB: ["S", "DB"], S: ["CB", "DB", "LB"], DB: ["CB", "S"],
};

const afinidad = (p: string, q: string) => {
  const k = Math.min(...[AFINES[p]?.indexOf(q) ?? -1, AFINES[q]?.indexOf(p) ?? -1].map((i) => (i < 0 ? 9 : i)));
  return k < 3 ? 3 - k : 0;
};

/**
 * Sugerencia de grupos balanceados en número (Checo): las posiciones van completas; primero se reparte de la
 * más numerosa a la menor al grupo con menos atletas y luego se mejora moviendo o intercambiando posiciones
 * para que los totales queden parejos y se junten posiciones afines (ej. QB con WR). El Admin la ajusta después.
 */
export function sugerirGrupos(conteos: Record<string, number>, n: number): GrupoConfig[] {
  const ng = Math.max(1, n);
  const pos = Object.entries(conteos).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p]) => p);
  // Semilla 1: posiciones en orden de familia (QB-WR-TE-RB · OL · DL-LB · DB) cortadas en tramos parejos.
  const ORDEN = ["QB", "WR", "TE", "RB", "OL_TACKLE", "OL_GUARD", "OL_CENTER", "DT", "DE", "LB", "S", "CB", "DB"];
  const fam = [...pos].sort((a, b) => (ORDEN.indexOf(a) + 1 || 99) - (ORDEN.indexOf(b) + 1 || 99));
  const total = fam.reduce((x, p) => x + conteos[p], 0);
  const semillaFam: number[] = [];
  let acum = 0;
  for (const p of fam) {
    const g = Math.min(ng - 1, Math.floor(((acum + conteos[p] / 2) / total) * ng));
    semillaFam[pos.indexOf(p)] = g;
    acum += conteos[p];
  }
  // Semilla 2: de la más numerosa a la menor, al grupo con menos atletas.
  const semillaLpt: number[] = [];
  const tot = Array(ng).fill(0);
  pos.forEach((p, i) => { const g = tot.indexOf(Math.min(...tot)); semillaLpt[i] = g; tot[g] += conteos[p]; });

  const costo = (asig: number[]) => {
    const t = Array(ng).fill(0);
    pos.forEach((p, i) => (t[asig[i]] += conteos[p]));
    let af = 0;
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) if (asig[i] === asig[j]) af += afinidad(pos[i], pos[j]);
    return 3 * (Math.max(...t) - Math.min(...t)) - af + (t.some((x) => x === 0) && pos.length >= ng ? 100 : 0);
  };
  const mejorar = (asig: number[]) => {
    let actual = costo(asig);
    for (let mejoro = true, vueltas = 0; mejoro && vueltas < 200; vueltas++) {
      mejoro = false;
      for (let i = 0; i < pos.length; i++) {
        for (let g = 0; g < ng; g++) {                     // mover una posición
          if (g === asig[i]) continue;
          const antes = asig[i]; asig[i] = g;
          const c = costo(asig);
          if (c < actual) { actual = c; mejoro = true; } else asig[i] = antes;
        }
        for (let j = i + 1; j < pos.length; j++) {        // intercambiar dos posiciones
          if (asig[i] === asig[j]) continue;
          [asig[i], asig[j]] = [asig[j], asig[i]];
          const c = costo(asig);
          if (c < actual) { actual = c; mejoro = true; } else [asig[i], asig[j]] = [asig[j], asig[i]];
        }
      }
    }
    return { asig, c: actual };
  };
  const a1 = mejorar(semillaFam), a2 = mejorar(semillaLpt);
  const asig = a1.c <= a2.c ? a1.asig : a2.asig;
  return Array.from({ length: ng }, (_, g) => ({ nombre: `G${g + 1}`, posiciones: pos.filter((_, i) => asig[i] === g) }))
    .sort((x, y) => (pos.indexOf(x.posiciones[0]) + 1 || 99) - (pos.indexOf(y.posiciones[0]) + 1 || 99))
    .map((g, k) => ({ ...g, nombre: `G${k + 1}` }));
}

/** Atletas por grupo según una configuración (para mostrar totales mientras se marcan posiciones). */
export const totalesPorGrupo = (grupos: GrupoConfig[], conteos: Record<string, number>) =>
  grupos.map((g) => g.posiciones.reduce((s, p) => s + (conteos[p] ?? 0), 0));
