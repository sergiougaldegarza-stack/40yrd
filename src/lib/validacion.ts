import { z } from "zod";
import { POSICIONES } from "./scoring";

export const CURP_RE = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z0-9]\d$/;

export function edadEn(fechaNac: string, hoy = new Date()) {
  const n = new Date(fechaNac + "T12:00:00");
  let e = hoy.getFullYear() - n.getFullYear();
  const m = hoy.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) e--;
  return e;
}

const texto = (max = 150) => z.string().trim().min(1, "Campo obligatorio").max(max);
const opcional = z.string().trim().optional().transform((v) => (v ? v : undefined));

export const esquemaPreregistro = z
  .object({
    nombre_completo: texto(150),
    tipo_documento: z.enum(["CURP", "PASAPORTE"]),
    numero_documento: z.string().trim().toUpperCase().min(5, "Documento incompleto").max(30),
    fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
    pais: z.string().trim().length(2).toUpperCase(),
    ciudad: opcional,
    highlights_url: opcional,
    liga_id: z.coerce.number().int().positive("Elige tu liga"),
    categoria_id: z.coerce.number({ message: "Elige tu categoría" }).int().positive("Elige tu categoría"),
    equipo_id: opcional,
    equipo_nuevo: opcional,
    posicion_principal: z.enum(POSICIONES, { message: "Elige tu posición principal" }),
    posicion_secundaria: z.enum(POSICIONES).optional().or(z.literal("").transform(() => undefined)),
    correo: z.string().trim().toLowerCase().email("Correo no válido"),
    tipo_correo: z.enum(["Atleta", "Padre", "Madre", "Tutor"]),
    tutor_nombre: opcional,
    tutor_relacion: opcional,
    tutor_curp: opcional,
    contrasena: z.string().min(10, "Mínimo 10 caracteres").regex(/[a-zA-Z]/, "Debe tener letras").regex(/\d/, "Debe tener números"),
    confirma: z.string(),
    acepta_terminos: z.literal("on", { message: "Debes aceptar los Términos de Uso" }),
    acepta_aviso: z.literal("on", { message: "Debes aceptar el Aviso de Privacidad" }),
    acepta_imagen: z.literal("on").optional(),
    acepta_coaches: z.literal("on").optional(),
    acepta_comunicaciones: z.literal("on").optional(),
  })
  .superRefine((d, ctx) => {
    if (!d.equipo_id && !d.equipo_nuevo) ctx.addIssue({ code: "custom", path: ["equipo_id"], message: "Elige tu equipo" });
    if (d.tipo_documento === "CURP" && !CURP_RE.test(d.numero_documento))
      ctx.addIssue({ code: "custom", path: ["numero_documento"], message: "La CURP debe tener 18 caracteres válidos" });
    if (new Date(d.fecha_nacimiento) > new Date())
      ctx.addIssue({ code: "custom", path: ["fecha_nacimiento"], message: "La fecha no puede ser futura" });
    if (d.posicion_secundaria && d.posicion_secundaria === d.posicion_principal)
      ctx.addIssue({ code: "custom", path: ["posicion_secundaria"], message: "Debe ser distinta de la principal" });
    if (d.contrasena !== d.confirma) ctx.addIssue({ code: "custom", path: ["confirma"], message: "Las contraseñas no coinciden" });
    const menor = edadEn(d.fecha_nacimiento) < 18;
    if (menor && d.tipo_correo === "Atleta")
      ctx.addIssue({ code: "custom", path: ["tipo_correo"], message: "Si eres menor de edad, usa el correo de tu padre, madre o tutor" });
    if (d.tipo_correo !== "Atleta") {
      if (!d.tutor_nombre) ctx.addIssue({ code: "custom", path: ["tutor_nombre"], message: "Nombre del tutor obligatorio" });
      if (!d.tutor_relacion) ctx.addIssue({ code: "custom", path: ["tutor_relacion"], message: "Relación obligatoria" });
    }
    if (d.tutor_curp && !CURP_RE.test(d.tutor_curp.toUpperCase()))
      ctx.addIssue({ code: "custom", path: ["tutor_curp"], message: "CURP del tutor no válida" });
    if (!d.equipo_id && !d.equipo_nuevo)
      ctx.addIssue({ code: "custom", path: ["equipo_id"], message: "Elige tu equipo o escribe uno nuevo" });
  });

/** Registro de Coach (Checo 2026-12-14): solo credencial de su escuela u organización, sin INE. */
export const PUESTOS_COACH = ["Head Coach", "Coordinador ofensivo", "Coordinador defensivo", "Coach de posición", "Otro"] as const;
export const esquemaCoach = z
  .object({
    nombre: texto(150),
    correo: z.string().trim().toLowerCase().email("Correo no válido").max(150),
    pais: z.string().trim().length(2).toUpperCase(),
    ciudad: texto(80),
    organizacion: texto(150),
    puesto: z.enum(PUESTOS_COACH, { message: "Elige tu puesto" }),
    contrasena: z.string().min(10, "Mínimo 10 caracteres").regex(/[a-zA-Z]/, "Debe tener letras").regex(/\d/, "Debe tener números"),
    confirma: z.string(),
    acepta_todo: z.literal("on", { message: "Debes aceptar el consentimiento" }),
  })
  .superRefine((d, ctx) => {
    if (d.contrasena !== d.confirma) ctx.addIssue({ code: "custom", path: ["confirma"], message: "Las contraseñas no coinciden" });
  });
