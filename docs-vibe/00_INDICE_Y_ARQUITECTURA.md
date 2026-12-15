# 00 · Índice y Arquitectura Ejecutiva — Oficina Oftalmológica de Investigación

| Atributo | Valor verificado |
|---|---|
| **Proyecto** | Oficina Oftalmológica de Investigación (`oficina-investigacion`) |
| **Dominio PepinilloLabs** | `D4` — Oftalmología, software clínico e investigación científica |
| **Personalización de marca** | Dr. Jesús Salvatierra (`public/brand/logo.webp` · `BRAND` en `public/office.js`) |
| **Propietario técnico** | PepinilloLabs (Fabián Albarracín) |
| **Versión documental y de paquete** | `v2.0.0` (2026-12-15 · Hito 02 — App Nativa macOS, Cuenta de Google + Keychain, Adjuntos Multimodales y Voz Bidireccional) |
| **Ruta canónica** | `/Users/fabian/Claude/Oficina de Investigación` *(APFS Unicode NFD)* |
| **Endpoint local** | `http://localhost:4790` (`127.0.0.1:4790` por defecto; fallback automático a puerto loopback libre en la app nativa) |
| **Identificador macOS (`Bundle ID`)** | `com.pepinillolabs.oficina-investigacion` (`LSMinimumSystemVersion` `13.0`, arquitectura `arm64`) |
| **Datos mutables (App instalada)** | `~/Library/Application Support/OficinaInvestigacion/data` (`logs/server.log`) |
| **Datos mutables (Modo CLI local)** | `<ruta-canonica>/data/` (`runs/`, `chats/`, `library/`, `chat_uploads/`, `schedule.json`) |

---

## 1. Propósito Ejecutivo

**Oficina Oftalmológica de Investigación** es una estación local y aplicación nativa para macOS de investigación biomédica asistida por IA especializada en **oftalmología**. Combina una **maqueta interactiva 3D a 360°** con un equipo coordinado de **8 especialistas de IA** que investigan literatura indexada en **PubMed en tiempo real** (NCBI Entrez E-utilities), auditan algorítmicamente cada `PMID` citado para impedir referencias inventadas y producen un **paquete científico bilingüe (Español e Inglés)** listo para revisión clínica humana:

1. **Flujo editorial completo en 10 etapas con control anti-alucinación:** *Encargo → Asignación PICO/MeSH → Investigación PubMed ⇄ Verificación científica (hasta 2 rondas de corrección y freno `needs_human` si persisten observaciones) → Síntesis → Redacción IMRaD/Vancouver → Maquetación editorial y Presentación en paralelo → Cierre ejecutivo → Traducción cruzada ES ⇄ EN*.
2. **Conexión segura con Cuenta de Google y Llavero de macOS (`v2.0.0`):** solicitud automática al primer arranque (`needsGooglePrompt: true`), vinculación en 1 paso vía **Google AI Studio** o flujo **OAuth 2.0 Authorization Code + PKCE Loopback**, autodescubrimiento en vivo de modelos Gemini habilitados en la cuenta, cambio dinámico de modelo y cifrado local de credenciales en el **Llavero de macOS (`Keychain`)** mediante `/usr/bin/security`.
3. **Chat directo con archivos adjuntos multimodales (`v2.0.0`):** envío de hasta 8 archivos por turno (máx. `30 MB` c/u) mediante botón **Adjuntar** (`⌘O`), arrastrar y soltar sobre el chat o pegar desde portapapeles (`⌘V`), combinando visión multimodal nativa en Gemini para imágenes clínicas (`OCT`, `PNG`, `JPG`, `WEBP`, `GIF`) y PDFs (`≤ 18 MB`) con extracción limpia de texto (`pdftotext`, `/usr/bin/textutil` y `unzip` OOXML) e indexación opcional en la **Biblioteca de apoyo (`[DOC:n]`)**.
4. **Comunicación bidireccional por voz (`v2.0.0`):** cápsula unificada de entrada a ancho completo con dictado médico por micrófono (vúmetro de 12 barras + transcripción multimodal Gemini entrenada con terminología oftalmológica) y respuestas habladas (`Voz ON/OFF`, modo `Continuo` manos libres y botón `Escuchar` por mensaje) con **8 voces neurales diferenciadas** por especialista y respaldo nativo instantáneo en macOS (`/usr/bin/say` AAC).
5. **Distribución nativa autónoma para macOS (`v2.0.0`):** aplicación nativa compilada en Swift (`Cocoa` + `WKWebView` + `AVFoundation`) con motor Node.js `v24.22.2` `arm64` embebido (cero dependencias que instalar por el médico), entregada como `.app` firmada (`122 MB`), imagen de disco `.dmg` (`47 MB`) e instalador guiado `.pkg` (`39 MB`).

