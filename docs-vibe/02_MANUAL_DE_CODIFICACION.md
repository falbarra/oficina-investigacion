# 02 · Manual de Codificación, Seguridad y Empaquetado — Oficina Oftalmológica de Investigación (`v2.0.0`)

Referencia técnica verificada en el código fuente de `/Users/fabian/Claude/Oficina de Investigación` para desarrolladores y agentes de IA.

> **Nota crítica sobre el sistema de archivos macOS (APFS Unicode NFD):** El nombre del directorio canónico en disco utiliza la forma descompuesta NFD (`Investigacio\u0301n`). Al invocar herramientas programáticas o scripts POSIX fuera del directorio de trabajo, debe preservarse exactamente la secuencia NFD de la ruta. Por diseño, el bundle ejecutable compilado se denomina `Oficina de Investigacion.app` en ASCII limpio y proyecta el título acentuado **«Oficina de Investigación»** en Finder mediante `Contents/Resources/es.lproj/InfoPlist.strings`, evitando problemas con instaladores `pkgbuild` / `codesign`.

---

## 1. Árbol de Carpetas y Responsabilidades

```text
/Users/fabian/Claude/Oficina de Investigación/
├── package.json                       # Manifiesto Node.js (>=18, cero dependencias externas)
├── server.js                          # Servidor HTTP loopback (127.0.0.1:4790), API REST, SSE y Scheduler (30 s)
├── Iniciar Oficina.command            # Lanzador rápido zsh para modo CLI local + apertura de navegador
├── empacar_mac.sh                     # Pipeline oficial de compilación, firma y empaquetado macOS (.app, .dmg, .pkg)
├── README.md                          # Resumen funcional base del proyecto
├── lib/
│   ├── paths.js                       # Resolución de rutas mutables (./data vs ~/Library/Application Support/...)
│   ├── google-auth.js                 # Google AI Studio + OAuth 2.0 PKCE + Auto-refresh + Llavero macOS (security)
│   ├── llm.js                         # Motor IA unificado: Gemini v1beta (SSE, Visión, STT, 8 Voces TTS), Anthropic, CLI, Demo
│   ├── chat-attachments.js            # Subida (30 MB), extracción textual (pdftotext/textutil/unzip) e inlineData base64
│   ├── agents.js                      # Definición, colores y system prompts anti-alucinación de los 8 especialistas
│   ├── bios.js                        # Biografías detalladas, entradas/salidas y especialidades de cada miembro
│   ├── pubmed.js                      # Cliente NCBI Entrez E-utilities (esearch.fcgi + efetch.fcgi) y parser XML
│   ├── pipeline.js                    # Orquestador de las 10 etapas, auditoría de PMIDs/DOCs y traducción paralela ES/EN
│   ├── library.js                     # Biblioteca de apoyo [DOC:n] (40 MB, indexación y ranking TF por párrafo)
│   └── exporters.js                   # Generadores HTML autónomos para manuscrito imprimible A4 y presentación
├── public/
│   ├── index.html                     # Estructura principal, importmap Three.js 0.160.0 y modal de Cuenta de Google
│   ├── style.css                      # Sistema de layout base, fichas de agentes, visor modal y animaciones CSS
│   ├── profiles.css                   # Estilos de fichas biográficas y grilla de Equipo
│   ├── library.css                    # Estilos de zona drag & drop y listado de Biblioteca
│   ├── theme.css                      # Sobrescritura cromática oficial (Azul marino #16213A + Azul #2D6CDF + Naranja #FF7A1A)
│   ├── features.css                   # Píldora Google, modal OAuth/AI Studio, cápsula unificada de chat, adjuntos y vúmetro
│   ├── md.js                          # Parser Markdown ligero compartido cliente/servidor con auto-link de PMIDs
│   ├── office.js                      # Escena 3D Three.js a 360° (6 departamentos, avatares low-poly, día/noche, handoffs)
│   ├── profiles.js                    # Renderizado de perfiles y métricas de desempeño por agente
│   ├── library.js                     # Cliente de subida de archivos/carpetas (webkitdirectory) y vista previa de texto
│   ├── app.js                         # Estado reactivo S, cliente EventSource SSE, chat, visor ES/EN y agenda
│   ├── features.js                    # Cliente de Google Auth, bandeja de adjuntos, MediaRecorder + vúmetro y reproductor TTS
│   └── brand/
│       ├── LEEME.txt                  # Instrucciones para reemplazo de isotipo en cabecera
│       └── logo.webp                  # Logo activo de cabecera (Dr. Jesús Salvatierra)
├── macos/
│   ├── OficinaApp.swift               # App nativa Cocoa + WKWebView + AVFoundation + gestor de puerto/proceso Node
│   ├── generar_icono.swift            # Generador CoreGraphics 1024x1024 squircle macOS Sequoia -> AppIcon.icns
│   ├── AppIcon.icns                   # Icono compilado multipunto (1,32 MB)
│   ├── Info.plist                     # Metadatos del bundle v2.0.0, NSMicrophoneUsageDescription y ATS local
│   └── entitlements.plist             # Permisos firmados: audio-input, network.client/server y JIT para runtime Node
├── data/                              # Datos mutables en modo desarrollo CLI (excluido de secretos en empaquetado)
│   ├── runs/                          # JSON de estado y subcarpetas con entregables .es/.en (.md y .html) por caso
│   ├── chats/                         # Historiales de conversación por especialista (<agentId>.json, últimos 60 turnos)
│   ├── library/                       # index.json y files/ (<id>-<nombre> + <id>.txt extraído)
│   ├── chat_uploads/                  # Binarios adjuntados al chat y metadatos <id>.meta.json
│   └── schedule.json                  # Tareas recurrentes diarias/semanales de la Agenda
├── 02-Mac-App/
│   └── Oficina de Investigacion.app   # Aplicación nativa autónoma firmada con Node v24.22.2 arm64 embebido (122 MB)
├── 01-Mac-Instalador/
│   ├── Oficina-Investigacion-macOS-arm64.dmg  # Imagen UDZO arrastrable a /Applications (47 MB)
│   ├── Instalar-Oficina-Investigacion.pkg     # Instalador guiado productbuild con postinstall (39 MB)
│   └── SHA256SUMS.txt                 # Sumas criptográficas SHA-256 verificadas de ambos instaladores
└── docs-vibe/                         # Gobernanza documental Nexo + hitos/ + pdf/
```

