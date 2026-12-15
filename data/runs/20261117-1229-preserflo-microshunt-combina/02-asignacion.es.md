```json
{"pico":{"P":"Adultos (≥18 años) con glaucoma (primario de ángulo abierto, pseudoexfoliativo u otros subtipos de ángulo abierto) y catarata coexistente, sometidos a cirugía filtrante con PreserFlo MicroShunt (InnFocus, MIDI-Arch; Santen)","I":"PreserFlo MicroShunt combinada con facoemulsificación (cirugía combinada en un tiempo)","C":"PreserFlo MicroShunt aislada (sola o en ojos pseudofáquicos o con facoemulsificación diferida/previa)","O":"Primarios: cambio absoluto/porcentual de PIO y de número de fármacos hipotensores a ≥12 meses; éxito quirúrgico según definición del estudio. Secundarios: complicaciones (hipotonía, cámara plana, desprendimiento coroideo, fallo/encapsulación de ampolla, exposición/erosión del dispositivo, endoftalmitis), needling y reintervenciones, agudeza visual."},
"pubmed_query":"((\"Glaucoma\"[MeSH Terms] OR glaucoma[tiab]) AND (\"Cataract\"[MeSH Terms] OR cataract[tiab])) AND (PreserFlo[tiab] OR \"Preserflo MicroShunt\"[tiab] OR MicroShunt[tiab] OR \"MIDI-Arch\"[tiab] OR \"InnFocus\"[tiab] OR \"SIBS microshunt\"[tiab]) AND (\"Phacoemulsification\"[MeSH Terms] OR phacoemulsification[tiab] OR phaco[tiab] OR \"combined surgery\"[tiab] OR \"combined procedure\"[tiab] OR \"cataract surgery\"[tiab]) AND (\"2021/11/17\"[Date - Publication] : \"2026/11/17\"[Date - Publication])",
"fallback_query":"(PreserFlo[tiab] OR MicroShunt[tiab] OR \"micro-shunt\"[tiab] OR \"MIDI-Arch\"[tiab] OR \"InnFocus\"[tiab]) AND (\"Glaucoma\"[MeSH Terms] OR glaucoma[tiab]) AND (phacoemulsification[tiab] OR phaco[tiab] OR combined[tiab] OR cataract[tiab] OR \"Cataract Extraction\"[MeSH Terms]) AND (\"2021/11/17\"[Date - Publication] : \"2026/11/17\"[Date - Publication])",
"inclusion":["Adultos ≥18 años con glaucoma y catarata coexistente","Intervención: PreserFlo MicroShunt + facoemulsificación en el mismo acto","Comparador: PreserFlo MicroShunt aislada (grupo comparador explícito) o análisis de subgrupos combinado vs. aislado","Seguimiento ≥12 meses","Reporta PIO y/o número de fármacos hipotensores y complicaciones","Publicados entre 17/11/2021 y 17/11/2026","Texto completo disponible en inglés o español"],
"exclusion":["Series de un solo brazo sin comparación combinado vs. aislado (salvo uso descriptivo, señalado como tal)","Otros dispositivos (XEN, iStent, Hydrus, trabeculectomía, etc.) sin datos separables de PreserFlo","Glaucoma pediátrico, congénito o neovascular, o ángulo cerrado sin datos separables","Seguimiento <12 meses","Casos clínicos aislados, cartas, editoriales, resúmenes de congreso, estudios en animales o ex vivo","Cohortes claramente solapadas con otra publicación incluida (se conserva la más completa)","Documentos sin PMID verificable"],
"study_types":["Ensayos clínicos aleatorizados","Estudios de cohortes comparativos (prospectivos y retrospectivos)","Estudios de casos y controles","Revisiones sistemáticas y metaanálisis previos (solo para cribado de referencias y contraste, no como fuente primaria de cifras)"]}
```

## Hoja de asignación para el Investigador

**Alcance.** Revisión sistemática sobre PreserFlo MicroShunt combinada con facoemulsificación vs. MicroShunt aislada en adultos con glaucoma y catarata, con resultados a ≥12 meses. Ventana: 17/11/2021–17/11/2026. Máximo 10 artículos. Ejecutar primero `pubmed_query`; si devuelve pocos resultados (<10 candidatos relevantes), usar `fallback_query` y anotarlo. Recorte aplicado por mí: acoto el comparador a MicroShunt aislada y excluyo otros dispositivos, porque es el recorte más defendible para la pregunta de no inferioridad. Si hay más de 10 elegibles, priorizar: (1) ECA, (2) cohortes comparativas prospectivas, (3) cohortes retrospectivas con mayor n y seguimiento.

**Estado de las fuentes.** A día de hoy no hay ningún PMID recuperado; no existe respaldo para cifra alguna. Nada se cita ni se cifra hasta tener los registros.

**Entregables.**
1. Registro de búsqueda: cadena usada, fecha, nº de resultados, cribado (flujo PRISMA).
2. Tabla de extracción por estudio (PMID, diseño, n por grupo, PIO basal y final, fármacos, definición de éxito, uso/dosis de mitomicina C, needling/reintervenciones, complicaciones por grupo, financiación, seguimiento).
3. Evaluación de riesgo de sesgo (RoB 2 para ECA, ROBINS-I para observacionales) y certeza GRADE por desenlace.
4. Valoración de solapamiento de cohortes y de heterogeneidad. Metaanálisis solo si es defendible; si no, síntesis estructurada con justificación.
5. Tabla de complicaciones por grupo, indicando infrarregistro posible.
6. Limitaciones explícitas (confusión por indicación, definiciones de éxito, no extrapolable a otros dispositivos).

**Criterio de cierre.** Toda cifra con PMID verificado; todo lo no respaldado marcado como "sin respaldo en las fuentes recuperadas"; distinción clara entre lo que dicen las fuentes y la interpretación; documento etiquetado como BORRADOR para revisión clínica humana. Si la búsqueda no arroja ningún estudio comparativo elegible, se cierra con ese hallazgo, sin forzar la síntesis.

**Pendientes para la Jefa/dirección.**
- Registro en PROSPERO: no consta; debe hacerse antes de la extracción formal. Lo dejo como pendiente, no como hecho.
- Idioma: Journal of Glaucoma publica en inglés según mi conocimiento; no lo he verificado. Confirmar instrucciones a autores antes de redactar en español.
- Con tope de 10 artículos, el cribado puede excluir estudios elegibles; la memoria debe declararlo.

**Calendario propuesto.** Búsqueda y cribado: 2 días. Extracción y sesgo: 3 días. Síntesis y borrador: 3 días. Revisión semanal de novedades en PubMed (alerta con la misma cadena) hasta el envío.