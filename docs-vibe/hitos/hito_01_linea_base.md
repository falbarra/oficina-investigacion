# Hito 01 · Línea Base (`v1.0.0`): Estación Local 3D 360°, 8 Especialistas IA, PubMed en Tiempo Real y Paquete Bilingüe ES/EN

| Campo | Detalle verificado |
|---|---|
| **Proyecto** | Oficina Oftalmológica de Investigación (`oficina-investigacion` · Dominio `D4`) |
| **Versión del hito** | `v1.0.0` (`package.json`) |
| **Periodo** | `2026-11-14` – `2026-11-25` |
| **Estado** | **Cerrado y en producción local (`localhost:4790`)** |
| **Historias cubiertas** | `HU-01`, `HU-02`, `HU-03`, `HU-04`, `HU-05`, `HU-06` |

---

## 1. Objetivo del Hito

Construir una estación local autónoma en Node.js sin dependencias NPM externas que recree una oficina de investigación oftalmológica tridimensional a 360° con 8 especialistas coordinados capaces de consultar PubMed en tiempo real, auditar algorítmicamente cada cita bibliográfica contra alucinaciones, incorporar literatura gris o protocolos propios del médico sin contaminar las referencias indexadas y entregar un paquete publicable completo en español e inglés.

---

## 2. Componentes Entregados y Verificados

1. **Maqueta interactiva 3D a 360° (`public/office.js`):**
   - Construida sobre `Three.js 0.160.0` (`WebGLRenderer`, `ACESFilmicToneMapping`, sombras `PCFSoftShadowMap` 4096×4096, `OrbitControls`).
   - 6 departamentos arquitectónicos (*Dirección*, *Investigación*, *Redacción*, *Recepción y café*, *Sala de juntas* y *Publicación*), avatares low-poly personalizados para los 8 especialistas, muros traseros translúcidos dinámicos, rotación automática **Girar 360°**, **Modo noche** persistente y animaciones físicas de entrega de dossier (*handoff*) por el pasillo central.
2. **Equipo de 8 especialistas con reglas anti-alucinación (`lib/agents.js`, `lib/bios.js`):**
   - **Elena Varga** (`director`), **Marcos Ibarra** (`coordinador`), **Dr. Íñigo Salas** (`investigador`), **Dra. Renata Cruz** (`revisor`), **Tomás Weil** (`sintetizador`), **Lucía Ferrer** (`redactor`), **Dante Rojas** (`maquetador`) y **Camila Duarte** (`presentador`), cada uno con ficha biográfica y seguimiento de rendimiento (`public/profiles.js`).
3. **Búsqueda real en PubMed y Pipeline de 10 etapas (`lib/pubmed.js`, `lib/pipeline.js`):**
   - Cliente NCBI Entrez E-utilities (`esearch.fcgi` + `efetch.fcgi`) con estrategia primaria MeSH/TIAB, estrategia de respaldo y control de tasa (`400 ms` + backoff ante `HTTP 429`).
   - Auditoría determinista `auditCitations()` que cruza todos los `PMID` y `[DOC:n]` citados contra los registros recuperados; bucle Investigador ⇄ Revisora de hasta 2 rondas (`MAX_REVISIONS = 2`) y detención preventiva `needs_human` cuando la Revisora emite `VEREDICTO: REVISAR` tras agotar las rondas.
4. **Entregables científicos bilingües ES ⇄ EN (`lib/exporters.js`, `stepTraduccion`):**
   - Generación en Markdown y HTML autónomo de manuscrito maquetado imprimible en A4 (`manuscrito-maquetado.<es|en>.html`) y presentación interactiva de 12–16 diapositivas con notas del orador (`presentacion.<es|en>.html`).
   - Traducción paralela de las 9 entregas verificando conservación íntegra de los conjuntos de `PMID`.
5. **Biblioteca de apoyo `[DOC:n]` y Agenda recurrente (`lib/library.js`, `server.js`):**
   - Carga de archivos y carpetas de hasta `40 MB` (`PDF`, `DOCX/DOC/RTF/ODT`, `XLSX`, `PPTX`, `HTML`, `CSV`, textos), selección por relevancia léxica de hasta `60.000` caracteres por caso y separación estricta respecto a referencias Vancouver.
   - Planificador diario y semanal (`tickScheduler` cada 30 s) persistido en `data/schedule.json`.

---

## 3. Evidencia de Validación

- **6 casos oftalmológicos reales** ejecutados y almacenados en `data/runs/` (glaucoma, SLT, atropina pediátrica en miopía, crosslinking corneal en queratocono, PreserFlo MicroShunt y MIGS) con sus registros PubMed, auditorías de `PMID` y paquetes `.es` / `.en`.
