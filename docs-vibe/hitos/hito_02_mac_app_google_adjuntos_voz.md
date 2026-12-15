# Hito 02 · Evolución `v2.0.0`: Aplicación Nativa macOS, Conexión con Cuenta de Google + Keychain, Adjuntos Multimodales y Voz Bidireccional

| Campo | Detalle verificado |
|---|---|
| **Proyecto** | Oficina Oftalmológica de Investigación (`oficina-investigacion` · Dominio `D4`) |
| **Versión del hito** | `v2.0.0` (`macos/Info.plist` · `empacar_mac.sh`) |
| **Fecha de cierre** | `2026-12-15` |
| **Estado** | **Cerrado, firmado y empaquetado (`.app`, `.dmg` y `.pkg`)** |
| **Historias cubiertas** | `HU-07`, `HU-08`, `HU-09`, `HU-10`, `HU-11`, `HU-12` |

---

## 1. Objetivo del Hito

Empaquetar la Oficina Oftalmológica de Investigación como una **aplicación nativa de escritorio para macOS** (`Apple Silicon arm64`) completamente autónoma —sin depender de `.env`, terminal ni Node.js instalado en el equipo del médico— incorporando conexión guiada con **Cuenta de Google** respaldada por el **Llavero de macOS (`Keychain`)**, **archivos adjuntos multimodales en el chat** y **comunicación bidireccional por voz** con 8 voces neurales diferenciadas por especialista.

---

## 2. Entregables Técnicos Implementados y Verificados

### 2.1 Conexión con Cuenta de Google y Llavero de macOS (`lib/google-auth.js`, `#google-modal`)
- **Solicitud automática en primer inicio:** cuando `needsGooglePrompt` es `true`, la interfaz abre automáticamente `#google-modal` al arrancar (también accesible desde `#google-btn` o `⌘,`).
- **Doble flujo oficial:**
  1. **Vinculación rápida en 1 paso con Google AI Studio (`POST /api/auth/google/key`):** verifica la clave en vivo contra `generativelanguage.googleapis.com/v1beta/models` antes de guardarla.
  2. **OAuth 2.0 Authorization Code + PKCE Loopback (`POST /api/auth/google/oauth/start` → `GET /api/auth/google/callback`):** genera `code_verifier` y `code_challenge` `S256`, intercambia tokens en `oauth2.googleapis.com/token`, obtiene el perfil OpenID Connect (`email`, `name`, `picture`), refresca tokens automáticamente (`refreshOAuthIfNeeded`) y reactiva la ventana de la app vía `osascript`.
- **Autodescubrimiento y cambio dinámico de modelos Gemini:** descubre y ordena los modelos habilitados en la cuenta (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`, etc.), permite cambiar el modelo activo (`PATCH /api/auth/google/model`) y aplica `geminiCooldown` automático ante errores `429`/`503`/`404`.
- **Cifrado nativo en Keychain:** secretos guardados en el Llavero de macOS mediante `/usr/bin/security` (`KEYCHAIN_SERVICE = 'com.pepinillolabs.oficina-investigacion'`, `KEYCHAIN_ACCOUNT = 'google-gemini-credentials'`), sin exponer jamás tokens en `/api/auth/google/status`.

### 2.2 Archivos Adjuntos Multimodales en el Chat (`lib/chat-attachments.js`, `public/features.js`)
- Subida de hasta **30 MB por archivo** (hasta 8 archivos por mensaje) mediante botón **`Adjuntar`** (`⌘O`), **Drag & Drop** sobre `#tab-chat` o pegado directo desde portapapeles (**`⌘V`**).
- **Visión multimodal nativa en Gemini (`inlineData` base64):** inspección visual directa de imágenes clínicas/OCT (`PNG`, `JPG`, `JPEG`, `WEBP`, `GIF`) y PDFs científicos (`<= 18 MB`).
- **Extracción textual multi-formato:** `pdftotext` (PDF), `/usr/bin/textutil` (`DOCX`, `DOC`, `RTF`, `ODT`, `HTML`), `unzip` OOXML (`XLSX`, `PPTX`) y lectura UTF-8 para `CSV`, `TSV`, `TXT`, `MD`, `JSON`, `BIB`, `RIS`, `NBIB`, `XML`, `TEX` y `YAML`.
- Opción integrada **`Guardar también en Biblioteca`** para indexar el adjunto simultáneamente como `[DOC:n]`.

### 2.3 Comunicación Bidireccional por Voz (`lib/llm.js`, `public/features.js`, `public/features.css`)
- **Cápsula unificada de entrada a ancho completo:** rediseño ergonómico de `#chatform.composer` con `textarea` autoajustable y barra inferior con `Adjuntar`, `Dictar` y `Enviar`.
- **Dictado clínico (STT):** captura con `MediaRecorder` + vúmetro en tiempo real de 12 barras (`AudioContext` + `AnalyserNode`), vista previa opcional Web Speech (`es-VE`) y transcripción médica multimodal en Gemini (`POST /api/voice/transcribe`) optimizada para terminología oftalmológica (`SLT`, `MIGS`, `GATT`, `OCT`, `OCTA`, `anti-VEGF`, `PMID`, etc.).
- **Síntesis de voz por especialista (TTS):** controles `Voz ON/OFF`, modo `Continuo` manos libres, botón `Silenciar` y botón `Escuchar` en cada respuesta (`POST /api/voice/tts`), con **8 voces neurales diferenciadas** en Gemini (`Aoede`, `Orus`, `Charon`, `Kore`, `Fenrir`, `Leda`, `Puck`, `Zephyr`, convertidas de PCM16 24 kHz a WAV RIFF) y respaldo offline instantáneo en macOS (`/usr/bin/say --data-format=aac`).

### 2.4 Aplicación Nativa macOS e Instaladores (`macos/*`, `empacar_mac.sh`, `lib/paths.js`)
- **Wrapper nativo Swift (`macos/OficinaApp.swift`):** Cocoa + `WKWebView` + `AVFoundation`, menú nativo macOS completo, pantalla splash azul marino `#16213A`, selector libre de puerto loopback (`4790` o efímero), diálogos nativos `NSOpenPanel` / `NSSavePanel`, permisos de micrófono acotados a loopback y datos mutables aislados en `~/Library/Application Support/OficinaInvestigacion/data`.
- **Icono oficial (`macos/generar_icono.swift` → `macos/AppIcon.icns`):** squircle macOS Sequoia 1024×1024 generado programáticamente con CoreGraphics.

---

## 3. Artefactos de Distribución Verificados

| Artefacto | Ruta relativa | Tamaño | Firma / SHA-256 verificado |
|---|---|---|---|
| **App Nativa macOS** | `02-Mac-App/Oficina de Investigacion.app` | `122 MB` | `codesign --verify --deep --strict` **OK** · Node `v24.22.2` `arm64` embebido |
| **Imagen de Disco DMG** | `01-Mac-Instalador/Oficina-Investigacion-macOS-arm64.dmg` | `47 MB` (`48.897.822 B`) | `943d0c870d3bd38097947d859904846ac737f33578238224e7f842c776969357` |
| **Instalador Guiado PKG** | `01-Mac-Instalador/Instalar-Oficina-Investigacion.pkg` | `39 MB` (`41.322.649 B`) | `0aa8db37753f0105121d1357343fdeb638592495f40c2e6e2250f68b6c369323` |