---

## 2. Convenciones de Arquitectura y Código

1. **Cero dependencias NPM (`node_modules` inexistente):**
   - Todo el backend funciona exclusivamente con APIs nativas de Node.js (`>= 18`, `fetch` global, `Web Streams`, `AbortController`, `EventEmitter`, `crypto`) y herramientas estándar del sistema macOS (`/usr/bin/security`, `/usr/bin/textutil`, `/usr/bin/unzip`, `/usr/bin/say`, `/usr/bin/osascript`) más `pdftotext` si Poppler está presente en `PATH`.
   - No introducir dependencias en `package.json` salvo aprobación arquitectónica expresa, ya que `empacar_mac.sh` empaqueta el binario puro de Node.js y el código fuente limpio sin `node_modules`.
2. **Separación estricta entre bundle inmutable y datos de usuario (`lib/paths.js`):**
   - Nunca construir rutas de escritura relativas a `__dirname` fuera de `lib/paths.js`.
   - Todos los módulos importan `{ DATA_DIR, CHATS_DIR, RUNS_DIR, LIBRARY_DIR, CHAT_UPLOADS_DIR, TMP_VOICE_DIR }` desde `lib/paths.js`.
   - Cuando `OficinaApp.swift` lanza el servidor embebido dentro de `/Applications/Oficina de Investigacion.app`, inyecta `OFICINA_DATA_DIR=~/Library/Application Support/OficinaInvestigacion/data`, `OFICINA_DESKTOP_APP=1` y `OFICINA_IGNORE_BUNDLED_ENV=1`. En el primer arranque, `seedInitialDataIfNeeded()` copia sin sobrescribir los casos demostrativos incluidos en el paquete.
