```json
{"pico":{
"P":"Adultos (≥18 años) tratados con agonistas del receptor GLP-1 (con o sin diabetes tipo 2, con o sin obesidad)",
"I":"Uso de agonistas del receptor GLP-1 (semaglutida, liraglutida, dulaglutida, exenatida, lixisenatida, albiglutida). Tirzepatida (dual GLP-1/GIP) solo como análisis secundario, pendiente de confirmación",
"C":"Comparadores activos (iSGLT2, iDPP-4, sulfonilureas, insulina) o no uso de GLP-1",
"O":"Primario: incidencia de glaucoma (glaucoma primario de ángulo abierto, ángulo cerrado, hipertensión ocular), confirmada clínicamente o por códigos. Secundario: progresión del glaucoma (campo visual, RNFL, cirugía) y presión intraocular"},
"pubmed_query":"(\"Glucagon-Like Peptide-1 Receptor\"[MeSH Terms] OR \"Glucagon-Like Peptide 1\"[MeSH Terms] OR \"GLP-1 receptor agonist*\"[tiab] OR \"GLP-1 RA*\"[tiab] OR \"glucagon-like peptide-1\"[tiab] OR semaglutide[tiab] OR liraglutide[tiab] OR dulaglutide[tiab] OR exenatide[tiab] OR lixisenatide[tiab] OR albiglutide[tiab]) AND (\"Glaucoma\"[MeSH Terms] OR \"Ocular Hypertension\"[MeSH Terms] OR glaucoma*[tiab] OR \"ocular hypertension\"[tiab]) AND (\"2016/11/14\"[dp] : \"2026/11/14\"[dp])",
"fallback_query":"(\"Glucagon-Like Peptide-1 Receptor\"[MeSH Terms] OR \"Glucagon-Like Peptide 1\"[MeSH Terms] OR \"Incretins\"[MeSH Terms] OR GLP-1[tiab] OR GLP1[tiab] OR \"glucagon-like peptide\"[tiab] OR incretin*[tiab] OR semaglutide[tiab] OR liraglutide[tiab] OR dulaglutide[tiab] OR exenatide[tiab] OR lixisenatide[tiab] OR albiglutide[tiab] OR tirzepatide[tiab]) AND (\"Glaucoma\"[MeSH Terms] OR \"Ocular Hypertension\"[MeSH Terms] OR \"Intraocular Pressure\"[MeSH Terms] OR \"Optic Nerve Diseases\"[MeSH Terms] OR glaucoma*[tiab] OR \"intraocular pressure\"[tiab] OR \"ocular hypertension\"[tiab] OR \"retinal nerve fiber layer\"[tiab] OR neurodegeneration[tiab]) AND (\"2016/11/14\"[dp] : \"2026/11/14\"[dp])",
"inclusion":[
"Adultos ≥18 años tratados con un agonista del receptor GLP-1",
"Glaucoma, hipertensión ocular o progresión glaucomatosa como desenlace explícito y definido",
"Comparador activo o grupo sin GLP-1, claramente descrito",
"Reporta estimador de asociación (HR, OR, RR, IRR) con IC 95% o datos para calcularlo",
"Publicado entre 2016-11-14 y 2026-11-14",
"Texto completo disponible, en inglés o español"
],
"exclusion":[
"Estudios en animales, in vitro o preclínicos (solo contexto, no evidencia)",
"Desenlace principal distinto de glaucoma (retinopatía diabética, DMAE, NAION) sin datos de glaucoma separados",
"Series o reportes de casos con menos de 10 pacientes",
"Sin comparador (estudios de brazo único)",
"Glaucoma neovascular o secundario como único desenlace, salvo análisis separado",
"Cartas, editoriales, resúmenes de congreso y preprints sin revisión por pares",
"Cohortes duplicadas o solapadas: conservar la más completa y señalarlo",
"Tirzepatida como único fármaco del estudio (hasta que la Jefa confirme su inclusión)"
],
"study_types":[
"Revisiones sistemáticas y metaanálisis",
"Ensayos clínicos aleatorizados (incluidos análisis post hoc de ensayos cardiovasculares/metabólicos con datos oculares)",
"Estudios de cohorte retrospectivos o prospectivos con comparador activo (new-user, active-comparator)",
"Estudios de casos y controles anidados",
"Análisis de bases de datos poblacionales o de registros de salud (TriNetX, Medicare, registros nacionales)"
]}
```

