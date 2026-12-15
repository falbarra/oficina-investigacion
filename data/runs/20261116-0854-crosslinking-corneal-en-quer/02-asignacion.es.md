```json
{"pico":{
"P":"Patients with progressive keratoconus (adults; pediatric/adolescent patients as a prespecified subgroup, pending confirmation), documented progression by serial topography/tomography (e.g., increase in Kmax)",
"I":"Corneal collagen crosslinking with riboflavin/UVA: epithelium-off (standard Dresden 3 mW/cm² and accelerated protocols) and epithelium-on (transepithelial) protocols",
"C":"No treatment/observation (or sham), or a different crosslinking protocol (epi-off vs epi-on; standard vs accelerated)",
"O":"Primary: change in Kmax (D), corrected distance visual acuity (CDVA), adverse events (infectious keratitis, persistent haze, endothelial damage, sterile infiltrates). Secondary: progression/failure rate, thinnest pachymetry, need for repeat CXL or keratoplasty"},
"pubmed_query":"(\"Keratoconus\"[MeSH Terms] OR keratoconus[tiab] OR \"corneal ectasia\"[tiab]) AND (\"Cross-Linking Reagents\"[MeSH Terms] OR \"Corneal Cross-Linking\"[tiab] OR crosslinking[tiab] OR cross-linking[tiab] OR CXL[tiab] OR \"Riboflavin\"[MeSH Terms] OR riboflavin[tiab]) AND (\"Ultraviolet Rays\"[MeSH Terms] OR UVA[tiab] OR ultraviolet[tiab] OR epi-off[tiab] OR epi-on[tiab] OR transepithelial[tiab] OR accelerated[tiab] OR Dresden[tiab]) AND (\"Randomized Controlled Trial\"[Publication Type] OR randomized[tiab] OR \"Systematic Review\"[Publication Type] OR meta-analysis[Publication Type] OR \"Controlled Clinical Trial\"[Publication Type] OR \"Cohort Studies\"[MeSH Terms]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication])",
"fallback_query":"(keratoconus[tiab] OR \"Keratoconus\"[MeSH Terms]) AND (crosslinking[tiab] OR cross-linking[tiab] OR CXL[tiab] OR \"Cross-Linking Reagents\"[MeSH Terms] OR riboflavin[tiab]) AND (\"2021/11/16\"[Date - Publication] : \"2026/11/16\"[Date - Publication])",
"inclusion":[
"Patients with keratoconus with documented or defined progression",
"Intervention: riboflavin/UVA corneal crosslinking (epi-off, accelerated epi-off, or epi-on)",
"Comparator: observation/no treatment/sham or another CXL protocol",
"Reports at least one primary outcome (Kmax, CDVA, or adverse events)",
"Minimum follow-up of 12 months (to be confirmed)",
"Published between 2021-11-16 and 2026-11-16, in English or Spanish, with PMID"],
"exclusion":[
"Ectasia post-refractive surgery, pellucid marginal degeneration or other non-keratoconus ectasias (unless reported separately)",
"CXL for infectious keratitis or other indications",
"Combined procedures (e.g., intracorneal rings, PRK) without a CXL-alone arm",
"Case reports, small case series, narrative reviews, editorials, conference abstracts, animal/in vitro studies",
"Follow-up under 12 months or no extractable outcome data",
"Duplicate publications of the same cohort"],
"study_types":[
"Systematic reviews and meta-analyses of RCTs",
"Randomized controlled trials",
"Prospective comparative cohort studies / controlled clinical trials",
"Retrospective comparative cohorts (only if no higher-level evidence, flagged as low certainty)"]}
```

## Hoja de asignación para el Investigador

**Recortes que he decidido (corríjame si no los comparte):**
- **Ventana temporal:** 5 años, 2021-11-16 a 2026-11-16, según su indicación.
- **Población pediátrica:** el encargo la deja pendiente. Propongo incluirla como subgrupo prespecificado, no excluirla. Si prefiere solo adultos, hay que añadir "adult" como filtro y eliminar el subgrupo.
- **Seguimiento mínimo:** 12 meses. Es mi propuesta, no figura en el encargo. Necesita confirmación.
- **Idiomas:** inglés y español.
- **Nota sobre la estrategia:** la cadena principal es restrictiva (exige diseño de estudio). Si devuelve pocos resultados, usar la de respaldo y filtrar manualmente.

**Alcance:** buscar en PubMed con la cadena principal y recuperar un máximo de **5 artículos**. Dado ese tope, priorizar por este orden: (1) revisiones sistemáticas/meta-análisis de ECA, (2) ECA que comparen protocolos o contra observación, (3) cohortes prospectivas comparativas. Con solo 5 registros no se podrá cubrir toda la comparación entre protocolos. Indicar explícitamente qué protocolos (Dresden, acelerado, epi-on) quedan sin cobertura.

**Entregables:**
1. Lista de los 5 artículos con PMID, diseño, población, protocolo, seguimiento y financiación/conflictos declarados.
2. Tabla de extracción: Kmax, CDVA, eventos adversos, con los datos tal como aparecen en cada fuente. Sin cifras que no estén en los registros recuperados.
3. Evaluación preliminar de riesgo de sesgo (RoB 2 para ECA, ROBINS-I para no aleatorizados) y nota de certeza por desenlace.
4. Separación clara entre lo que dicen las fuentes y la interpretación del investigador.
5. Limitaciones: heterogeneidad de la definición de progresión, dependencia entre ojos, seguimiento corto, infranotificación de seguridad, sesgo de publicación y conflictos industriales.

**Criterio de cierre:** se cierra cuando (a) hay hasta 5 artículos con PMID verificado, (b) cada dato de la tabla es trazable a su PMID, (c) los vacíos están marcados como "sin respaldo en las fuentes recuperadas", y (d) el material se entrega como **borrador para revisión humana**. Si la búsqueda devuelve menos de 3 artículos pertinentes tras usar la consulta de respaldo, se detiene y me avisa antes de ampliar el alcance.

**Aviso de alcance:** con 5 artículos, esto es un barrido preliminar y no sustituye la revisión sistemática completa que plantea el encargo (PROSPERO, PRISMA 2020). Esa debería planificarse aparte con un límite de recuperación mayor.