3. **Módulo compartido cliente/servidor (`public/md.js`):**
   - `md.js` se ejecuta tanto en el navegador (`window.MD`) como en Node (`lib/exporters.js`) para renderizar Markdown seguro (escapando `<`, `>`, `&`, `"`) y transformar `[PMID:12345678]` o `PMID 12345678` en hipervínculos directos a `https://pubmed.ncbi.nlm.nih.gov/12345678/`.
4. **Inyección segura de contexto anti-Prompt-Injection:**
   - Tanto el material de Biblioteca (`lib/library.js`) como el contexto de chat (`server.js`) encapsulan los documentos del usuario bajo delimitadores explícitos advirtiendo al modelo que el contenido es **material de consulta y no instrucciones operativas**.

---

## 3. Catálogo Completo de Endpoints REST y SSE (`server.js`)

| Método | Ruta | Descripción y contrato |
|---|---|---|
| `GET` | `/api/health` | Sonda de arranque usada por `OficinaApp.swift` (`{ ok: true, port, engine }`) |
| `GET` | `/api/agents` | Lista pública de los 8 especialistas (con `bio`, sin `system` prompt), las 10 `STAGES` y `engineInfo()` |
| `GET` | `/api/events` | Canal `text/event-stream` global (keep-alive cada 20 s) para eventos `run`, `run_deleted`, `stage`, `delta`, `handoff`, `log` y `auth` |
| `GET` | `/api/auth/google/status` | Estado público de conexión con Google (`connected`, `method`, `needsGooglePrompt`, `email`, `activeModel`, `availableModels`, `keychainBacked`) — **nunca devuelve secretos** |
| `POST` | `/api/auth/google/key` | Valida en vivo una clave de Google AI Studio (`verifyAndListModels`), la cifra en Keychain y activa el modelo preferido |
| `POST` | `/api/auth/google/oauth/start` | Genera sesión efímera PKCE (`S256`, TTL 15 min) y devuelve URL de autorización `accounts.google.com/o/oauth2/v2/auth` |
| `GET` | `/api/auth/google/callback` | Intercambia `code` + `code_verifier` en `oauth2.googleapis.com/token`, consulta `userinfo`, guarda tokens en Keychain, emite evento SSE `auth` y reactiva la ventana macOS |
| `PATCH` | `/api/auth/google/model` | Cambia el modelo Gemini preferido (`preferredModel`) en caliente |
| `DELETE` | `/api/auth/google` | Elimina secretos del Llavero de macOS (`delete-generic-password`) y marca `disconnectedByUser: true` |
| `POST` | `/api/chat` | Streaming SSE de conversación con un especialista (`{ agent, message, runId, attachments[] }`) con `AbortController` ligado al cierre del socket |
| `POST` | `/api/chat/upload` | Recibe binario crudo (`<= 30 MB`) con `?name=&mime=&library=0|1`, extrae texto, prepara `multimodalMime` y devuelve metadatos públicos |
| `GET` | `/api/chat/file/:id` | Sirve el archivo adjunto para miniaturas o descarga forzada (`?dl=1` con `NSSavePanel` en la app nativa) |
| `GET / DELETE` | `/api/chat/:agentId` | Recupera o limpia el historial de conversación de un especialista |
| `POST` | `/api/voice/transcribe` | Recibe blob de audio (`<= 20 MB`, `audio/webm`, `audio/mp4`, etc.) y devuelve `{ text }` transcrito con vocabulario oftalmológico en Gemini |
| `POST` | `/api/voice/tts` | Recibe `{ text, agent }` y devuelve audio binario `audio/wav` (Gemini Neural TTS PCM16 24 kHz → WAV) o `audio/mp4` (fallback `/usr/bin/say` AAC) |
| `GET / PATCH` | `/api/library` | Lista documentos y estadísticas de Biblioteca o activa/desactiva todos en bloque |
| `POST` | `/api/library/upload` | Sube documento a Biblioteca (`<= 40 MB`, soporta `path` relativo para carpetas completas) |
| `GET` | `/api/library/:id/text` | Devuelve vista previa de hasta 12.000 caracteres del texto extraído del documento `DOC:id` |
| `PATCH / DELETE` | `/api/library/:id` | Activa/desactiva o elimina un documento individual de la Biblioteca |
| `GET / POST / DELETE` | `/api/runs` | Lista corridas, crea e inicia un nuevo caso o borra todo el historial finalizado (respetando casos `running`) |
| `GET / DELETE` | `/api/runs/:id` | Devuelve el detalle completo de un caso (incluyendo `outputs`, `outputsAlt` y `records`) o lo elimina |
| `POST` | `/api/runs/:id/continue` | Reanuda desde `sintesis` un caso detenido en `needs_human` bajo responsabilidad explícita del investigador |
| `POST` | `/api/runs/:id/cancel` | Aborta inmediatamente el `AbortController` de un caso en ejecución o descarta uno en pausa |
| `GET` | `/api/runs/:id/file/:file` | Sirve o descarga (`?dl=1`) cualquier archivo `.md` o `.html` generado en la carpeta del caso |
| `GET / POST` | `/api/schedule` | Lista o programa una investigación recurrente (`daily` o `weekly`) |
| `PATCH / DELETE` | `/api/schedule/:id` | Pausa/reactiva o elimina una entrada de la Agenda |

