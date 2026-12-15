# 03 · Backlog e Historias de Usuario — Oficina Oftalmológica de Investigación (`v2.0.0`)

Trazabilidad completa de historias de usuario (`HU-01` a `HU-12`), criterios de aceptación verificados en código y backlog evolutivo.

---

## 1. Matriz de Historias de Usuario Verificadas

| ID | Historia de Usuario | Hito | Módulos / Archivos principales | Estado |
|---|---|---|---|---|
| **HU-01** | Como investigador oftalmólogo, quiero visualizar a mi equipo de 8 especialistas en una oficina 3D a 360° con rotación libre, modo noche, enfoque por departamento y traslados físicos del dossier para seguir en tiempo real cada etapa de un caso. | Hito 01 | `public/office.js`, `public/index.html`, `public/style.css`, `public/theme.css` | **Completada y verificada** |
| **HU-02** | Como investigador, quiero que el sistema consulte PubMed en tiempo real mediante estrategias PICO y términos MeSH, impidiendo que cualquier agente cite referencias inventadas o no recuperadas. | Hito 01 | `lib/pubmed.js`, `lib/agents.js`, `lib/pipeline.js` (`stepInvestigacion`) | **Completada y verificada** |
| **HU-03** | Como director científico, quiero una Revisora independiente (`Renata Cruz`) asistida por una auditoría algorítmica de `PMID` que obligue a corregir el dossier hasta 2 veces y detenga el caso (`needs_human`) si persisten afirmaciones sin respaldo. | Hito 01 | `lib/pipeline.js` (`auditCitations`, `parseVerdict`, `MAX_REVISIONS = 2`, `continueRun`) | **Completada y verificada** |
| **HU-04** | Como autor clínico, quiero obtener al final de cada caso un paquete completo (encargo, asignación, dossier, verificación, síntesis, manuscrito IMRaD/Vancouver, HTML A4 maquetado para revista, presentación HTML con notas del orador y nota de cierre) tanto en **Español** como en **Inglés**. | Hito 01 | `lib/pipeline.js` (`stepPostproduccion`, `stepTraduccion`), `lib/exporters.js`, `public/md.js` | **Completada y verificada** |
| **HU-05** | Como investigador, quiero subir documentos o carpetas propias a una Biblioteca de apoyo (`<= 40 MB`) para que los agentes utilicen los fragmentos más relevantes citándolos aparte como `[DOC:n]` sin mezclarlos con evidencia indexada en PubMed. | Hito 01 | `lib/library.js`, `public/library.js`, `public/library.css` | **Completada y verificada** |
| **HU-06** | Como investigador, quiero consultar perfiles de desempeño por especialista, chatear individualmente con cualquiera de los 8 usando `@menciones` o `/investigar` y programar investigaciones diarias o semanales en una Agenda. | Hito 01 | `lib/bios.js`, `public/profiles.js`, `public/app.js`, `server.js` (`tickScheduler`) | **Completada y verificada** |
| **HU-07** | Como usuario en una Mac recién instalada, quiero que la Oficina me solicite automáticamente conectar mi cuenta de Google al iniciar y me permita vincularla en 1 paso con Google AI Studio o mediante OAuth 2.0 PKCE, cifrando mis credenciales en el Llavero de macOS. | Hito 02 | `lib/google-auth.js`, `server.js` (`/api/auth/google/*`), `public/index.html` (`#google-modal`), `public/features.js` | **Completada y verificada** |
| **HU-08** | Como investigador, quiero que la aplicación descubra automáticamente qué modelos Gemini están habilitados en mi cuenta de Google, me permita cambiar de modelo en caliente y haga fallback transparente ante saturación (`429`/`503`). | Hito 02 | `lib/google-auth.js` (`verifyAndListModels`), `lib/llm.js` (`buildModelCandidates`, `geminiCooldown`) | **Completada y verificada** |
| **HU-09** | Como clínico, quiero adjuntar PDFs, imágenes de OCT, documentos Word/Excel/PowerPoint, CSV y archivos bibliográficos directamente en el chat (con botón `Adjuntar` / `⌘O`, arrastrando o con `⌘V`) para que el especialista los analice visual y textualmente, pudiendo guardarlos opcionalmente en la Biblioteca. | Hito 02 | `lib/chat-attachments.js`, `server.js` (`/api/chat/upload`, `/api/chat/file/:id`), `public/features.js`, `public/app.js` | **Completada y verificada** |
| **HU-10** | Como médico en consulta o estudio, quiero dictar preguntas oftalmológicas por micrófono con indicador visual de nivel de voz y transcripción médica precisa para conversar sin necesidad de teclear. | Hito 02 | `lib/llm.js` (`transcribeAudio`), `server.js` (`/api/voice/transcribe`), `public/features.js` (`MediaRecorder` + vúmetro 12 barras) | **Completada y verificada** |
| **HU-11** | Como investigador, quiero escuchar las respuestas habladas con 8 voces neurales distintas (una por especialista), con controles `Voz ON/OFF`, modo `Continuo` manos libres, botón `Escuchar` en cada burbuja y respaldo instantáneo offline con voces nativas de macOS. | Hito 02 | `lib/llm.js` (`AGENT_VOICES`, `synthesizeSpeech`, `pcm16ToWav`), `server.js` (`/api/voice/tts`), `public/features.js` | **Completada y verificada** |
| **HU-12** | Como médico usuario de Mac, quiero instalar y abrir la Oficina como una aplicación nativa en `/Applications` mediante instalador `.pkg` o `.dmg`, con motor autónomo incluido, menú nativo macOS, icono propio y sin depender de terminal ni de instalaciones previas. | Hito 02 | `macos/OficinaApp.swift`, `macos/generar_icono.swift`, `macos/Info.plist`, `macos/entitlements.plist`, `empacar_mac.sh`, `lib/paths.js` | **Completada y verificada** |

