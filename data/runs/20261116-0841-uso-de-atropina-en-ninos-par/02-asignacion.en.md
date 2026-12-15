```json
{"pico":{"P":"Niños y adolescentes (aprox. 4-18 años) con miopía (cicloplejía; equivalente esférico ≤ -0,50 D) o premiopía, de cualquier etnia","I":"Atropina tópica oftálmica a baja dosis (≤0,05% como foco; se registran también 0,01%-0,1% para análisis por dosis), en monoterapia o combinada con otra intervención de control de miopía","C":"Placebo/vehículo; otras intervenciones de control de miopía (ortoqueratología, lentes de desenfoque, lentes de contacto multifocales, luz roja, tiempo al aire libre); o comparación entre concentraciones de atropina","O":"Primarios: progresión del equivalente esférico bajo cicloplejía (D) y elongación de la longitud axial (mm). Secundarios: seguridad (fotofobia, midriasis, acomodación, calidad de vida, eventos adversos), efecto rebote tras la retirada y seguimiento ≥12 meses"},
"pubmed_query":"(\"Atropine\"[MeSH Terms] OR atropine[tiab]) AND (\"Myopia\"[MeSH Terms] OR myopi*[tiab] OR \"refractive error\"[tiab] OR \"axial length\"[tiab] OR \"axial elongation\"[tiab]) AND (\"Child\"[MeSH Terms] OR \"Adolescent\"[MeSH Terms] OR child*[tiab] OR pediatric*[tiab] OR paediatric*[tiab] OR adolescen*[tiab] OR school*[tiab]) AND (\"low-dose\"[tiab] OR \"low dose\"[tiab] OR \"0.01%\"[tiab] OR \"0.025%\"[tiab] OR \"0.05%\"[tiab] OR dilute*[tiab] OR progression[tiab] OR rebound[tiab] OR \"myopia control\"[tiab]) AND (\"Randomized Controlled Trial\"[Publication Type] OR \"Systematic Review\"[Publication Type] OR \"Meta-Analysis\"[Publication Type] OR randomized[tiab] OR randomised[tiab] OR placebo[tiab]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication]) AND (English[Language] OR Spanish[Language])",
"fallback_query":"(atropine[tiab] OR \"Atropine\"[MeSH Terms]) AND (myopi*[tiab] OR \"Myopia\"[MeSH Terms]) AND (child*[tiab] OR pediatric*[tiab] OR adolescen*[tiab] OR \"Child\"[MeSH Terms]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication])",
"inclusion":["Niños/adolescentes ≤18 años con miopía o premiopía","Atropina tópica a baja dosis (≤0,1%; foco ≤0,05%) como intervención","Comparador: placebo, otra intervención de control de miopía u otra concentración de atropina","Desenlace de refracción (cicloplejía) y/o longitud axial, medidos por separado","Seguimiento ≥12 meses (se anota si hay fase de retirada/rebote)","Publicados entre 16/11/2021 y 16/11/2026, en inglés o español","Texto completo disponible y PMID verificable"],
"exclusion":["Adultos o población mixta sin datos separados de niños","Atropina a dosis ≥0,5% como único enfoque, o uso no miópico (ambliopía, uveítis, cicloplejía diagnóstica)","Miopía secundaria/patológica por causa sindrómica o degenerativa como población única","Estudios sin grupo comparador (series de casos, reportes de caso)","Solo resumen de congreso, cartas, editoriales, estudios en animales","Desenlaces sin separar refracción y longitud axial, o seguimiento <12 meses sin justificación","Duplicados o publicaciones secundarias del mismo ensayo sin datos nuevos"],
"study_types":["Revisiones sistemáticas y metaanálisis de ECA (prioridad 1, para contexto y localización de ensayos)","Ensayos clínicos aleatorizados con placebo (prioridad 1)","ECA con comparadores activos o terapia combinada (prioridad 2)","Seguimientos de ECA con fase de retirada/rebote (prioridad 2)","Cohortes prospectivas grandes solo para seguridad a largo plazo (prioridad 3)"]}
```

## Assignment Sheet for the Researcher

**Preliminary notice:** the topic calls for a systematic review, but this batch is limited to **6 articles**. That is suitable for an **exploratory/mapping sweep**, not for the full systematic review. A formal SR requires an exhaustive search, a registered protocol (PROSPERO), and duplicate screening. I am stating this so that no one mistakes this phase for the final study.

**Scope restrictions I have decided on (defensible, modifiable by the Chief):**
- Age ≤18 years; focus dose ≤0.05%, with 0.1% admitted for dose comparison.
- Refraction (cycloplegic) and axial length are **always** extracted **separately**.
- Window 16/11/2021–16/11/2026; English and Spanish.
- Selection priority for the 6: first recent SR/MA and placebo-controlled RCTs; ensure at least 1 study addressing **rebound/withdrawal** and 1 on **safety**.

**Deliverables:**
1. Run `pubmed_query`; if it returns <15 useful records, switch to `fallback_query` and note it.
2. Record the search date, database, exact string, and number of results (PRISMA input).
3. Table of the 6 selected articles with **verified PMID**, design, population, concentration, comparator, duration, outcomes (refraction/axial length separately), safety, rebound, funding/conflicts of interest.
4. Level of evidence and preliminary risk of bias (indicative, RoB 2) per study.
5. Explicitly separate **what the source says** from **the interpretation**, and mark as "not supported by the retrieved sources" anything not covered.
6. List of gaps: optimal dose, duration, withdrawal, differences by ethnicity, combination therapies.

**Closing criterion:** 6 articles with verified PMID and complete table, documented search, gaps listed, and coverage of at least rebound and safety. Nothing is cited without a PMID; no figures are invented. Everything is a **draft for human clinical review**.

**Schedule:** single delivery in this batch; afterwards I propose **weekly** follow-up of new publications using the same string until the protocol is registered. Pending from the Chief: confirm whether the protocol will be registered in PROSPERO before raising the cap of 6.