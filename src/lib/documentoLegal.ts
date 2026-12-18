/**
 * Documento legal unificado de 40 YRD, versión 1.0 (18 de diciembre de 2026).
 * Fuente: Claude Doc "40 YRD – Documento legal unificado de privacidad y consentimiento"
 * (https://claude.ai/artifact/KRzZUuW5be1QiUDX4m6etm), Partes I a V. El anexo de preguntas para el abogado
 * y los anexos operativos internos NO se publican. Si el documento cambia, se regenera este archivo y se sube VERSION_LEGAL.
 */
export const VERSION_LEGAL = "1.0-2026-12-18";
export const FECHA_LEGAL = "18 de diciembre de 2026";
export const TITULO_LEGAL = "Aviso de Privacidad, Consentimiento, Términos y Condiciones";

export type BloqueLegal = { t: "h2" | "h3" | "p" | "li"; v: string } | { t: "tabla"; v: string[][] };

/** Texto de la casilla única del Pre-registro (Parte III). */
export const TEXTO_CASILLA_PREREGISTRO = "He leído y acepto el Consentimiento integral, el Aviso de Privacidad y los Términos y Condiciones de 40 YRD. Declaro que soy el padre, madre o tutor legal del atleta (o el propio atleta, si es mayor de edad) y autorizo el tratamiento de sus datos, la publicación de su perfil y resultados, el uso de su imagen, la consulta y descarga de sus resultados por Coaches validados, que los Coaches le escriban por medio de la plataforma y el envío de comunicaciones de 40 YRD.";

/** Texto de aceptación de las Reglas para Coaches (Parte V). */
export const TEXTO_ACEPTACION_COACH = "Leí y acepto las Reglas para Coaches de 40 YRD. Usaré la información de los atletas solo para fines deportivos, la mantendré segura y confidencial, y no la venderé ni la compartiré fuera de los usos permitidos.";

/** Casilla única del registro de Coach: acepta todo el documento, incluidas las Reglas para Coaches (Checo 2026-12-18). */
export const TEXTO_CASILLA_COACH = `Leí y acepto el Aviso de Privacidad, los Términos y Condiciones y las Reglas para Coaches de 40 YRD. ${TEXTO_ACEPTACION_COACH.replace(/^Leí y acepto las Reglas para Coaches de 40 YRD\. /, "")}`;

