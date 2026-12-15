# 04 · Bitácora de Cambios, Empaquetados y Entregas (*Protocolo Agente Doc*) — Oficina Oftalmológica de Investigación

Registro cronológico inverso y verificable de cada intervención arquitectónica, funcional y de distribución sobre **Oficina Oftalmológica de Investigación** (`/Users/fabian/Claude/Oficina de Investigación`).

---

## Entrada 002 · Lanzamiento `v2.0.0`: Aplicación Nativa macOS (`.app` / `.dmg` / `.pkg`), Conexión con Cuenta de Google + Keychain, Archivos Adjuntos Multimodales y Comunicación Bidireccional por Voz

1. **¿Qué se cambió, commiteó o desplegó?**
   - **Fecha:** `2026-12-15`
   - **Autor:** Fabián Albarracín / Blue (PepinilloLabs)
   - **Versión de paquete:** `v2.0.0` (`CFBundleShortVersionString` = `2.0.0`, `BUNDLE_ID` = `com.pepinillolabs.oficina-investigacion`)
   - **Archivos creados y actualizados:**
     - **Backend y persistencia aislada:** `server.js`, `lib/paths.js`, `lib/google-auth.js`, `lib/chat-attachments.js`, `lib/llm.js`, `lib/library.js`, `lib/pipeline.js`.
     - **Frontend UI, Google Modal, Adjuntos y Voz:** `public/index.html`, `public/app.js`, `public/library.js`, `public/features.js`, `public/features.css`, `public/brand/logo.webp`.
     - **Aplicación nativa macOS y pipeline de distribución:** `macos/OficinaApp.swift`, `macos/generar_icono.swift`, `macos/AppIcon.icns`, `macos/Info.plist`, `macos/entitlements.plist`, `empacar_mac.sh`.
   - **Artefactos distribuibles generados y verificados:**
     - `02-Mac-App/Oficina de Investigacion.app` (`122 MB`, nombre en Finder *«Oficina de Investigación»* vía `es.lproj/InfoPlist.strings`, motor `Node.js v24.22.2` `arm64` embebido).
     - `01-Mac-Instalador/Oficina-Investigacion-macOS-arm64.dmg` (`47 MB` · `48.897.822 bytes` · SHA-256: `943d0c870d3bd38097947d859904846ac737f33578238224e7f842c776969357`).
     - `01-Mac-Instalador/Instalar-Oficina-Investigacion.pkg` (`39 MB` · `41.322.649 bytes` · SHA-256: `0aa8db37753f0105121d1357343fdeb638592495f40c2e6e2250f68b6c369323`).
     - `01-Mac-Instalador/SHA256SUMS.txt`.

2. **¿Qué se usó?**
   - **Swift 5 (`swiftc -O -target arm64-apple-macos13.0`)** con `Cocoa`, `WebKit` (`WKWebView`, `WKUIDelegate`, `WKNavigationDelegate`), `AVFoundation` (`AVCaptureDevice`) y sockets `Darwin` (`pickFreeLoopbackPort`).
   - **Llavero nativo de macOS (`/usr/bin/security`)** bajo el servicio `com.pepinillolabs.oficina-investigacion` para cifrar claves de Google AI Studio y tokens OAuth 2.0 Authorization Code + PKCE (`S256`).
   - **Google Gemini API `v1beta`** para streaming SSE, autodescubrimiento de modelos, visión multimodal (`inlineData` base64 en imágenes clínicas/OCT y PDFs `<= 18 MB`), transcripción médica STT (`transcribeAudio`) y síntesis neural TTS con 8 voces (`Aoede`, `Orus`, `Charon`, `Kore`, `Fenrir`, `Leda`, `Puck`, `Zephyr` + codificador `pcm16ToWav` a 24 kHz) y fallback instantáneo `/usr/bin/say` AAC (`M4A`).
   - **Extractores locales:** `pdftotext` (Poppler), `/usr/bin/textutil` y `/usr/bin/unzip` OOXML.
   - **Herramientas de empaquetado Apple:** `codesign` con `entitlements.plist`, `hdiutil` (`UDZO`), `pkgbuild`, `productbuild` y `shasum -a 256`.