---

## 2. Evidencia de Casos Reales Ejecutados (`data/runs/`)

Se verificaron en disco **6 corridas completas** de investigación oftalmológica almacenadas en `data/runs/`:
1. `20261114-2311-investiga-el-desarrollo-de-g`
2. `20261115-2303-avances-y-protocolo-de-la-tr`
3. `20261116-0841-uso-de-atropina-en-ninos-par`
4. `20261116-0854-crosslinking-corneal-en-quer`
5. `20261117-1229-preserflo-microshunt-combina`
6. `20261125-1957-glaucoma-y-migs`

---

## 3. Backlog Técnico Evolutivo (Próximas Iteraciones `v2.1+`)

| ID | Iniciativa propuesta | Prioridad | Valor técnico / clínico |
|---|---|---|---|
| **BT-01** | **Three.js 100% local dentro de `public/vendor/`** | Media | Eliminar la dependencia de CDN (`cdn.jsdelivr.net` en `importmap`) y de Google Fonts en el primer arranque sin caché para operación 100% *air-gapped* de la maqueta 3D. |
| **BT-02** | **Firma Developer ID Application + Notarización Apple (`notarytool`)** | Media | Cuando se distribuya fuera de los equipos internos, firmar `.app`, `.dmg` y `.pkg` con certificado Apple Developer ID para abrir desde `.dmg` sin clic derecho en Gatekeeper externo. |
| **BT-03** | **OCR local o multimodal en pestaña Biblioteca (`lib/library.js`)** | Media | Extender a la Biblioteca general la lectura multimodal de PDFs escaneados e imágenes que ya opera en los adjuntos directos del Chat (`lib/chat-attachments.js`). |
| **BT-04** | **Exportación nativa a `.docx` y `.bib` / `.ris`** | Baja | Complementar los entregables `.md` y `.html` imprimibles con exportación directa a Word editable y archivo de referencias para Zotero/Mendeley/EndNote. |
| **BT-05** | **Inicialización de repositorio Git local con `.gitignore` estricto** | Baja | Versionar el código fuente excluyendo `data/`, `01-Mac-Instalador/`, `02-Mac-App/` y `.env*` para trazabilidad por commit hash. |
