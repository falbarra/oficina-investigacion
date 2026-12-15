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

## Assignment Sheet for the Researcher

**Scoping decisions I have made (please correct me if you disagree):**
- **Time window:** 5 years, 2021-11-16 to 2026-11-16, as you indicated.
- **Pediatric population:** the brief leaves this pending. I propose including it as a prespecified subgroup rather than excluding it. If you prefer adults only, "adult" must be added as a filter and the subgroup removed.
- **Minimum follow-up:** 12 months. This is my proposal and does not appear in the brief. It needs confirmation.
- **Languages:** English and Spanish.
- **Note on the strategy:** the main search string is restrictive (it requires a study design). If it returns few results, use the fallback string and filter manually.

**Scope:** search PubMed with the main string and retrieve a maximum of **5 articles**. Given that cap, prioritize in this order: (1) systematic reviews/meta-analyses of RCTs, (2) RCTs comparing protocols or against observation, (3) prospective comparative cohorts. With only 5 records, it will not be possible to cover the full comparison between protocols. Explicitly state which protocols (Dresden, accelerated, epi-on) remain uncovered.

**Deliverables:**
1. List of the 5 articles with PMID, design, population, protocol, follow-up, and declared funding/conflicts of interest.
2. Extraction table: Kmax, CDVA, adverse events, with data as they appear in each source. No figures that are not in the retrieved records.
3. Preliminary risk-of-bias assessment (RoB 2 for RCTs, ROBINS-I for non-randomized studies) and a certainty note by outcome.
4. Clear separation between what the sources state and the researcher's interpretation.
5. Limitations: heterogeneity in the definition of progression, dependence between eyes, short follow-up, under-reporting of safety, publication bias, and industry conflicts of interest.

**Closure criterion:** the task is closed when (a) there are up to 5 articles with verified PMID, (b) each data point in the table is traceable to its PMID, (c) gaps are marked as "not supported by the retrieved sources", and (d) the material is delivered as a **draft for human review**. If the search returns fewer than 3 relevant articles after using the fallback query, stop and notify me before expanding the scope.

**Scope notice:** with 5 articles, this is a preliminary sweep and does not replace the full systematic review proposed in the brief (PROSPERO, PRISMA 2020). That should be planned separately with a higher retrieval limit.