3. **¿Con qué historia o hito se relaciona?**
   - `HU-07`, `HU-08`, `HU-09`, `HU-10`, `HU-11`, `HU-12` → [`hitos/hito_02_mac_app_google_adjuntos_voz.md`](./hitos/hito_02_mac_app_google_adjuntos_voz.md).

4. **¿Cuáles fueron las implicaciones y cómo se verificó?**
   - **Implicaciones:** Transforma la estación local de línea de comandos en un producto de escritorio macOS autónomo listo para instalar en 1 clic por médicos e investigadores, sin exponer `.env` ni requerir Node.js preinstalado, separando los datos mutables del usuario en `~/Library/Application Support/OficinaInvestigacion/data` e incorporando análisis multimodal de imágenes/PDFs en el chat y conversación hablada con cada especialista.
   - **Verificación:**
     - Ejecución limpia del runtime embebido `Contents/Resources/runtime/node --version` → `v24.22.2`.
     - Guardrail anti-secretos en `empacar_mac.sh` (`find ... -name ".env*"` vacío dentro del bundle + `OFICINA_IGNORE_BUNDLED_ENV=1`).
     - Firma digital verificada con `codesign --verify --deep --strict "02-Mac-App/Oficina de Investigacion.app"` → `0` errores.
     - Comprobación criptográfica `shasum -a 256` coincidente bit a bit con `01-Mac-Instalador/SHA256SUMS.txt`.

---

## Entrada 001 · Línea Base `v1.0.0`: Estación Local Node.js, Maqueta 3D 360°, 8 Especialistas IA, PubMed en Tiempo Real, Auditoría Anti-Alucinación, Biblioteca `[DOC:n]` y Salida Bilingüe ES/EN

1. **¿Qué se cambió, commiteó o desplegó?**
   - **Fecha:** `2026-11-14` a `2026-11-25`
   - **Autor:** Fabián Albarracín (PepinilloLabs)
   - **Versión base:** `v1.0.0` (`package.json`, `localhost:4790`)
   - **Módulos fundacionales:**
     - `server.js`, `package.json`, `Iniciar Oficina.command`, `README.md`.
     - `lib/agents.js`, `lib/bios.js`, `lib/pubmed.js`, `lib/pipeline.js`, `lib/library.js`, `lib/exporters.js`, `lib/llm.js`.
     - `public/index.html`, `public/office.js`, `public/app.js`, `public/profiles.js`, `public/library.js`, `public/md.js`, `public/style.css`, `public/profiles.css`, `public/library.css`, `public/theme.css`.

2. **¿Qué se usó?**
   - Node.js puro sin dependencias externas (`http`, `EventEmitter`, `fetch`), NCBI Entrez E-utilities (`esearch.fcgi` + `efetch.fcgi`), Three.js `0.160.0` (`WebGLRenderer`, `OrbitControls`, `ACESFilmicToneMapping`, sombras 4096×4096) y sistema editorial CSS con paleta Azul Marino `#16213A` + Naranja `#FF7A1A`.

3. **¿Con qué historia o hito se relaciona?**
   - `HU-01`, `HU-02`, `HU-03`, `HU-04`, `HU-05`, `HU-06` → [`hitos/hito_01_linea_base.md`](./hitos/hito_01_linea_base.md).

4. **¿Cuáles fueron las implicaciones y cómo se verificó?**
   - **Implicaciones:** Estableció el flujo científico de 10 etapas con restricción dura a registros reales de PubMed, auditoría automática de citas `PMID` y `[DOC:n]`, hasta 2 rondas de revisión crítica, freno `needs_human`, Biblioteca local de 40 MB, Agenda recurrente y traducción cruzada ES ⇄ EN de las 9 entregas.
   - **Verificación:** 6 casos reales de oftalmología ejecutados y persistidos íntegramente en `data/runs/` (`20261114-2311` a `20261125-1957`).
