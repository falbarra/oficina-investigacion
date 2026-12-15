```json
{"pico":{"P":"Niños y adolescentes (aprox. 4-18 años) con miopía (cicloplejía; equivalente esférico ≤ -0,50 D) o premiopía, de cualquier etnia","I":"Atropina tópica oftálmica a baja dosis (≤0,05% como foco; se registran también 0,01%-0,1% para análisis por dosis), en monoterapia o combinada con otra intervención de control de miopía","C":"Placebo/vehículo; otras intervenciones de control de miopía (ortoqueratología, lentes de desenfoque, lentes de contacto multifocales, luz roja, tiempo al aire libre); o comparación entre concentraciones de atropina","O":"Primarios: progresión del equivalente esférico bajo cicloplejía (D) y elongación de la longitud axial (mm). Secundarios: seguridad (fotofobia, midriasis, acomodación, calidad de vida, eventos adversos), efecto rebote tras la retirada y seguimiento ≥12 meses"},
"pubmed_query":"(\"Atropine\"[MeSH Terms] OR atropine[tiab]) AND (\"Myopia\"[MeSH Terms] OR myopi*[tiab] OR \"refractive error\"[tiab] OR \"axial length\"[tiab] OR \"axial elongation\"[tiab]) AND (\"Child\"[MeSH Terms] OR \"Adolescent\"[MeSH Terms] OR child*[tiab] OR pediatric*[tiab] OR paediatric*[tiab] OR adolescen*[tiab] OR school*[tiab]) AND (\"low-dose\"[tiab] OR \"low dose\"[tiab] OR \"0.01%\"[tiab] OR \"0.025%\"[tiab] OR \"0.05%\"[tiab] OR dilute*[tiab] OR progression[tiab] OR rebound[tiab] OR \"myopia control\"[tiab]) AND (\"Randomized Controlled Trial\"[Publication Type] OR \"Systematic Review\"[Publication Type] OR \"Meta-Analysis\"[Publication Type] OR randomized[tiab] OR randomised[tiab] OR placebo[tiab]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication]) AND (English[Language] OR Spanish[Language])",
"fallback_query":"(atropine[tiab] OR \"Atropine\"[MeSH Terms]) AND (myopi*[tiab] OR \"Myopia\"[MeSH Terms]) AND (child*[tiab] OR pediatric*[tiab] OR adolescen*[tiab] OR \"Child\"[MeSH Terms]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication])",
"inclusion":["Niños/adolescentes ≤18 años con miopía o premiopía","Atropina tópica a baja dosis (≤0,1%; foco ≤0,05%) como intervención","Comparador: placebo, otra intervención de control de miopía u otra concentración de atropina","Desenlace de refracción (cicloplejía) y/o longitud axial, medidos por separado","Seguimiento ≥12 meses (se anota si hay fase de retirada/rebote)","Publicados entre 16/11/2021 y 16/11/2026, en inglés o español","Texto completo disponible y PMID verificable"],
"exclusion":["Adultos o población mixta sin datos separados de niños","Atropina a dosis ≥0,5% como único enfoque, o uso no miópico (ambliopía, uveítis, cicloplejía diagnóstica)","Miopía secundaria/patológica por causa sindrómica o degenerativa como población única","Estudios sin grupo comparador (series de casos, reportes de caso)","Solo resumen de congreso, cartas, editoriales, estudios en animales","Desenlaces sin separar refracción y longitud axial, o seguimiento <12 meses sin justificación","Duplicados o publicaciones secundarias del mismo ensayo sin datos nuevos"],
"study_types":["Revisiones sistemáticas y metaanálisis de ECA (prioridad 1, para contexto y localización de ensayos)","Ensayos clínicos aleatorizados con placebo (prioridad 1)","ECA con comparadores activos o terapia combinada (prioridad 2)","Seguimientos de ECA con fase de retirada/rebote (prioridad 2)","Cohortes prospectivas grandes solo para seguridad a largo plazo (prioridad 3)"]}
```

## Hoja de asignación para el Investigador

**Aviso previo:** el tema pide una revisión sistemática, pero esta tanda está limitada a **6 artículos**. Eso sirve para un **barrido exploratorio/de mapeo**, no para la revisión sistemática completa. La SR formal requiere búsqueda exhaustiva, protocolo registrado (PROSPERO) y cribado por duplicado. Lo digo para que nadie confunda esta fase con el estudio final.

**Recortes que he decidido (defendibles, modificables por la Jefa):**
- Edad ≤18 años; dosis foco ≤0,05%, con 0,1% admitido para comparar dosis.
- Refracción (cicloplejía) y longitud axial se extraen **siempre por separado**.
- Ventana 16/11/2021–16/11/2026; inglés y español.
- Prioridad de selección de los 6: primero SR/MA recientes y ECA con placebo; asegurar al menos 1 estudio que aborde **rebote/retirada** y 1 sobre **seguridad**.

**Entregables:**
1. Ejecutar `pubmed_query`; si devuelve <15 registros útiles, pasar a `fallback_query` y anotarlo.
2. Registrar fecha de búsqueda, base, cadena exacta y nº de resultados (insumo PRISMA).
3. Tabla de los 6 artículos seleccionados con **PMID verificado**, diseño, población, concentración, comparador, duración, desenlaces (refracción/longitud axial por separado), seguridad, rebote, financiación/conflictos.
4. Nivel de evidencia y riesgo de sesgo preliminar (orientativo, RoB 2) por estudio.
5. Separar explícitamente **lo que dice la fuente** de **la interpretación**, y marcar "sin respaldo en las fuentes recuperadas" lo que no esté cubierto.
6. Lista de huecos: dosis óptima, duración, retirada, diferencias por etnia, terapias combinadas.

**Criterio de cierre:** 6 artículos con PMID verificado y tabla completa, búsqueda documentada, huecos listados y cobertura de al menos rebote y seguridad. No se cita nada sin PMID; no se inventan cifras. Todo es **borrador para revisión clínica humana**.

**Calendario:** entrega única en esta tanda; después propongo seguimiento **semanal** de nuevas publicaciones con la misma cadena hasta registrar el protocolo. Pendiente de la Jefa: confirmar si se registra el protocolo en PROSPERO antes de ampliar el tope de 6.