---

## 2. Stack Tecnológico Real Verificado

| Capa | Tecnología / Versión | Rol verificado en código |
|---|---|---|
| **Aplicación Nativa macOS** | `Swift 5` (`Cocoa`, `WebKit`, `AVFoundation`, `Darwin`) | `macos/OficinaApp.swift` (`arm64-apple-macos13.0`): ventana nativa, splash, menú macOS, `WKWebView`, `NSOpenPanel`, `NSSavePanel`, permisos de micrófono y gestión del proceso Node embebido |
| **Servidor Local** | `Node.js` puro (`engines >= 18`; `v24.22.2` embebido en `.app`) | `server.js` sin dependencias NPM externas (`0` paquetes en `node_modules`): HTTP loopback `127.0.0.1`, API REST, streaming SSE (`/api/events` y `/api/chat`) y planificador `setInterval` (30 s) |
| **Escena 3D Interactiva** | `Three.js 0.160.0` (ES Modules vía `importmap` jsDelivr) | `public/office.js`: `WebGLRenderer`, `ACESFilmicToneMapping`, sombras `PCFSoftShadowMap` 4096×4096, `OrbitControls` 360°, 6 departamentos, muros translúcidos, modo noche y animaciones de *handoff* |
| **Interfaz Web Local** | HTML5 + CSS3 modular + Vanilla JS (ES2022) | `index.html`, `style.css`, `profiles.css`, `library.css`, `theme.css`, `features.css`, `app.js`, `features.js`, `library.js`, `profiles.js` y parser Markdown propio `md.js` |
| **Motor IA Principal** | `Google Gemini API v1beta` (`streamGenerateContent` / `generateContent`) | `lib/llm.js` + `lib/google-auth.js`: texto SSE, visión multimodal (`inlineData`), transcripción médica STT y síntesis neural TTS (`gemini-2.5-flash-preview-tts` / `gemini-2.5-pro-preview-tts`) con fallback automático entre modelos |
| **Motores IA Secundarios** | Anthropic Messages API (`claude-sonnet-4-5`) / Claude Code CLI (`claude -p`) / `demo` | `lib/llm.js`: respaldo automático en modo desarrollo CLI cuando se define `ANTHROPIC_API_KEY`, CLI local o exploración sin cuenta conectada |
| **Seguridad de Secretos** | Llavero de macOS (`/usr/bin/security` · `Keychain`) | `lib/google-auth.js`: cifrado local bajo el servicio `com.pepinillolabs.oficina-investigacion` (cuenta `google-gemini-credentials`) y permisos `0o600` en metadatos |
| **Evidencia Biomédica** | NCBI Entrez E-utilities (`esearch.fcgi` + `efetch.fcgi`) | `lib/pubmed.js`: búsqueda real en PubMed en vivo con control de tasa (400 ms + reintentos `429`) y extracción XML de PMID, resumen, autores, revista, año, tipo y DOI |
| **Extracción Documental y Voz Local** | `pdftotext` (Poppler), `/usr/bin/textutil`, `/usr/bin/unzip`, `/usr/bin/say` | `lib/chat-attachments.js`, `lib/library.js`, `lib/llm.js`: lectura de PDF, Office (`docx/doc/rtf/odt/xlsx/pptx`), formatos bibliográficos (`bib/ris/nbib`) y síntesis de voz AAC offline |
| **Empaquetado e Instaladores** | `swiftc`, `codesign`, `hdiutil`, `pkgbuild`, `productbuild` | `empacar_mac.sh` + `macos/generar_icono.swift`: compilación de icono `.icns`, firma con `entitlements.plist`, `.app`, `.dmg`, `.pkg` y `SHA256SUMS.txt` |