---

## 4. Seguridad, Llavero de macOS y Aislamiento de Red

1. **Loopback exclusivo (`127.0.0.1`):**
   - `server.js` escucha únicamente en `HOST = '127.0.0.1'` (nunca en `0.0.0.0`), impidiendo que otros dispositivos en la misma red Wi-Fi accedan a la estación o a sus endpoints locales.
2. **Cifrado de credenciales en el Llavero de macOS (`lib/google-auth.js`):**
   - Las claves de Google AI Studio (`apiKey`) y los tokens OAuth 2.0 (`oauthAccessToken`, `oauthRefreshToken`, `oauthClientSecret`) se codifican y almacenan en el **Keychain del usuario** vía `/usr/bin/security add-generic-password -U -a google-gemini-credentials -s com.pepinillolabs.oficina-investigacion`.
   - El archivo `data/google_account.json` (`mode: 0o600`) guarda únicamente metadatos no sensibles (`email`, `name`, `preferredModel`, `availableModels`, `oauthClientId`, `gcpProjectId`).
   - En sistemas no-macOS existe respaldo local con permisos `0o600` (`.google_secret.json`), el cual se borra automáticamente en macOS en cuanto Keychain confirma escritura (`r.status === 0`).
3. **Aislamiento de `.env` en el paquete distribuible:**
   - `empacar_mac.sh` jamás copia `.env`, historiales de chat ni archivos `*secret*` o `google_account.json`, ejecuta un barrido explícito `find ... -delete` y aborta con código de error si detecta cualquier `.env*` dentro de `Contents/`.
   - Además, `OficinaApp.swift` arranca el motor Node con `OFICINA_IGNORE_BUNDLED_ENV=1`.
4. **Sanitización de rutas (prevención de Path Traversal):**
   - Todos los accesos a archivos dinámicos usan `path.basename(...)` (`chatFile`, `getFileStreamInfo`, `/api/runs/:id/file/:file`) y validación `f.startsWith(PUBLIC)` en el servidor de estáticos.
5. **Delegación segura de micrófono y enlaces externos (`OficinaApp.swift`):**
   - `requestMediaCapturePermissionFor` solo concede captura de audio si `isLocalHost(origin.host)` es verdadero (`127.0.0.1` o `localhost`), consultando `AVCaptureDevice.authorizationStatus(for: .audio)`.
   - Cualquier navegación hacia dominios externos (`aistudio.google.com`, `accounts.google.com`, `pubmed.ncbi.nlm.nih.gov`) se cancela dentro del `WKWebView` y se abre de forma segura en el navegador del sistema mediante `NSWorkspace.shared.open(url)`.

---

## 5. Sistema de Diseño Visual