## Hoja de asignación para el Investigador

**Alcance.** Pregunta: asociación entre uso de GLP-1 y glaucoma (incidencia primaria, progresión secundaria). La premisa de "glaucoma causado por GLP-1" no está demostrada y el efecto puede ser nulo, protector o de riesgo, así que el título de trabajo es neutro. Ventana: 2016-11-14 a 2026-11-14 (10 años exactos desde hoy). Máximo 25 artículos. Si la búsqueda principal supera ese tope, prioriza por diseño: RS/metaanálisis, luego ECA, luego cohortes con comparador activo y por último otras bases de datos.

**Recortes que he decidido (para tu conocimiento y la validación de la Jefa):**
- **Tirzepatida/duales GIP:** quedan fuera de la búsqueda principal y solo entran en la de respaldo. Es la opción más defendible porque mezclar moléculas con mecanismo distinto aumenta la heterogeneidad. Pendiente de confirmación.
- **NAION y retinopatía diabética:** quedan fuera de alcance, son temas distintos. Si aparecen, regístralos aparte como "tema adyacente" sin extraerlos.
- **Presión intraocular:** solo como desenlace secundario, por eso no está en la query principal pero sí en la de respaldo.

**Procedimiento.**
1. Ejecuta `pubmed_query`. Si devuelve menos de 10 registros relevantes tras cribado de título/resumen, pasa a `fallback_query` y documenta el cambio.
2. Verifica en PubMed que el encabezado MeSH de agonistas GLP-1 se resuelva como esperas. Si no existe como tal, repórtalo y mantén el texto libre.
3. Cribado en dos pasos (título/resumen, texto completo) con motivo de exclusión registrado.
4. Extracción por estudio: diseño, población, fármaco, comparador, definición de glaucoma (código o confirmación clínica), estimador con IC 95%, ajustes, seguimiento, fuente de datos y posible solapamiento de cohortes.
5. Riesgo de sesgo con ROBINS-I (cohortes) o RoB 2 (ECA), con atención a confusión por indicación, tiempo inmortal, sesgo de detección y comparador inadecuado.

**Entregables.**
- Lista de registros con PMID verificado (solo se cita lo recuperado; sin PMID, no se cita).
- Diagrama de flujo PRISMA con motivos de exclusión.
- Tabla de extracción y tabla de riesgo de sesgo.
- Síntesis separada en dos bloques: "lo que dicen las fuentes" e "interpretación", con nivel de evidencia y limitaciones.
- Recomendación sobre metaanálisis: solo si hay ≥3 estudios comparables en población, comparador y definición de desenlace. Si no, actualización narrativa estructurada.

**Calendario.** Tarea puntual, no recurrente. Propongo un entregable parcial (cribado y tabla de extracción) a los 3 días hábiles y el cierre a los 7. Después, revisión semanal de PubMed con la misma query para detectar estudios nuevos mientras el manuscrito esté en preparación.

**Criterio de cierre.** El trabajo está cerrado cuando: (a) todos los estudios incluidos tienen PMID verificado y estimador con comparador; (b) el riesgo de sesgo está evaluado en el 100% de los incluidos; (c) las limitaciones y la distinción hallazgo/interpretación están declaradas; (d) se señala cualquier afirmación "sin respaldo en las fuentes recuperadas".

**Pendiente de la Jefa:** confirmar si tirzepatida entra como análisis secundario y si la ventana de 10 años es definitiva. Todo lo anterior es borrador para revisión por un investigador/clínico humano.