export const DOCUMENTO_LEGAL: BloqueLegal[] = [
{
"t": "h2",
"v": "Parte I. Aviso de Privacidad Integral"
},
{
"t": "p",
"v": "Tratamiento de datos personales de atletas, madres, padres, tutores, Coaches y usuarios de la plataforma 40 YRD (40yrd.mx). Versión 1.0, última actualización 18 de diciembre de 2026."
},
{
"t": "tabla",
"v": [
[
"Dato",
"Valor"
],
[
"Responsable",
"Sergio Jesus Ugalde Garza"
],
[
"RFC",
"UAGS820720U93"
],
[
"Nombre comercial",
"40 YRD"
],
[
"Domicilio",
"Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750"
],
[
"Contacto de privacidad y ARCO",
"privacidad@40yrd.mx"
]
]
},
{
"t": "p",
"v": "Este Aviso se pone a disposición de las personas cuyos datos se recaban o tratan por medio de la plataforma 40 YRD, su pre-registro, los Combines (eventos de evaluación deportiva), sus pagos, comunicaciones y demás canales relacionados."
},
{
"t": "h3",
"v": "1. Identidad y domicilio del responsable"
},
{
"t": "p",
"v": "Sergio Jesus Ugalde Garza, con RFC UAGS820720U93, que opera comercialmente bajo el nombre 40 YRD (el \"Responsable\"), con domicilio en Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750, es responsable del tratamiento y protección de los datos personales que recaba conforme a este Aviso."
},
{
"t": "p",
"v": "Para cualquier asunto de privacidad, derechos ARCO o revocación del consentimiento, la persona titular o su representante puede escribir a privacidad@40yrd.mx, dirigido a Sergio Jesus Ugalde Garza, o presentar escrito en el domicilio señalado."
},
{
"t": "h3",
"v": "2. Marco normativo y principios"
},
{
"t": "p",
"v": "El tratamiento se realiza conforme a la Constitución Política de los Estados Unidos Mexicanos; la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP) publicada en el DOF el 20 de marzo de 2025; su normativa reglamentaria aplicable; y, tratándose de niñas, niños y adolescentes, la Ley General de los Derechos de Niñas, Niños y Adolescentes (LGDNNA), en particular lo relativo al interés superior de la niñez, intimidad, imagen y protección de datos."
},
{
"t": "p",
"v": "El Responsable observa los principios de licitud, finalidad, lealtad, consentimiento, calidad, proporcionalidad, información y responsabilidad, así como los deberes de seguridad y confidencialidad."
},
{
"t": "h3",
"v": "3. Objeto de la plataforma"
},
{
"t": "p",
"v": "40 YRD organiza Combines de football americano en México y opera una plataforma digital para mostrar el talento de los atletas. En la plataforma se crea el perfil del atleta, se registran sus medidas y resultados en las pruebas del Combine y en Position Drills, y se calculan puntuación, porcentajes, estrellas e historial."
},
{
"t": "p",
"v": "Con esa información la plataforma muestra un TOP 25, un Ranking por prueba, Récords Históricos, una tarjeta digital del atleta (Talent Card) y una comparación entre dos atletas (1 vs 1). Los Coaches aprobados pueden descargar los resultados oficiales de cada Combine (Coach Data) y escribir a los atletas."
},
{
"t": "h3",
"v": "4. Datos personales que se recaban"
},
{
"t": "tabla",
"v": [
[
"Titular",
"Datos",
"¿Se publican?"
],
[
"Atleta (registro)",
"Nombre completo, fecha de nacimiento, país, CURP (solo mexicanos) o pasaporte (solo extranjeros), correo, liga, categoría, equipo, posiciones, fotografía y link opcional a un video de highlights",
"Nombre, año de nacimiento, foto, liga, categoría, equipo, posición y link de highlights. CURP, pasaporte y fecha completa nunca"
],
[
"Atleta (medidas del Combine)",
"Estatura, peso, largo de brazo, largo de mano y envergadura (wingspan), tomadas en carpa cerrada",
"Sí, en el perfil"
],
[
"Atleta (resultados)",
"Marcas de las pruebas, calificación de Position Drills, puntuación, porcentajes, estrellas, ranking, distintivos e historial",
"Sí"
],
[
"Atleta (prueba no realizada)",
"Motivo por el que no hizo una prueba (por ejemplo, lesión o molestia)",
"No. En lo público solo se muestra “SD” (sin dato)"
],
[
"Atleta (inscripción al Combine)",
"Folio de inscripción, grupo asignado, método y estado de pago",
"No"
],
[
"Atleta (imagen en el evento)",
"Fotografías y video tomados durante el Combine",
"Solo en el perfil y en redes de 40 YRD, según la sección 9"
],
[
"Madre, padre o tutor",
"Nombre, relación con el atleta, correo electrónico y evidencia del consentimiento. No se pide CURP del tutor",
"No"
],
[
"Quien paga",
"Nombre y correo; datos de la orden de Mercado Pago (folio, monto, estado); comprobante de transferencia o foto del ticket de OXXO; datos fiscales si pide factura",
"No"
],
[
"Coach",
"Nombre, correo, país, ciudad, organización, puesto y credencial de su escuela, universidad u organización (imagen). No se pide INE ni teléfono",
"No"
],
[
"Coach (actividad)",
"Bitácora de descargas de Coach Data (quién, cuándo, qué Combine, dirección IP) y registro de mensajes enviados a atletas",
"No"
],
[
"Todos los usuarios",
"Dirección IP, sesiones, fecha y hora de acceso, dispositivo, navegador, registros de auditoría y cookies",
"No"
]
]
},
{
"t": "p",
"v": "**Clasificación.** Las medidas físicas y los resultados no son automáticamente datos sensibles; dependerá de si revelan o permiten inferir información de salud. El motivo de una prueba no realizada puede contener información de salud, por lo que se trata como dato restringido. Los comprobantes de pago y datos fiscales son datos patrimoniales o financieros. Si se determina que algún dato es sensible, se recabará el consentimiento expreso que la ley exija."
},
{
"t": "h3",
"v": "5. Finalidades del tratamiento"
},
{
"t": "p",
"v": "**Finalidades primarias**, necesarias para operar 40 YRD:"
},
{
"t": "li",
"v": "Crear y administrar las cuentas y perfiles de atletas, tutores y Coaches."
},
{
"t": "li",
"v": "Verificar identidad, edad y representación legal, y validar a los Coaches con su credencial."
},
{
"t": "li",
"v": "Inscribir al atleta en un Combine, cobrar la inscripción y validar pagos y comprobantes."
},
{
"t": "li",
"v": "Organizar el evento: asignar folio y grupo, avisar a cada inscrito su grupo y horario, y tomar medidas y marcas."
},
{
"t": "li",
"v": "Registrar resultados, calcular puntuación, estrellas y rankings, y publicar los Resultados Oficiales."
},
{
"t": "li",
"v": "Publicar el perfil deportivo autorizado, el TOP 25, el Ranking, la Talent Card digital y la comparación 1 vs 1."
},
{
"t": "li",
"v": "Permitir a los Coaches aprobados descargar Coach Data y enviar mensajes a los atletas por medio de la plataforma."
},
{
"t": "li",
"v": "Enviar correos operativos: confirmación de inscripción, aviso de grupo, Resultados Oficiales y avisos de la cuenta."
},
{
"t": "li",
"v": "Atender solicitudes y soporte, emitir facturas a quien las pida y cumplir obligaciones legales."
},
{
"t": "li",
"v": "Proteger la plataforma, prevenir fraudes y accesos automatizados, y mantener registros de auditoría."
},
{
"t": "li",
"v": "Conservar evidencia de avisos, consentimientos, revocaciones y solicitudes ARCO."
},
{
"t": "p",
"v": "**Finalidades secundarias**, opcionales:"
},
{
"t": "li",
"v": "Enviar comunicaciones de nuevos Combines, eventos, promociones y patrocinios de 40 YRD."
},
{
"t": "li",
"v": "Publicar fotografías y video del Combine en las redes sociales de 40 YRD."
},
{
"t": "p",
"v": "La persona titular o su tutor puede negarse a las finalidades secundarias en cualquier momento escribiendo a privacidad@40yrd.mx. La negativa no afecta las finalidades primarias."
},
{
"t": "p",
"v": "**Fuera de este Aviso:** la impresión, venta o intercambio de Talent Cards físicas, coleccionables u otros productos con la identidad del atleta requerirá una autorización separada, específica e informada."
},
{
"t": "h3",
"v": "6. Publicación y visibilidad"
},
{
"t": "p",
"v": "Con la autorización del tutor (o del atleta mayor de edad), el perfil es visible para cualquier persona, incluso sin cuenta. Muestra nombre, año de nacimiento, foto, liga, categoría, equipo, posición, link de highlights, medidas, resultados, estrellas, distintivos, ranking e historial. El atleta aparece también en el TOP 25, el Ranking por prueba y la sección Atletas."
},
{
"t": "p",
"v": "Los usuarios con sesión pueden comparar a dos atletas en 1 vs 1 y descargar esa comparación en imagen o PDF. La Talent Card digital del atleta se muestra en su perfil y puede descargarse."
},
{
"t": "p",
"v": "En lo público nunca se muestran CURP, pasaporte, fecha de nacimiento completa, datos de contacto del atleta o del tutor, el motivo de una prueba no realizada ni documentos. La publicación no es irrevocable: el Responsable retirará o restringirá información por solicitud, revocación, riesgo para el atleta o determinación legal."
},
{
"t": "h3",
"v": "7. Niñas, niños y adolescentes"
},
{
"t": "p",
"v": "Cuando el atleta es menor de edad, el consentimiento lo otorga quien ejerce la patria potestad o tutela, al generar el perfil en el pre-registro en línea. El Responsable tomará medidas razonables para verificar la identidad y representación de quien acepta, y considerará la opinión del atleta según su edad y madurez."
},
{
"t": "p",
"v": "La autorización del tutor no elimina las obligaciones del Responsable ni permite tratamientos contrarios al interés superior de la niñez. Se evitará difundir datos que generen riesgos de localización, contacto no deseado, discriminación, violencia o explotación."
},
{
"t": "p",
"v": "El día del Combine, las medidas se toman en una carpa cerrada, con una mujer del staff y con el tutor presente. Ningún integrante del staff debe quedarse a solas con un menor."
},
{
"t": "p",
"v": "Al cumplir 18 años, el atleta recibirá información sobre el tratamiento de sus datos y podrá decidir directamente si continúa con las finalidades que requieren consentimiento."
},
{
"t": "h3",
"v": "8. Coaches: Coach Data y mensajes"
},
{
"t": "p",
"v": "**Registro y validación.** Los Coaches se registran con su nombre, correo, país, ciudad, organización, puesto y la credencial de su escuela, universidad u organización. El Administrador General revisa la credencial y aprueba o rechaza la cuenta. La credencial es privada y solo la ve el Administrador General."
},
{
"t": "p",
"v": "**Coach Data.** Los Coaches aprobados pueden descargar un archivo Excel con los Resultados Oficiales de cada Combine. Solo incluye a los atletas con consentimiento vigente y contiene: nombre, año de nacimiento, ciudad, liga, equipo, posición, medidas, mejores marcas, puntuación, estrellas, Position Drills y link de highlights. No incluye CURP, pasaporte, fecha de nacimiento completa ni datos de contacto. Cada descarga queda en una bitácora (Coach, fecha y hora, Combine y dirección IP) que solo ve el Administrador General."
},
{
"t": "p",
"v": "**Mensajes.** Los Coaches aprobados pueden escribir a un atleta desde su perfil. El mensaje llega por correo al correo registrado en el pre-registro, que es el del tutor si el atleta es menor. El atleta no puede responder por la plataforma y el Coach no ve el correo del atleta ni del tutor; si la familia quiere responder, usa el medio de contacto que el Coach deje en su mensaje. Cada Coach puede enviar hasta 50 mensajes en 24 horas y los mensajes quedan registrados."
},
{
"t": "p",
"v": "**Reglas para Coaches.** Solo pueden usar la información con fines deportivos de identificación, evaluación y reclutamiento. No pueden redistribuirla, publicarla ni explotarla comercialmente. La validación de un Coach no le da propiedad sobre los datos."
},
{
"t": "h3",
"v": "9. El día del Combine"
},
{
"t": "p",
"v": "**Field Record.** El staff captura las marcas en tabletas en cada estación. Cada marca se ve en el perfil del atleta al momento, sin carácter oficial. Al día siguiente el Responsable publica los Resultados Oficiales y avisa por correo; solo entonces cuentan para el TOP 25, el Ranking, los distintivos y Coach Data. Las marcas tomadas ese día son las oficiales y no se revisan después."
},
{
"t": "p",
"v": "**Grupos.** Uno o dos días antes del evento, cada inscrito recibe por correo su folio, su nombre y su grupo. La lista completa de grupos, con folio, nombre completo y grupo de todos los atletas, la usa solo el staff el día del evento."
},
{
"t": "p",
"v": "**Fotografía y video.** El staff de 40 YRD toma fotografías y video durante el Combine para el perfil del atleta y para las redes sociales de 40 YRD (Instagram @40yrd.mx y TikTok @40.yrd). Además, podrá asistir un fotógrafo externo invitado, que toma fotos y las ofrece en venta a las familias. Ese fotógrafo será responsable de las fotos que tome y venda, y estará sujeto a las reglas que le fije 40 YRD."
},
{
"t": "h3",
"v": "10. Pagos"
},
{
"t": "p",
"v": "La inscripción se paga en línea antes del evento; no se aceptan pagos el mismo día."
},
{
"t": "li",
"v": "**Tarjeta y OXXO:** se pagan en Mercado Pago. 40 YRD nunca recibe ni guarda los datos de la tarjeta; solo recibe de Mercado Pago el folio de la orden, el monto y el estado del pago. En pagos en OXXO, el atleta puede subir una foto de su ticket."
},
{
"t": "li",
"v": "**Transferencia directa:** el atleta o tutor sube el comprobante (imagen o PDF) en la plataforma, y un administrador lo valida contra el banco antes de confirmar el pago. El comprobante puede mostrar el nombre de quien paga, su banco, parte de su número de cuenta y el monto."
},
{
"t": "li",
"v": "**Factura:** a quien la pida se le solicitan los datos fiscales necesarios para emitir el CFDI."
},
{
"t": "p",
"v": "Los comprobantes y tickets se guardan en un almacenamiento privado y solo los ven los administradores de 40 YRD."
},
{
"t": "h3",
"v": "11. Transferencias y remisiones"
},
{
"t": "p",
"v": "Los datos se comunican a proveedores que actúan por cuenta del Responsable (encargados), bajo contrato y confidencialidad:"
},
{
"t": "tabla",
"v": [
[
"Proveedor",
"Servicio"
],
[
"Vercel",
"Hospedaje del sitio 40yrd.mx"
],
[
"Supabase",
"Base de datos, cuentas de usuario y archivos (fotos, credenciales, comprobantes)"
],
[
"Resend",
"Envío de correos de la plataforma"
],
[
"ImprovMX",
"Reenvío de los correos que llegan a @40yrd.mx"
]
]
},
{
"t": "p",
"v": "Los datos se almacenan en Estados Unidos porque ahí están los servidores y las plataformas que soportan a 40 YRD: Vercel en Washington, D.C. (iad1), y Supabase y Resend en Virginia del Norte (us-east-1). ImprovMX, que reenvía los correos de contacto@40yrd.mx y privacidad@40yrd.mx, los procesa en Francia y Estados Unidos. Esto implica una transferencia internacional de datos a esos encargados, que operan con sus contratos estándar de protección de datos."
},
{
"t": "p",
"v": "Mercado Pago procesa los pagos con tarjeta y OXXO conforme a su propio aviso de privacidad. Los Coaches aprobados, nacionales o extranjeros, reciben los datos descritos en la sección 8. Cuando un destinatario actúe como responsable independiente, se cumplirá el régimen legal de transferencias. Los datos podrán comunicarse a autoridades competentes cuando exista requerimiento fundado y motivado."
},
{
"t": "h3",
"v": "12. Cookies y tecnologías similares"
},
{
"t": "p",
"v": "La plataforma utiliza cookies y almacenamiento local para mantener sesiones, recordar preferencias y proteger cuentas: una cookie de sesión de la cuenta y, solo en las tabletas del staff, una cookie firmada del Field Record que dura 36 horas y almacenamiento local para guardar capturas cuando no hay señal. Todas son necesarias para que la plataforma funcione; no se usan cookies de publicidad ni de analítica. Las personas pueden bloquear o eliminar cookies en su navegador, aunque algunas funciones podrían dejar de operar."
},
{
"t": "h3",
"v": "13. Medidas de seguridad"
},
{
"t": "p",
"v": "El Responsable adopta medidas administrativas, técnicas y físicas proporcionales al riesgo, en especial por tratarse de datos de menores. Entre ellas: permisos por rol (Administrador General, Administrador de Combine, Coach, Atleta), reglas de acceso en la base de datos, almacenamiento privado con enlaces temporales para fotos, credenciales y comprobantes, registros de auditoría, verificación contra accesos automatizados en los formularios y una clave del día con bloqueo por intentos para las tabletas del Field Record. Ante una vulneración que afecte significativamente los derechos de los titulares, se les informará conforme a la ley."
},
{
"t": "h3",
"v": "14. Conservación, bloqueo y supresión"
},
{
"t": "p",
"v": "Los datos se conservan solo mientras sean necesarios para las finalidades informadas y las obligaciones legales. El plazo general es de 3 años, con posibilidad de ampliarlo; los datos fiscales siguen el plazo que fija la ley. Plazos por tipo de dato:"
},
{
"t": "tabla",
"v": [
[
"Datos",
"Plazo"
],
[
"Perfil, medidas, resultados e historial deportivo",
"3 años desde la última actividad del atleta (su último Combine o su último acceso), con posibilidad de ampliarlo; antes, si el atleta o su tutor pide la cancelación"
],
[
"Datos del tutor y evidencia del consentimiento",
"Mientras se traten los datos del atleta y 3 años después, con posibilidad de ampliarlo, para aclaraciones o defensa legal"
],
[
"Credencial del Coach",
"Mientras su cuenta esté activa; se elimina si se rechaza o se da de baja"
],
[
"Comprobantes de pago, tickets de OXXO y datos fiscales",
"5 años, el plazo de conservación de la contabilidad que pide la legislación fiscal"
],
[
"Bitácora de Coach Data, registro de mensajes y registros de auditoría",
"3 años, con posibilidad de ampliarlo"
],
[
"Motivo de una prueba no realizada",
"El mismo que el resultado al que corresponde"
]
]
},
{
"t": "p",
"v": "Al vencer el plazo, los datos se bloquean y después se suprimen."
},
{
"t": "p",
"v": "El historial deportivo no implica una autorización irrevocable. Si procede una cancelación o revocación, el perfil sale de lo público, del ranking y de Coach Data, los datos se bloquean y después se suprimen, salvo obligación legal de conservarlos. Los archivos de Coach Data que un Coach ya descargó quedan sujetos a las reglas de la sección 8."
},
{
"t": "h3",
"v": "15. Derechos ARCO"
},
{
"t": "p",
"v": "La persona titular, o su representante, puede ejercer los derechos de Acceso, Rectificación, Cancelación y Oposición escribiendo a privacidad@40yrd.mx o en Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750. La solicitud debe incluir:"
},
{
"t": "li",
"v": "Nombre del titular y medio para recibir la respuesta."
},
{
"t": "li",
"v": "Documentos que acrediten identidad y, en su caso, representación."
},
{
"t": "li",
"v": "Descripción clara de los datos y del derecho que desea ejercer."
},
{
"t": "li",
"v": "Cualquier elemento que facilite localizar los datos."
},
{
"t": "p",
"v": "El Responsable comunicará su determinación dentro de los plazos de la LFPDPPP (20 días hábiles para responder y 15 días hábiles para hacerla efectiva, artículo 31). El ejercicio es gratuito, salvo costos legales de reproducción o envío."
},
{
"t": "h3",
"v": "16. Revocación del consentimiento y limitación del uso"
},
{
"t": "p",
"v": "El titular o su tutor puede revocar el consentimiento o limitar el uso de sus datos por privacidad@40yrd.mx. La revocación no tiene efectos retroactivos sobre tratamientos lícitos previos. Revocar una finalidad opcional no afecta las primarias. Para dejar de recibir comunicaciones promocionales basta usar el enlace de baja incluido en cada correo."
},
{
"t": "h3",
"v": "17. Cambios al Aviso"
},
{
"t": "p",
"v": "La versión vigente estará siempre en https://40yrd.mx/privacidad. Los cambios sustanciales se informarán por correo y en la plataforma, y se pedirá un nuevo consentimiento cuando la ley lo exija. Se conservan las versiones anteriores y la evidencia de qué versión aceptó cada titular."
},
{
"t": "h3",
"v": "18. Datos de contacto"
},
{
"t": "tabla",
"v": [
[
"Dato",
"Valor"
],
[
"Responsable",
"Sergio Jesus Ugalde Garza"
],
[
"RFC",
"UAGS820720U93"
],
[
"Domicilio",
"Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750"
],
[
"Encargado de datos personales",
"Sergio Jesus Ugalde Garza"
],
[
"Correo de privacidad y ARCO",
"privacidad@40yrd.mx"
],
[
"URL del Aviso",
"https://40yrd.mx/privacidad"
],
[
"Última actualización",
"18 de diciembre de 2026"
]
]
},
{
"t": "h2",
"v": "Parte II. Aviso de Privacidad Simplificado"
},
{
"t": "p",
"v": "Texto corto que se muestra en el pre-registro, junto a la casilla de consentimiento, con liga al Aviso Integral."
},
{
"t": "p",
"v": "Sergio Jesus Ugalde Garza, que opera como 40 YRD, con domicilio en Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750, es responsable de los datos personales que recaba en la plataforma 40yrd.mx, el pre-registro, los pagos y los Combines."
},
{
"t": "p",
"v": "**Datos que recabamos.** Identificación del atleta (CURP si es mexicano, pasaporte si es extranjero), perfil deportivo, link de highlights, medidas físicas, resultados, fotos y video del evento, datos de contacto del tutor, datos de pago y comprobantes, datos de validación de Coaches y datos técnicos de navegación."
},
{
"t": "p",
"v": "**Para qué los usamos.** Crear el perfil del atleta; inscribirlo y cobrar el Combine; organizar el evento y avisarle su grupo; registrar y publicar sus resultados, estrellas y rankings; mostrar su Talent Card; permitir que Coaches aprobados descarguen los resultados oficiales y le escriban; dar soporte y proteger la plataforma. De forma opcional, enviar promociones de 40 YRD y publicar fotos y video del evento en nuestras redes, a lo que puede negarse en cualquier momento."
},
{
"t": "p",
"v": "**Qué se publica.** Nombre, año de nacimiento, foto, liga, categoría, equipo, posición, link de highlights, medidas y resultados. Nunca se publican CURP, pasaporte, fecha de nacimiento completa, datos de contacto ni datos de pago."
},
{
"t": "p",
"v": "**Con quién se comparten.** Proveedores tecnológicos que operan la plataforma, Mercado Pago para pagos con tarjeta y OXXO, y Coaches validados por 40 YRD, nacionales o extranjeros."
},
{
"t": "p",
"v": "**Menores de edad.** El registro de un atleta menor requiere la autorización de quien ejerce la patria potestad o tutela."
},
{
"t": "p",
"v": "**Sus derechos.** Puede ejercer sus derechos ARCO, revocar su consentimiento o limitar el uso de sus datos escribiendo a privacidad@40yrd.mx."
},
{
"t": "p",
"v": "Consulte el Aviso de Privacidad Integral en https://40yrd.mx/privacidad. Versión 1.0 · Última actualización 18 de diciembre de 2026."
},
{
"t": "h2",
"v": "Parte III. Consentimiento integral y autorización"
},
{
"t": "p",
"v": "Este consentimiento se otorga en línea, sin firma física, marcando una sola casilla al generar el perfil del atleta en el pre-registro de 40 YRD. El texto completo se abre en una ventana y la casilla se habilita al cerrarla. Lo acepta el padre, madre o tutor cuando el atleta es menor de edad, o el propio atleta cuando es mayor de edad. Una hoja física firmada puede usarse solo como respaldo."
},
{
"t": "h3",
"v": "Texto de la casilla en el pre-registro"
},
{
"t": "li",
"v": "He leído y acepto el Consentimiento integral, el Aviso de Privacidad y los Términos y Condiciones de 40 YRD. Declaro que soy el padre, madre o tutor legal del atleta (o el propio atleta, si es mayor de edad) y autorizo el tratamiento de sus datos, la publicación de su perfil y resultados, el uso de su imagen, la consulta y descarga de sus resultados por Coaches validados, que los Coaches le escriban por medio de la plataforma y el envío de comunicaciones de 40 YRD."
},
{
"t": "p",
"v": "Sin marcar la casilla no se puede generar el perfil. La casilla enlaza a este documento completo en https://40yrd.mx/privacidad, que incluye los Términos y Condiciones (Parte IV)."
},
{
"t": "h3",
"v": "Fundamento"
},
{
"t": "tabla",
"v": [
[
"Ordenamiento",
"Disposiciones",
"Aplicación a 40 YRD"
],
[
"Constitución Política de los Estados Unidos Mexicanos",
"Artículos 1, 4, 6 y 16",
"Derechos humanos, interés superior de la niñez, privacidad y protección de datos"
],
[
"LFPDPPP (DOF 20-mar-2025)",
"Artículos 2 (definiciones), 5 a 13 (principios y consentimiento; art. 8 datos sensibles), 14 a 16 (aviso de privacidad), 18 a 20 (seguridad y confidencialidad), 21 a 31 (derechos ARCO y plazos), 35 y 36 (transferencias).",
"Principios, consentimiento, aviso de privacidad, seguridad, derechos ARCO y transferencias"
],
[
"Ley General de los Derechos de Niñas, Niños y Adolescentes",
"Artículos 2, 5, 6, 71, 76 a 81 y 102 a 104",
"Interés superior, autonomía progresiva, intimidad, imagen y deberes de quienes ejercen la patria potestad o tutela"
]
]
},
{
"t": "h3",
"v": "Declaraciones"
},
{
"t": "p",
"v": "En mi carácter de padre, madre o tutor legal del atleta menor de edad registrado en 40 YRD (o como atleta mayor de edad), declaro que cuento con las facultades legales para otorgar este consentimiento y que tuve acceso al Aviso de Privacidad Integral y a los Términos y Condiciones de la plataforma."
},
{
"t": "p",
"v": "Reconozco que 40 YRD organiza Combines de football americano y opera una plataforma digital que crea perfiles de atletas, publica sus resultados y facilita su vinculación con Coaches, equipos, ligas e instituciones deportivas, nacionales o extranjeras."
},
{
"t": "h3",
"v": "Primera. Tratamiento de datos personales"
},
{
"t": "p",
"v": "Autorizo a Sergio Jesus Ugalde Garza, responsable del tratamiento, a recabar, registrar, almacenar, consultar y utilizar los datos del atleta para su perfil, su inscripción a los Combines y la operación de 40 YRD: nombre, fecha de nacimiento, país, CURP (atletas mexicanos) o pasaporte (extranjeros), correo, liga, categoría, equipo, posición, fotografía, link de highlights, medidas físicas, resultados, calificaciones, rankings e historial."
},
{
"t": "h3",
"v": "Segunda. Publicación del perfil y resultados"
},
{
"t": "p",
"v": "Autorizo que el perfil del atleta sea público, incluso para personas sin cuenta, y que aparezca en el TOP 25, el Ranking por prueba y la sección Atletas. Se puede publicar: nombre, año de nacimiento, categoría, equipo, liga, posición, link de highlights, resultados, estrellas, distintivos, ranking e historial. También autorizo su Talent Card digital y que usuarios con sesión lo comparen con otros atletas en 1 vs 1 y descarguen esa comparación."
},
{
"t": "h3",
"v": "Tercera. Publicación de medidas físicas"
},
{
"t": "p",
"v": "Autorizo el tratamiento y la publicación de las medidas físicas tomadas en el Combine: estatura, peso, largo de brazo, largo de mano y envergadura (wingspan), para documentar sus características deportivas y compararlas dentro de su categoría."
},
{
"t": "h3",
"v": "Cuarta. Uso de imagen por 40 YRD"
},
{
"t": "p",
"v": "Autorizo a 40 YRD a tomar fotografías y video del atleta durante el Combine, y a usar su imagen en su perfil, en su Talent Card digital y física, y en las redes sociales y materiales de la marca 40 YRD (Instagram @40yrd.mx y TikTok @40.yrd), para difundir los eventos y resultados y proyectar al atleta. Esta autorización no es una cesión general de derechos de imagen ni permite usos comerciales distintos."
},
{
"t": "h3",
"v": "Quinta. Fotógrafo externo"
},
{
"t": "p",
"v": "Autorizo que un fotógrafo externo invitado por 40 YRD, tome fotografías del atleta durante el Combine y las ofrezca en venta a la familia del atleta. El fotógrafo no podrá usar esas fotos para otros fines ni venderlas a terceros. Puedo pedir que no se tomen o se eliminen fotos del atleta escribiendo a privacidad@40yrd.mx."
},
{
"t": "h3",
"v": "Sexta. Coaches: consulta, descarga y mensajes"
},
{
"t": "p",
"v": "Compartir la información deportiva del atleta con Coaches es la finalidad principal de 40 YRD, porque es una plataforma de proyección. Autorizo que los Coaches registrados y aprobados por 40 YRD, nacionales o extranjeros, consulten la información deportiva del atleta y descarguen en Excel (Coach Data) sus Resultados Oficiales: nombre, año de nacimiento, ciudad, liga, equipo, posición, medidas, marcas, puntuación, estrellas, Position Drills y link de highlights. Coach Data no incluye CURP, fecha de nacimiento completa ni datos de contacto."
},
{
"t": "p",
"v": "Autorizo también que esos Coaches escriban al atleta por medio de la plataforma. Los mensajes llegan al correo registrado en el pre-registro (el del tutor si el atleta es menor); el Coach no ve ese correo y la familia decide si le responde por el medio de contacto que el Coach deje. Los Coaches solo pueden usar la información con fines deportivos y no pueden redistribuirla."
},
{
"t": "h3",
"v": "Séptima. Comunicaciones de 40 YRD"
},
{
"t": "p",
"v": "Autorizo recibir los correos necesarios para la inscripción y el evento: confirmación, aviso de grupo y Resultados Oficiales. Autorizo también recibir comunicaciones sobre nuevos Combines, eventos, promociones y patrocinios de 40 YRD; de estas puedo darme de baja en cualquier momento sin afectar el perfil del atleta."
},
{
"t": "h3",
"v": "Octava. Reglas del Combine"
},
{
"t": "p",
"v": "Acepto que las marcas se capturan en tabletas durante el evento y se muestran en el perfil al momento, que las marcas tomadas ese día son las oficiales y no se revisan después, y que los Resultados Oficiales se publican al día siguiente. Si el atleta no realiza una prueba, se registra el motivo, que solo ven los administradores; en lo público aparece “SD” (sin dato). La lista completa de grupos, con nombre y grupo de cada atleta, la usa solo el staff."
},
{
"t": "h3",
"v": "Novena. Pagos"
},
{
"t": "p",
"v": "Reconozco que la inscripción se paga en línea con Mercado Pago (tarjeta u OXXO) o por transferencia directa, y autorizo que 40 YRD guarde el comprobante de transferencia o la foto del ticket de OXXO que yo suba, para validar el pago. 40 YRD no recibe los datos de mi tarjeta."
},
{
"t": "h3",
"v": "Décima. Usos no autorizados"
},
{
"t": "p",
"v": "Este consentimiento incluye la Talent Card física del atleta, con su imagen y resultados, como parte de su proyección. No autoriza ceder o vender la imagen, el nombre o la información del atleta a terceros para fines ajenos a 40 YRD."
},
{
"t": "h3",
"v": "Décima primera. Seguridad y conservación"
},
{
"t": "p",
"v": "El Responsable protegerá la información con medidas administrativas, técnicas y físicas acordes a la condición de menor de edad del atleta. Los datos se conservarán el tiempo necesario para las finalidades informadas. La permanencia de los resultados en el historial no es una autorización irrevocable."
},
{
"t": "h3",
"v": "Décima segunda. Derechos ARCO y revocación"
},
{
"t": "p",
"v": "Puedo ejercer los derechos de Acceso, Rectificación, Cancelación y Oposición, y revocar este consentimiento en todo o en parte, escribiendo a privacidad@40yrd.mx o en Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750. Si revoco, el perfil sale de lo público, del ranking y de Coach Data, y los datos se bloquean y después se suprimen. La revocación no afecta tratamientos lícitos anteriores."
},
{
"t": "h3",
"v": "Décima tercera. Representación legal y mayoría de edad"
},
{
"t": "p",
"v": "Comparezco en ejercicio de la patria potestad o tutela del atleta. Las decisiones sobre sus datos atenderán su interés superior y considerarán su opinión según su edad y madurez. Al cumplir 18 años, este consentimiento sigue vigente sin necesidad de renovarlo. El atleta podrá retirarlo o pedir la cancelación de su perfil en cualquier momento escribiendo a privacidad@40yrd.mx."
},
{
"t": "h3",
"v": "Décima cuarta. Aceptación electrónica"
},
{
"t": "p",
"v": "Declaro que leí este documento y que otorgo mi consentimiento de forma libre, específica, informada y voluntaria. Reconozco que marcar la casilla en el pre-registro es una manifestación de voluntad por medios electrónicos. La autorización queda vinculada a la versión 1.0 de este documento, publicada el 18 de diciembre de 2026."
},
{
"t": "h3",
"v": "Evidencia que guarda la plataforma"
},
{
"t": "p",
"v": "Por cada aceptación, 40 YRD guarda hoy: el atleta, el tipo de consentimiento, la versión del texto aceptado, el nombre de quien acepta, su relación con el atleta y la fecha y hora. Cada concepto cubierto (términos, aviso, imagen, Coaches y comunicaciones) se guarda por separado, aunque se acepte con una sola casilla, para poder revocar uno sin afectar a los demás. Si se adjunta una hoja física de respaldo, se guarda en almacenamiento privado."
},
{
"t": "h2",
"v": "Parte IV. Términos y Condiciones de uso"
},
{
"t": "p",
"v": "Versión 1.0, última actualización 18 de diciembre de 2026. Estos Términos regulan el uso de la plataforma 40 YRD (40yrd.mx) y la participación en los Combines que organiza Sergio Jesus Ugalde Garza, con nombre comercial 40 YRD, RFC UAGS820720U93 y domicilio en Andador Morelos 16, Colonia Centro, Tequisquiapan, Querétaro, C.P. 76750 (“40 YRD”)."
},
{
"t": "p",
"v": "El Aviso de Privacidad (Partes I y II) y el Consentimiento integral (Parte III) forman parte de estos Términos. Los tres se aceptan juntos con la casilla única del pre-registro."
},
{
"t": "h3",
"v": "1. Aceptación"
},
{
"t": "p",
"v": "Al marcar la casilla del pre-registro, la persona que registra al atleta acepta estos Términos, el Aviso de Privacidad y el Consentimiento integral. Si el atleta es menor de edad, los acepta en su nombre su padre, madre o tutor, quien responde por el uso que el menor haga de la plataforma. Quien solo navega las secciones públicas sin cuenta acepta los apartados 7, 9, 10 y 12."
},
{
"t": "h3",
"v": "2. Qué es 40 YRD"
},
{
"t": "p",
"v": "40 YRD organiza Combines de football americano en México: eventos donde se toman medidas y se hacen pruebas físicas (10 y 40 yardas, shuttle de 20 yardas, 3 conos, salto vertical, salto largo y press de banca) y Position Drills. Los resultados se publican en la plataforma, que calcula puntuación, estrellas y rankings y permite que Coaches aprobados consulten y descarguen los resultados oficiales."
},
{
"t": "p",
"v": "40 YRD no representa a los atletas ni es agencia de reclutamiento. No garantiza becas, contratos, selección ni lugares en equipos."
},
{
"t": "h3",
"v": "3. Cuentas"
},
{
"t": "li",
"v": "**Atletas.** Cada atleta tiene una sola cuenta, que se crea en el pre-registro. Entra con su CURP (mexicanos) o pasaporte (extranjeros) y su contraseña. El correo registrado es el del tutor si el atleta es menor."
},
{
"t": "li",
"v": "**Coaches.** Se registran con sus datos y la credencial de su escuela u organización. La cuenta queda pendiente hasta que 40 YRD la aprueba; 40 YRD puede rechazarla sin dar motivo."
},
{
"t": "li",
"v": "**Veracidad.** Quien registra una cuenta declara que los datos son verdaderos y se obliga a mantenerlos al día. Cada usuario cuida su contraseña y responde por lo que se haga con su cuenta."
},
{
"t": "li",
"v": "**Suspensión.** 40 YRD puede suspender o cancelar una cuenta con datos falsos, que incumpla estos Términos o que ponga en riesgo a otros usuarios, en especial a menores."
},
{
"t": "h3",
"v": "4. Inscripción a un Combine y pagos"
},
{
"t": "li",
"v": "Cada Combine se publica en la plataforma con su sede, fecha, cupo y precio. Los precios están en pesos mexicanos e incluyen IVA."
},
{
"t": "li",
"v": "El atleta queda inscrito cuando completa el pre-registro y su pago queda confirmado. No se aceptan inscripciones ni pagos el día del evento."
},
{
"t": "li",
"v": "Formas de pago: tarjeta u OXXO por Mercado Pago, en una sola exhibición, o transferencia directa con el folio de inscripción en el concepto o referencia. La transferencia se confirma cuando 40 YRD la valida contra su cuenta bancaria. Mientras se valida un pago, el lugar queda apartado por tiempo limitado."
},
{
"t": "li",
"v": "Las inscripciones cierran al llenarse el cupo o una semana antes del evento."
},
{
"t": "li",
"v": "Los atletas del equipo sede pueden tener un descuento, solo si aparecen en la lista de jugadores que entrega ese equipo. 40 YRD puede revisarlo y cobrar la diferencia si no procede."
},
{
"t": "li",
"v": "Quien necesite factura (CFDI) debe pedirla el día del Combine, en el registro, con sus datos fiscales."
},
{
"t": "h3",
"v": "5. Cancelaciones, reembolsos y cambios"
},
{
"t": "li",
"v": "Los pagos de inscripción no son reembolsables. Si el atleta no se presenta o no puede asistir, pierde el pago."
},
{
"t": "li",
"v": "Única excepción: si se avisa por escrito a contacto@40yrd.mx, con el folio de inscripción, al menos una semana antes del evento, se reembolsa el 50% de lo pagado."
},
{
"t": "li",
"v": "El evento se realiza aunque no se llegue a un mínimo de inscritos."
},
{
"t": "li",
"v": "Solo una tormenta eléctrica u otra causa de fuerza mayor que ponga en riesgo a los asistentes puede pausar o reprogramar el evento. Si se reprograma, la inscripción vale para la nueva fecha; si el atleta no puede asistir, aplican las mismas reglas de este apartado."
},
{
"t": "h3",
"v": "6. Reglas del día del Combine"
},
{
"t": "li",
"v": "El atleta debe llegar una hora antes de su horario, con ropa deportiva, tacos (cleats) y agua."
},
{
"t": "li",
"v": "Al registrarse se le asigna un grupo. Las medidas se toman en una carpa cerrada, con el tutor presente si es menor."
},
{
"t": "li",
"v": "En la zona de pruebas solo pueden estar los atletas y el staff. Madres, padres y acompañantes observan desde fuera. Los Coaches entran solo si se acreditan en el registro."
},
{
"t": "li",
"v": "Cada prueba tiene dos intentos y cuenta el mejor. Una falla o caída cuenta como intento."
},
{
"t": "li",
"v": "Si el atleta se lesiona o siente molestia, el paramédico decide si puede continuar. Las pruebas que no haga quedan sin dato (“SD”)."
},
{
"t": "li",
"v": "Las marcas que toma el staff ese día son las oficiales. Se capturan en vivo y los Resultados Oficiales se publican al día siguiente. Después de publicarse no hay revisión ni corrección de marcas."
},
{
"t": "li",
"v": "El atleta y sus acompañantes deben seguir las indicaciones del staff. 40 YRD puede retirar del evento a quien ponga en riesgo a otros o se comporte de forma agresiva, sin reembolso."
},
{
"t": "h3",
"v": "7. Puntuación, estrellas y rankings"
},
{
"t": "p",
"v": "La puntuación, las estrellas, el TOP 25, el Ranking, los distintivos y la comparación 1 vs 1 se calculan con los estándares de 40 YRD, tomados de referencias del Combine de la NFL. Son una referencia deportiva: no garantizan becas, reclutamiento, lugares en equipos ni oportunidades profesionales. 40 YRD puede ajustar sus fórmulas y estándares, y los rankings pueden cambiar."
},
{
"t": "p",
"v": "Los Position Drills los califica un coach de posición, drill por drill, con una escala de 1 a 5: Élite, Muy bueno, Aceptable, En desarrollo y No lo completa. La calificación general es el promedio y se muestra con sus propias estrellas. Hoy no forma parte de la puntuación del Combine."
},
{
"t": "h3",
"v": "8. Reglas para Coaches"
},
{
"t": "li",
"v": "Solo pueden usar la información de los atletas, incluida la que descarguen en Coach Data, con fines deportivos de identificación, evaluación y reclutamiento."
},
{
"t": "li",
"v": "No pueden publicar, vender, compartir ni entregar esa información a terceros, ni usarla con fines comerciales."
},
{
"t": "li",
"v": "Deben borrar los archivos descargados cuando ya no los necesiten para ese fin."
},
{
"t": "li",
"v": "Solo pueden contactar a los atletas por medio de la plataforma. Los mensajes a menores llegan al correo de su tutor. Se prohíbe el acoso, las promesas engañosas y cualquier contenido inapropiado. Cada Coach puede enviar hasta 50 mensajes en 24 horas."
},
{
"t": "li",
"v": "40 YRD registra las descargas y los mensajes, y puede suspender a un Coach que incumpla estas reglas. El detalle está en la Parte V, Reglas para Coaches."
},
{
"t": "h3",
"v": "9. Uso permitido de la plataforma"
},
{
"t": "p",
"v": "Nadie puede: suplantar a otra persona; registrar datos falsos; intentar entrar a cuentas o secciones sin permiso; copiar de forma masiva o automatizada la información de la plataforma; usar los datos de los atletas para fines distintos a los deportivos; ni publicar contenido ofensivo, ilegal o que dañe a un menor. El link de highlights solo puede apuntar a los sitios permitidos (YouTube, Hudl, Instagram, TikTok, Google Drive y Vimeo) y debe mostrar al propio atleta."
},
{
"t": "h3",
"v": "10. Propiedad intelectual"
},
{
"t": "p",
"v": "La marca 40 YRD, su logotipo, el diseño de la plataforma, la Talent Card, los textos y las fórmulas de puntuación pertenecen a 40 YRD. Los usuarios pueden descargar y compartir en redes la Talent Card de un atleta y las comparaciones 1 vs 1 para uso personal y no comercial, sin alterarlas. Quien sube una foto o un link declara que tiene derecho a hacerlo y permite a 40 YRD mostrarlo en la plataforma."
},
{
"t": "h3",
"v": "11. Responsabilidad"
},
{
"t": "p",
"v": "Las pruebas físicas implican riesgos propios del deporte, como esfuerzo intenso, caídas o lesiones. El tutor (o el atleta mayor de edad) declara que el atleta practica deporte, está en condiciones de salud para participar y, si es menor, asiste al evento acompañado de su padre, madre o tutor. No se pide certificado médico. 40 YRD cuenta con paramédico o fisioterapeuta durante el evento y responde de los daños que cause por su culpa o negligencia, conforme a la ley. 40 YRD no responde por objetos perdidos, por el uso que terceros hagan de información que un usuario compartió fuera de la plataforma, ni por fallas temporales del sitio ajenas a su control."
},
{
"t": "h3",
"v": "12. Cambios a estos Términos"
},
{
"t": "p",
"v": "40 YRD puede modificar estos Términos. La versión vigente estará siempre en https://40yrd.mx/privacidad. Los cambios importantes se avisarán por correo y en la plataforma, y cuando la ley lo exija se pedirá una nueva aceptación."
},
{
"t": "h3",
"v": "13. Ley aplicable y contacto"
},
{
"t": "p",
"v": "Estos Términos se rigen por las leyes federales de México. Para cualquier controversia, las partes se someten a los tribunales competentes de Querétaro, sin perjuicio de los derechos que la Ley Federal de Protección al Consumidor da a los consumidores ante la Procuraduría Federal del Consumidor (PROFECO). Dudas y solicitudes: contacto@40yrd.mx. Privacidad y derechos ARCO: privacidad@40yrd.mx."
},
{
"t": "h2",
"v": "Parte V. Reglas para Coaches"
},
{
"t": "p",
"v": "Estas reglas detallan la sección 8 de los Términos. Cada Coach debe aceptarlas antes de su primera descarga de Coach Data."
},
{
"t": "h3",
"v": "1. Cuenta y validación"
},
{
"t": "li",
"v": "El Coach declara que sus datos son verdaderos, que su credencial es auténtica y vigente, y que puede usar el correo de su organización. 40 YRD puede verificar la credencial con la institución."
},
{
"t": "li",
"v": "La cuenta es personal: no se comparten usuario, contraseña ni archivos. El Coach avisa si cambia de institución o de puesto."
},
{
"t": "h3",
"v": "2. Usos permitidos"
},
{
"t": "p",
"v": "El Coach puede consultar, comparar, descargar y usar los resultados oficiales para identificar talento, evaluar, dar seguimiento y valorar oportunidades de reclutamiento, selección o desarrollo deportivo. Contacta a las familias solo por el canal de mensajes de la plataforma."
},
{
"t": "h3",
"v": "3. Seguridad y usos prohibidos"
},
{
"t": "li",
"v": "Guarda los archivos en dispositivos y cuentas protegidos, no los sube a sitios públicos ni a cuentas compartidas y descarga solo lo necesario. Avisa a 40 YRD de cualquier pérdida o acceso indebido."
},
{
"t": "li",
"v": "No vende, licencia, intercambia ni publica la información. No la entrega a terceros no autorizados ni la usa para publicidad, apuestas o fines comerciales. No intenta obtener datos ocultos."
},
{
"t": "li",
"v": "Si la institución del Coach decide por su cuenta para qué usa los datos, cumple sus propias obligaciones de privacidad."
},
{
"t": "h3",
"v": "4. Trato con menores"
},
{
"t": "li",
"v": "Los mensajes a menores llegan al correo del tutor. El Coach no contacta a un menor fuera de la plataforma, no le pide ocultar la comunicación y no le pide datos sensibles ni imágenes privadas."
},
{
"t": "li",
"v": "Describe las oportunidades con veracidad y no promete becas, contratos, viajes ni selección que no estén confirmados. Todo proceso posterior incluye a la familia o al tutor."
},
{
"t": "li",
"v": "Puede enviar hasta 50 mensajes en 24 horas."
},
{
"t": "h3",
"v": "5. Conservación y borrado"
},
{
"t": "li",
"v": "Conserva los archivos solo mientras dure el proceso deportivo. Al terminar, borra copias, adjuntos y archivos compartidos."
},
{
"t": "li",
"v": "Si un atleta revoca su consentimiento o 40 YRD le pide retirar un registro, deja de usarlo."
},
{
"t": "h3",
"v": "6. Registro y sanciones"
},
{
"t": "p",
"v": "40 YRD registra las descargas y los mensajes. Puede pedir explicación de una descarga, limitar, suspender o cancelar el acceso y avisar a la institución. Un incumplimiento grave lleva a suspensión inmediata, borrado de archivos y las acciones legales que correspondan."
},
{
"t": "h3",
"v": "Texto de aceptación del Coach"
},
{
"t": "p",
"v": "“Leí y acepto las Reglas para Coaches de 40 YRD. Usaré la información de los atletas solo para fines deportivos, la mantendré segura y confidencial, y no la venderé ni la compartiré fuera de los usos permitidos.”"
}
];

/** Bloques de una Parte ("Parte I" … "Parte V"), incluido su título. */
export function partesLegales(...prefijos: string[]): BloqueLegal[] {
  const out: BloqueLegal[] = [];
  let dentro = false;
  for (const b of DOCUMENTO_LEGAL) {
    if (b.t === "h2") dentro = prefijos.some((p) => (b.v as string).startsWith(p + "."));
    if (dentro) out.push(b);
  }
  return out;
}
