```json
{"pico":{"P":"Adultos con DMAE neovascular o vasculopatía coroidea polipoidea (VPC) (provisional, pendiente de confirmar ámbito clínico)","I":"Triple terapia: anti-VEGF intravítreo + terapia fotodinámica con verteporfina (PDT) + corticosteroide (dexametasona o triamcinolona)","C":"Monoterapia anti-VEGF, PDT en monoterapia o terapia dual (anti-VEGF + PDT; anti-VEGF + esteroide)","O":"Primario: cambio de agudeza visual mejor corregida (BCVA). Secundarios: grosor central retiniano, regresión de pólipos (ICGA) en VPC, número de inyecciones/retratamientos, eventos adversos (PIO elevada, catarata, endoftalmitis, hemorragia, atrofia), seguimiento ≥12 meses"},
 "pubmed_query":"(\"Macular Degeneration\"[MeSH Terms] OR \"Wet Macular Degeneration\"[MeSH Terms] OR \"Polypoidal Choroidal Vasculopathy\"[tiab] OR \"Polypoidal Choroidal Vasculopathy\"[MeSH Terms] OR \"neovascular age-related macular degeneration\"[tiab] OR nAMD[tiab] OR PCV[tiab]) AND (\"Photochemotherapy\"[MeSH Terms] OR \"photodynamic therapy\"[tiab] OR verteporfin[tiab] OR PDT[tiab]) AND (\"Angiogenesis Inhibitors\"[MeSH Terms] OR \"Vascular Endothelial Growth Factors\"[MeSH Terms] OR anti-VEGF[tiab] OR ranibizumab[tiab] OR aflibercept[tiab] OR bevacizumab[tiab] OR faricimab[tiab]) AND (\"Dexamethasone\"[MeSH Terms] OR \"Triamcinolone Acetonide\"[MeSH Terms] OR dexamethasone[tiab] OR triamcinolone[tiab] OR steroid*[tiab] OR corticosteroid*[tiab] OR \"triple therapy\"[tiab]) AND (\"2021/11/01\"[Date - Publication] : \"2026/11/15\"[Date - Publication]) AND (humans[MeSH Terms])",
 "fallback_query":"(\"Macular Degeneration\"[MeSH Terms] OR \"Polypoidal Choroidal Vasculopathy\"[tiab] OR \"age-related macular degeneration\"[tiab] OR PCV[tiab]) AND (\"triple therapy\"[tiab] OR \"combination therapy\"[tiab] OR \"combined treatment\"[tiab] OR (\"photodynamic therapy\"[tiab] AND (steroid*[tiab] OR dexamethasone[tiab] OR triamcinolone[tiab]))) AND (\"2021/11/01\"[Date - Publication] : \"2026/11/15\"[Date - Publication])",
 "inclusion":["Adultos ≥18 años con DMAE neovascular o VPC diagnosticada por OCT/angiografía (FA/ICGA)","Intervención que combine los tres componentes (anti-VEGF + PDT + esteroide) o brazo de triple terapia claramente definido","Comparador con monoterapia o terapia dual","Reporta BCVA y/o variables anatómicas y/o número de inyecciones y/o eventos adversos","Seguimiento mínimo de 6 meses (se prioriza ≥12)","Publicados entre 2021-11 y 2026-11; en inglés o español"],
 "exclusion":["Otras patologías como diana principal (glaucoma, ojo seco, queratitis, edema macular diabético/oclusión venosa) salvo subanálisis de DMAE/VPC","Estudios en animales, in vitro o de modelado","Casos clínicos aislados (<10 ojos), cartas, editoriales y opiniones sin datos primarios","Triple terapia con componentes distintos a anti-VEGF + PDT + esteroide, sin aclararlo","Resúmenes de congreso sin texto completo","Duplicados o publicaciones secundarias de la misma cohorte (se conserva la principal)"],
 "study_types":["Revisiones sistemáticas y metaanálisis","Ensayos clínicos aleatorizados","Ensayos no aleatorizados / cohortes prospectivas comparativas","Cohortes retrospectivas comparativas (nivel de evidencia inferior, marcadas como tal)"]}
```

## Hoja de asignación para el Investigador

**Estado:** encargo **provisional**. "Triple terapia" es ambiguo; se asume DMAE neovascular/VPC hasta que la Jefa confirme el ámbito. No hay PMID ni caso activo en el contexto, así que por ahora **no se cita nada**.

**Decisiones que tomo (recorte defendible):**
- **Ámbito:** DMAE neovascular y VPC, con análisis separado por subtipo y, si los datos lo permiten, por etnia.
- **Definición operativa:** triple = anti-VEGF + PDT con verteporfina + esteroide. Cualquier otra combinación se clasifica aparte y no se mezcla.
- **Ventana:** 2021-11 a 2026-11 (5 años). **Máximo: 12 artículos**, priorizados por diseño (RS/MA > ECA > cohortes prospectivas > retrospectivas) y luego por tamaño y seguimiento.
- **Revista objetivo:** pendiente. Propongo decidirla antes de redactar, con tres candidatas de retina/oftalmología general según el tipo final de manuscrito. No la fijo yo sin tu criterio; necesito que la Jefa o tú elijáis.

**Alcance del trabajo:**
1. Ejecutar `pubmed_query`; si devuelve menos de ~8 resultados relevantes, usar `fallback_query` y documentar el cambio.
2. Registrar la estrategia (fecha, base, cadena, nº de resultados, cribado y motivos de exclusión).
3. Extraer por estudio: PMID, diseño, subtipo, esquema exacto (fármacos, dosis, secuencia), comparador, n, seguimiento, BCVA, variables anatómicas, nº de inyecciones, eventos adversos, financiación/conflictos.
4. Graduar la evidencia y señalar sesgos (heterogeneidad de esquemas, publicación, retrospectivos, desenlaces anatómicos como sustitutos, patrocinio).
5. Contrastar con la evidencia vigente de anti-VEGF de nueva generación solo si hay fuentes recuperadas; si no, indicar "sin respaldo en las fuentes recuperadas".

**Entregables:**
- Tabla de evidencia (solo con cifras que tengan PMID).
- Síntesis separada en: *lo que dicen las fuentes* vs. *interpretación*.
- Lista de limitaciones y lagunas.
- Esbozo de protocolo, **marcado como propuesta para validación clínica**, no como evidencia.

**Criterio de cierre:** estrategia reproducible documentada, cada cifra con PMID, evidencia graduada, limitaciones explícitas, protocolo etiquetado como propuesta, y ámbito + revista confirmados.

**Calendario:** búsqueda y cribado en 2 días; extracción y graduación en 3; borrador de síntesis al sexto día. Después, una actualización semanal de la búsqueda mientras el tema siga activo.

**Pendiente de la Jefa/usuario:** (a) confirmar DMAE/VPC como ámbito; (b) elegir revista objetivo; (c) confirmar si se acepta solo inglés/español.

Todo es un **borrador** para revisión por un investigador/clínico humano; no constituye consejo médico individual.