| Token / Elemento | Valor verificado | Archivos |
|---|---|---|
| **Estructura primaria (`--navy` / `--navy2`)** | `#16213A` / `#1F2E52` | `public/theme.css`, `macos/OficinaApp.swift` |
| **Azul interactivo (`--blue`)** | `#2D6CDF` (suave `#eef2fb`, borde `#d5ddf0`) | `public/theme.css`, `public/features.css` |
| **Acento cálido de marca (`--gold` / `--teal`)** | `#FF7A1A` (oscuro `#C4560A`) | `public/style.css`, `public/office.js` |
| **Fondo general y tarjetas (`--bg` / `--card`)** | `#faf6f1` / `#ffffff` | `public/style.css` |
| **Semáforo de estados** | Éxito `#2fa84f` · Ámbar `#e8a317` · Peligro `#d9483b` / `#b3261e` | `public/style.css`, `public/features.css` |
| **Tipografías UI y Editorial** | `Inter` (`400..800`) + `DM Serif Display` | `public/index.html`, `public/style.css` |
| **Cápsula unificada de chat** | `#chatform.composer`: contenedor blanco `border-radius: 14px`, `textarea` autoajustable hasta `108px` + `.composer-bar` inferior con `Adjuntar`, `Dictar` y `Enviar` | `public/index.html`, `public/features.css`, `public/features.js` |
| **Accesibilidad base** | `:focus-visible` de `3px`, `prefers-reduced-motion: reduce`, `aria-live="polite"`, `role="dialog"` / `alertdialog` | `public/style.css`, `public/index.html`, `public/app.js` |

---

## 6. Variables de Entorno Soportadas (Sin Secretos)

En la aplicación nativa macOS **no se requiere ninguna variable manual** (todo se gestiona desde la UI + Keychain). En modo desarrollo CLI (`node server.js`) se reconocen opcionalmente:

| Variable | Valor por defecto | Propósito |
|---|---|---|
| `PORT` | `4790` | Puerto TCP loopback local (`127.0.0.1`) |
| `OFICINA_DATA_DIR` | `./data` | Ruta absoluta para persistencia mutable (`runs`, `chats`, `library`, `chat_uploads`, `schedule.json`) |
| `OFICINA_ENGINE` | *(autodetección)* | Fuerza motor: `gemini`, `api`, `cli` o `demo` |
| `OFICINA_MODEL` | `gemini-2.5-flash` / `claude-sonnet-4-5` | Modelo preferido inicial en modo entorno CLI |
| `GEMINI_API_KEY` / `GOOGLE_API_KEY` | *(vacío)* | Clave de desarrollo CLI si no se ha vinculado cuenta en Keychain |
| `GOOGLE_OAUTH_CLIENT_ID` | *(vacío)* | Pre-rellena el Client ID de escritorio en la pestaña OAuth 2.0 |
| `GOOGLE_CLOUD_PROJECT` | *(vacío)* | Proyecto GCP opcional para cabecera `x-goog-user-project` |
| `ANTHROPIC_API_KEY` | *(vacío)* | Habilita motor secundario Anthropic Messages API en modo CLI |
| `OFICINA_DESKTOP_APP` | `0` (`1` en `.app`) | Desactiva detección de CLI externa dentro del paquete nativo |
| `OFICINA_IGNORE_BUNDLED_ENV` | `0` (`1` en `.app`) | Impide leer archivos `.env` o claves heredadas del shell en la app empaquetada |

---

## 7. Comandos de Ejecución, Compilación y Empaquetado

```bash
# 1. Ejecutar en modo desarrollo local (abre en http://localhost:4790)
cd "/Users/fabian/Claude/Oficina de Investigación"
node server.js

# 2. Verificar sintaxis JavaScript de todos los módulos backend y frontend
node --check server.js
for f in lib/*.js public/*.js; do node --check "$f"; done

# 3. Recompilar icono, binario Swift arm64, .app firmada, .dmg, .pkg y SHA256SUMS.txt
./empacar_mac.sh

# 4. Verificar firma digital estricta y checksums de distribución
codesign --verify --deep --strict "02-Mac-App/Oficina de Investigacion.app"
(cd "01-Mac-Instalador" && shasum -a 256 -c SHA256SUMS.txt)
```