---

## 3. El Equipo de 8 Especialistas y Voces Asignadas

| ID | Especialista | Rol en la Oficina | Departamento 3D | Color | Voz Neural Gemini | Voz Nativa macOS (Fallback) |
|---|---|---|---|---|---|---|
| `director` | **Elena Varga** | Jefa de Oficina (Encargo y Cierre) | Dirección | `#e10600` | `Aoede` (F) | `Paulina` |
| `coordinador` | **Marcos Ibarra** | Coordinador (PICO, MeSH y Agenda) | Dirección | `#f5b800` | `Orus` (M) | `Reed (Español (México))` |
| `investigador` | **Dr. Íñigo Salas** | Investigador Principal (PubMed y Dossier) | Investigación | `#2f8fff` | `Charon` (M) | `Eddy (Español (México))` |
| `revisor` | **Dra. Renata Cruz** | Revisora Científica (Auditoría de fuentes) | Investigación | `#19c3a6` | `Kore` (F) | `Mónica` |
| `sintetizador` | **Tomás Weil** | Sintetizador (Resumen y tabla de evidencia) | Redacción | `#9b6bff` | `Fenrir` (M) | `Reed (Español (México))` |
| `redactor` | **Lucía Ferrer** | Redactora Científica (Paper IMRaD + Traducción) | Redacción | `#ff7a1a` | `Leda` (F) | `Paulina` |
| `maquetador` | **Dante Rojas** | Maquetador Editorial (Normas de revista + HTML) | Publicación | `#ffd23f` | `Puck` (M) | `Eddy (Español (México))` |
| `presentador` | **Camila Duarte** | Presentadora (Diapositivas + Notas del orador) | Publicación | `#ff4f8b` | `Zephyr` (F) | `Shelley (Español (México))` |

---

## 4. Diagrama de Arquitectura (`v2.0.0`)

```mermaid
flowchart TB
  subgraph MacApp["Aplicación Nativa macOS (Oficina de Investigación.app · Swift + Cocoa)"]
    Menu["Menú Nativo macOS (Cmd+, Google · Cmd+O Adjuntar · Shift+Cmd+M Dictar)"]
    WebView["WKWebView + AVFoundation (Micrófono Loopback) + NSOpenPanel / NSSavePanel"]
    ThreeUI["Interfaz Local: Maqueta 3D Three.js 360° + Panel 5 Pestañas (Chat, Caso, Equipo, Biblioteca, Agenda)"]
  end

  subgraph NodeCore["Servidor Local Embebido (Node.js v24.22.2 arm64 · 127.0.0.1:4790)"]
    HTTP["server.js (REST + Streaming SSE /api/events y /api/chat + Scheduler 30s)"]
    GAuth["lib/google-auth.js (Google AI Studio + OAuth 2.0 PKCE + Auto-Refresh)"]
    ChatAtt["lib/chat-attachments.js (Visión inlineData + pdftotext / textutil / unzip)"]
    LLM["lib/llm.js (Gemini Streaming + STT Médico + 8 Voces Neural TTS + PCM16->WAV)"]
    Pipe["lib/pipeline.js (10 Etapas + Auditoría PMID/DOC + Traducción ES/EN)"]
    PubMedMod["lib/pubmed.js (Cliente NCBI E-utilities)"]
    LibMod["lib/library.js (Biblioteca [DOC:n] + Ranking de fragmentos)"]
    ExpMod["lib/exporters.js (Manuscrito HTML/PDF + Presentación HTML)"]
  end

  subgraph Storage["Almacenamiento y Seguridad Local en macOS"]
    Keychain["Llavero de macOS (/usr/bin/security · com.pepinillolabs.oficina-investigacion)"]
    AppSupport["~/Library/Application Support/OficinaInvestigacion/data (runs, chats, library, chat_uploads, schedule)"]
    MacSay["Fallback Nativo /usr/bin/say (M4A AAC)"]
  end

  subgraph CloudAPIs["Servicios Externos Oficiales (HTTPS)"]
    GoogleOAuth["Google OAuth 2.0 & OpenID Connect"]
    GeminiAPI["Google Gemini API v1beta (Modelos + Visión + STT + Neural TTS)"]
    NCBI["PubMed NCBI E-utilities (esearch.fcgi / efetch.fcgi)"]
  end

  Menu --> WebView --> ThreeUI
  ThreeUI <-->|"HTTP / SSE Loopback"| HTTP
  HTTP --> GAuth
  HTTP --> ChatAtt
  HTTP --> LLM
  HTTP --> Pipe
  HTTP --> LibMod

  GAuth <-->|"Cifrado local"| Keychain
  GAuth <--> GoogleOAuth
  GAuth <-->|" verifyAndListModels() "| GeminiAPI

  ChatAtt --> AppSupport
  ChatAtt --> LibMod
  LLM <--> GeminiAPI
  LLM --> MacSay

  Pipe --> PubMedMod <--> NCBI
  Pipe --> LibMod --> AppSupport
  Pipe --> LLM
  Pipe --> ExpMod --> AppSupport
```

