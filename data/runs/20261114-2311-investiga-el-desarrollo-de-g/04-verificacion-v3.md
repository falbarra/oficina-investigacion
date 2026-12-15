# Informe de verificación, Ronda 3

**Auditoría de citas.** Los 25 PMID entregados existen. La auditoría automática cuenta 22 porque 38944802, 35662185 y 36293281 aparecen solo como número desnudo en §2 y §6, sin el prefijo "PMID:". No hay referencias inventadas.

**Correcciones de la Ronda 2.** Las he comprobado una a una contra los registros y todas están bien aplicadas:
- Las autorías de 38490274 y 35264926 (Thein, Horwitz, Mouhammad) figuran en los metadatos.
- La atribución de 40597179 se limita ahora a Mouhammad como primer autor.
- Se citan de forma literal el fragmento truncado de PIO y la conclusión visible.
- Los listados de Dorairaj SK y Cui QN son correctos.

## Tabla de verificación

| # | Afirmación del dossier | PMID | Veredicto | Observación |
|---|---|---|---|---|
| 1 | Cohorte de reclamaciones, 1961 usuarios frente a 4371 controles (otro antidiabético oral), con IPTW | 34413054 | Respaldada | Coincide. |
| 2 | Eventos 10 (0,51%) frente a 58 (1,33%); HR 0,56 (0,36–0,89; p=0,01) | 34413054 | Respaldada | Cifras idénticas. |
| 3 | Desenlace: POAG, sospecha de glaucoma o glaucoma de baja tensión | 34413054 | Respaldada | Coincide. |
| 4 | "Ninguno de los dos [34413054 y 38490274] especifica la fuente de datos" (§4) | 34413054 | Parcial | El resumen sí nombra la fuente: base de reclamaciones Clinformatics Data Mart. Es correcto solo para 38490274. También contradice §3.1 y §0.6 del propio dossier. |
| 5 | Casos y controles anidado: cohorte de 264 708, 1737 casos, 8685 controles, todos con metformina más segundo fármaco | 38490274 | Respaldada | Coincide. |
| 6 | Desenlace: diagnóstico, fármaco específico o cirugía | 38490274 | Respaldada | Coincide. |
| 7 | HR global 0,81 (0,70–0,94; p=0,006) | 38490274 | Respaldada | Coincide. |
| 8 | >3 años: 0,71 (0,55–0,91); 0–1 año: 0,89 (0,70–1,14); 1–3 años: 0,85 (0,67–1,06) | 38490274 | Respaldada | Cifras, IC y significación correctos. La lectura "gradiente descriptivo, no test de tendencia" es adecuada. |
| 9 | "HR" desde regresión logística condicional: verificar el estimador | 38490274 | Respaldada | El resumen dice exactamente eso. La advertencia es pertinente. |
| 10 | Cohorte con base de seguro nacional de Taiwán, desenlace OAG por códigos, comparador "no uso" | 38250602 | Respaldada | Coincide. |
| 11 | 91 eventos en controles y 40 en GLP-1 RA; aHR 0,712 (0,533–0,936) | 38250602 | Respaldada | Coincide. |
| 12 | P=0,0025 parece incompatible con el IC; la Revisora estimó p≈0,02 | 38250602 | Respaldada | Recalculo: SE≈0,144, z≈2,37, p≈0,018. La discrepancia es real, está bien marcada y rotulada como cálculo de la Revisora. |
| 13 | Efecto más marcado en <60 años (P=0,0438 "para subgrupos") | 38250602 | Respaldada | Coincide. El resumen no aclara si es una interacción. |
| 14 | Red de HCE con 120 organizaciones en 17 países, PSM, GLP-1 RA frente a metformina en DM2 | 39182626 | Respaldada | Coincide. |
| 15 | N tras PSM: 61 998 (1 año), 27 414 (2 años), 14 100 (3 años) | 39182626 | Respaldada | Coincide. |
| 16 | POAG RR 0,59 (0,39–0,88), 0,50 (0,32–0,78), 0,59 (0,37–0,94) | 39182626 | Respaldada | Coincide. |
| 17 | HTO RR 0,44 (0,31–0,62), 0,43 (0,30–0,62), 0,51 (0,34–0,75) | 39182626 | Respaldada | Coincide. |
| 18 | Tratamiento de primera línea RR 0,63 (0,53–0,74), 0,71 (0,59–0,85), 0,75 (0,62–0,91) | 39182626 | Respaldada | Coincide. |
| 19 | El resumen no define el desenlace ni explica la caída de N con el horizonte | 39182626 | Respaldada | Correcto. |
| 20 | HCE de EE. UU., >60 años, ≥5 años de seguimiento, 9669 usuarios, 5 grupos de comparación | 39863057 | Respaldada | Coincide. |
| 21 | 84,4% con diabetes, IMC 36,2; población no exclusiva de DM2 | 39863057 | Respaldada | Coincide. |
| 22 | DMAE no exudativa HR 0,68 frente a metformina; resultados de glaucoma truncados | 39863057 | Respaldada | Truncado en "also signifi […]". Es correcto no extraer ningún estimador. |
| 23 | TriNetX, 61 057 por grupo, comparadores orlistat, fentermina-topiramato, bupropión-naltrexona, setmelanotida | 39978437 | Respaldada | Coincide. |
| 24 | POAG RR 0,496 (0,371–0,664) a 3 años y 0,415 (0,316–0,545) a 5 años | 39978437 | Respaldada | Coincide. |
| 25 | HTO RR 0,441 (0,318–0,611) a 3 años y 0,342 (0,250–0,466) a 5 años | 39978437 | Respaldada | Coincide. |
| 26 | "Es el único estudio recuperado en población sin diabetes" (§3.2 y §5) | 39978437 | Parcial | Es el único restringido a población sin diabetes. 38765972 y 39237049 incluyen un 33,9% sin diabetes (776 de 1174 individuos, 66,1% con diabetes) y 39863057 un 15,6%. Precisar la redacción. |
| 27 | Efecto grande (RR 0,34–0,50) "compatible con sesgo residual como hipótesis" | 39978437 | Respaldada | El rango coincide y se rotula como hipótesis. |
| 28 | RS/MA, búsqueda hasta mayo de 2024, 5 estudios retrospectivos, 156 042 participantes | 39732312 | Respaldada | Coincide. |
| 29 | HR combinado 0,779, P=0,086, I²=86% | 39732312 | Respaldada | Coincide. |
| 30 | IC impreso "0,585–11,036", probable error tipográfico, no interpretado | 39732312 | Respaldada | Con límite 1,036 resulta p≈0,087, coherente con P=0,086. La cautela es correcta. |
| 31 | Sin Shao: HR 0,71 (0,60–0,85), I²=29%; iSGLT2 "igual o potencialmente más eficaces" | 39732312 | Respaldada | Coincide. |
| 32 | Sesgo moderado por confusión y clasificación de la intervención | 39732312 | Respaldada | Coincide. |
| 33 | 1247 ojos de 626 pacientes con GLP-1 RA frente a 1083 ojos de 547 con otros orales (UC Health Data Warehouse) | 39237049 | Respaldada | Coincide. |
| 34 | ΔPIO −0,4±2,8 (p<0,001) frente a −0,2±3,3 (p=0,297), pareados intragrupo | 39237049 | Respaldada | Coincide. El resumen no da contraste entre grupos. |
| 35 | La PIO previa fue el único predictor independiente; la exposición no lo fue "por inferencia" | 39237049 | Respaldada | La inferencia es lógica y está rotulada como tal. |
| 36 | Cita literal truncada de la conclusión y "pendiente de texto completo" | 39237049 | Respaldada | Cita exacta. |
| 37 | Preprint duplicado con los mismos N y cifras | 38765972 | Respaldada | Coincide. |
| 38 | Revisión de 9 de 44 estudios: 5 retrospectivos, 1 casos y controles anidado, 1 preclínico, 1 RS/MA, 1 MR | 41523168 | Respaldada | Coincide. |
| 39 | Mayoría con riesgo menor; efecto mayor con exposición prolongada en 3 estudios | 41523168 | Respaldada | Coincide. |
| 40 | El MR no apoyó causalidad (de segunda mano); ausencia de ECA; PIO como mecanismo propuesto | 41523168 | Respaldada | Coincide. |
| 41 | "No apoya" no equivale a "refuta" | 41523168 | Respaldada | Interpretación correcta y rotulada. |
| 42 | RS que mezcla preclínica y clínica; asociación "en gran medida consistente"; sin cifras | 41501669 | Respaldada | Coincide. |
| 43 | DR "matizada" y DMAE "dicotómica" (fuera de alcance) | 41501669 | Respaldada | Coincide. |
| 44 | Señal protectora repetida en las revisiones | 40145579, 42059115, 40777992 | Respaldada | Coincide en las tres. |
| 45 | Monitorización estratificada sin evitar el tratamiento, y NAION, solo en 40145579 y 42059115 | 40145579, 42059115 | Respaldada | Ambas lo dicen. |
| 46 | "Los resúmenes de 40777992, 41501669 y 41523168 están truncados o cortados" (§3.6) | 40777992 | Parcial | El resumen de 40777992 se muestra completo y no menciona NAION ni monitorización. Solo 41501669 y 41523168 están truncados. |
| 47 | Neuroprotección independiente de la PIO (hipótesis); SELECT sin aumento de riesgo ocular | 42059115 | Respaldada | Coincide. |
| 48 | 40777992 registra reducción de incidencia de glaucoma y empeoramiento temprano de DR | 40777992 | Respaldada | Coincide. |
| 49 | Revisión de 2022 con muy pocos estudios sobre glaucoma; "desactualizada" (interpretación) | 35264926 | Respaldada | Coincide. |
| 50 | NLY01 reduce la inflamación retiniana y la muerte de CGR en ratón | 33147455 | Respaldada | Coincide. |
| 51 | Agonistas comerciales, sistémicos o tópicos, rescatan CGR; el resumen no los nombra | 37362000 | Respaldada | Coincide. |
| 52 | Semaglutida en rata: retrasa la PIO, mejora dimensión fractal y lacunaridad, no mejora la supervivencia de CGR | 40597179 | Respaldada | Coincide. |
| 53 | Autoría de 40597179 limitada a Mouhammad ZA como primer autor | 40597179 | Respaldada | Correcto. |
| 54 | DR HR 1,07 (1,03–1,11); NAION HR 1,26 (0,94–1,70); 185 066 con GLP-1 RA tras PSM | 40788647 | Respaldada | Coincide. |
| 55 | Solapamiento posible TriNetX entre 39978437 y 40788647 | 39978437, 40788647 | Respaldada | Ambos nombran TriNetX. |
| 56 | Dorairaj SK firma 39978437, 41523168 y 40417146 | 39978437, 41523168, 40417146 | Respaldada | Metadatos correctos. |
| 57 | Cui QN firma 34413054, 39237049, 38765972, 34478598 y 34519040 | 34413054, 39237049, 38765972, 34478598, 34519040 | Respaldada | Metadatos correctos. |
| 58 | Mouhammad, Thein y Horwitz firman 38490274 y 35264926 | 38490274, 35264926 | Respaldada | Metadatos correctos. |
| 59 | Editoriales sin resumen, excluidas por decisión metodológica del equipo | 38944802, 40417146 | Respaldada | Sin resumen en PubMed. La exclusión se presenta como decisión propia. |
| 60 | Revisiones mecanísticas sin estimadores clínicos de glaucoma | 34478598, 34519040, 35662185, 36293281 | Respaldada | Coincide. |
| 61 | Clasificación de 25 registros (5+1+1+2+6+2+1+3+4) | todos | Respaldada | La suma da 25 y cada PMID está correctamente asignado. |
| 62 | Datos de proceso: 54 resultados, 25 entregados, ventana temporal, `fallback_query` no ejecutada | n/a | Sin respaldo en registros | Declarado como dato del coordinador. No verificable, y el dossier lo reconoce. |
| 63 | "Los 5 estudios primarios van en dirección inversa; sin mayor riesgo en las partes visibles" | 34413054, 38490274, 38250602, 39182626, 39978437 | Respaldada | Correcto y con la salvedad de truncamiento. |
| 64 | En §5 #5 y en la Respuesta directa, la ausencia de efecto independiente sobre la PIO se usa como apoyo a "no se establece efecto causal" | 39237049 | Parcial | Se apoya en una inferencia con conclusión truncada. Un resultado nulo de PIO no habla de la causalidad del desenlace glaucoma. Es un argumento débil, aunque está hedged. |