---

## 5. Mapa de Documentos en `docs-vibe/`

| Archivo | Audiencia | Contenido |
|---|---|---|
| [`00_INDICE_Y_ARQUITECTURA.md`](./00_INDICE_Y_ARQUITECTURA.md) | Dirección / Ingeniería | Ficha ejecutiva, stack real verificado, tabla de 8 especialistas + voces y diagrama Mermaid |
| [`01_MANUAL_DE_USO.md`](./01_MANUAL_DE_USO.md) | Investigador / Clínico | Guía paso a paso de instalación en Mac, conexión con Google, oficina 3D, chat multimodal, voz, casos, biblioteca y agenda |
| [`02_MANUAL_DE_CODIFICACION.md`](./02_MANUAL_DE_CODIFICACION.md) | Desarrolladores / Agentes IA | Árbol de carpetas, endpoints REST/SSE, seguridad Keychain, sistema de diseño, reglas anti-alucinación y empaquetado macOS |
| [`03_BACKLOG_E_HISTORIAS.md`](./03_BACKLOG_E_HISTORIAS.md) | Producto / QA | Historias de usuario (`HU-01` a `HU-12`), estado verificado y backlog técnico evolutivo |
| [`hitos/hito_01_linea_base.md`](./hitos/hito_01_linea_base.md) | Ingeniería / Auditoría | Cierre documental del Hito 01 (`v1.0.0` — Oficina 3D 360°, 8 agentes, PubMed real, auditoría PMID, Biblioteca y ES/EN) |
| [`hitos/hito_02_mac_app_google_adjuntos_voz.md`](./hitos/hito_02_mac_app_google_adjuntos_voz.md) | Ingeniería / Auditoría | Cierre documental del Hito 02 (`v2.0.0` — App nativa macOS + `.dmg`/`.pkg`, Google Auth + Keychain, adjuntos y voz) |
| [`04_BITACORA_CAMBIOS_Y_DEPLOYS.md`](./04_BITACORA_CAMBIOS_Y_DEPLOYS.md) | Gobernanza (*Agente Doc*) | Bitácora con las 4 respuestas obligatorias por intervención y artefactos SHA256 verificados |
| [`05_AUDITORIA_ORDEN_Y_ESTANDARES.md`](./05_AUDITORIA_ORDEN_Y_ESTANDARES.md) | QA / Ciberseguridad | Semáforo de higiene, seguridad Keychain/loopback, rendimiento, accesibilidad, rigor biomédico y recomendaciones |
| [`pdf/Documentacion_VibeCoding_oficina-investigacion_v2.0.pdf`](./pdf/Documentacion_VibeCoding_oficina-investigacion_v2.0.pdf) | Entregable Ejecutivo | Documento PDF A4 vertical consolidado sin emojis crudos listo para archivo y lectura ejecutiva |