## Problemas críticos

**Ninguno.** No hay cifras alteradas, citas sin respaldo, ni asociación presentada como causalidad. Tampoco hay autorías o PMID erróneos ni extrapolaciones no señaladas como tales. Las cifras de las 25 fuentes coinciden con el dossier, y las advertencias de verificación en texto completo (p de 38250602, IC de 39732312, conclusión de 39237049, glaucoma de 39863057) siguen vigentes.

## Correcciones exigidas

Son menores y no bloquean la aprobación, pero hay que aplicarlas antes de pasar el dossier al investigador:

1. **§4, definición de glaucoma:** el resumen de 34413054 sí nombra su fuente, una base de reclamaciones aseguradoras (Clinformatics Data Mart). La frase "ninguno de los dos especifica la fuente de datos" solo vale para 38490274. Para 34413054 debe decir que el desenlace es "diagnóstico nuevo" y que no se detalla la definición operativa por códigos.
2. **§3.6:** quitar 40777992 de la lista de resúmenes "truncados o cortados". Su resumen está completo y no menciona NAION ni monitorización.
3. **§3.2 y §5 (brechas):** cambiar "único estudio recuperado en población sin diabetes" por "único estudio restringido a población sin diabetes (38765972 y 39237049 incluyen un 33,9% sin diabetes y 39863057 un 15,6%)".
4. **Respuesta directa y §5 #5:** retirar o atenuar el uso del resultado de PIO como argumento contra la causalidad. La ausencia de ECA y el MR nulo de segunda mano bastan, y el dato de PIO está truncado.
5. **§3.4 (opcional):** añadir que los resúmenes de 39237049 y 38765972 indican diferencias basales entre grupos ("several pre-exposure characteristics differed"), relevante para la confusión.

VEREDICTO: APROBADO