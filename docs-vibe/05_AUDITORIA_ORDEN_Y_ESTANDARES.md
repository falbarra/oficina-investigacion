# 05 · Auditoría de Orden, Ciberseguridad y Estándares — Oficina Oftalmológica de Investigación (`v2.0.0`)

Auditoría técnica integral ejecutada sobre `/Users/fabian/Claude/Oficina de Investigación` el **2026-12-15**.

---

## 1. Semáforo Ejecutivo por Dimensión

| Dimensión Auditada | Estado | Evidencia Verificada en Código y Artefactos |
|---|---|---|
| **1. Higiene de Directorio y Empaquetado** | **VERDE** | Estructura modular limpia (`lib/`, `public/`, `macos/`, `01-Mac-Instalador/`, `02-Mac-App/`, `data/`, `docs-vibe/`). Cero `node_modules`, cero archivos basura o temporales `.mac_build_tmp` (limpiados con `trap` en `empacar_mac.sh`). |
| **2. Ciberseguridad, Secretos y Red** | **VERDE** | Servidor atado exclusivamente a `127.0.0.1` (`HOST` loopback). Credenciales Google cifradas en **Llavero de macOS (`Keychain`)** vía `/usr/bin/security`. OAuth 2.0 con **PKCE `S256`** y `state` aleatorio. `empacar_mac.sh` purga y bloquea `.env*` y secretos; `OFICINA_IGNORE_BUNDLED_ENV=1` activo en `.app`. Sanitización `path.basename` contra *Path Traversal* y escape HTML en `md.js` / `features.js`. |
| **3. Rendimiento y Autonomía Nativa** | **VERDE** | Binario Swift compilado con `-O` (`arm64-apple-macos13.0`), motor Node `v24.22.2` embebido, arranque loopback `< 300 ms` con pantalla splash nativa, streaming SSE reactivo con `requestAnimationFrame` y `AbortController`, sombras suaves `PCFSoftShadowMap` limitadas a `devicePixelRatio <= 2` y traducción ES/EN con 2 workers concurrentes. |
| **4. Accesibilidad (WCAG / Ergonomía UI)** | **VERDE** | `:focus-visible` de `3px` de alto contraste, soporte `@media (prefers-reduced-motion: reduce)`, roles ARIA (`tablist`, `tab`, `dialog`, `alertdialog`, `aria-modal`, `aria-live="polite"`, `aria-pressed`), navegación completa por teclado/menú macOS (`⌘,`, `⌘O`, `⇧⌘M`, `⌘+`, `⌘-`, `Esc`) y canal dual texto + voz para accesibilidad motora/visual. |
| **5. Rigor Científico y Compliance Médico** | **VERDE** | Consulta en vivo a PubMed (NCBI E-utilities), prohibición por prompt y por auditoría regex (`auditCitations`) de `PMID` no recuperados, separación estricta de documentos propios `[DOC:n]`, bucle crítico con Revisora + freno `needs_human`, marcadores `[CORCHETES]` para declaraciones éticas/conflictos y banner explícito *«Borrador para revisión humana — no es consejo médico individual»*. |
| **6. Gobernanza Git y Operación Offline 3D** | **AMARILLO (Menor)** | El directorio local no tiene repositorio `.git` inicializado y la maqueta 3D carga `Three.js 0.160.0` + Google Fonts desde CDN en el primer uso sin caché (con mensaje de error controlado `.office-err` si no hay red). |

---

## 2. Verificaciones Técnicas Ejecutadas

1. **Integridad de firma digital del paquete nativo macOS:**
   - Comando: `codesign --verify --deep --strict "02-Mac-App/Oficina de Investigacion.app"` → **APROBADO (`0` errores)**.
   - Permisos firmados en `macos/entitlements.plist`: `audio-input` (micrófono), `network.client`, `network.server`, `cs.allow-jit`, `cs.allow-unsigned-executable-memory` y `cs.disable-library-validation` (requeridos por el motor V8 de Node.js `v24.22.2`).
2. **Integridad criptográfica SHA-256 de instaladores (`01-Mac-Instalador/SHA256SUMS.txt`):**
   - `Oficina-Investigacion-macOS-arm64.dmg` (`47 MB`): `943d0c870d3bd38097947d859904846ac737f33578238224e7f842c776969357` → **COINCIDE**.
   - `Instalar-Oficina-Investigacion.pkg` (`39 MB`): `0aa8db37753f0105121d1357343fdeb638592495f40c2e6e2250f68b6c369323` → **COINCIDE**.
3. **Auditoría cero secretos / cero PHI en paquete y documentación:**
   - Ningún archivo `.env`, token OAuth, clave `AIza...` ni dato identificable de paciente (PHI) está presente en el bundle `.app`, en los instaladores `.dmg`/`.pkg` ni en `docs-vibe/`.

---

## 3. Recomendaciones Priorizadas para `v2.1`

1. **Vendorizar `Three.js 0.160.0` y tipografías en `public/vendor/`:** copiar `three.module.js`, `OrbitControls.js`, `RoundedBoxGeometry.js`, `RoomEnvironment.js` y los `.woff2` de `Inter` / `DM Serif Display` dentro de `public/` para que la oficina 3D cargue incluso si la Mac arranca por primera vez sin conexión a internet.
2. **Inicializar control de versiones Git con `.gitignore` blindado:** ignorar `data/`, `.env*`, `*secret*`, `01-Mac-Instalador/` y `02-Mac-App/` para mantener historial de commits granulares sobre el código fuente (`server.js`, `lib/`, `public/`, `macos/`, `empacar_mac.sh` y `docs-vibe/`).
3. **Certificado Developer ID + Notarización Apple (solo si se distribuye a terceros externos):** añadir paso opcional de firma con certificado `Developer ID Application` y `xcrun notarytool` en `empacar_mac.sh` cuando el instalador vaya a descargarse por internet fuera del entorno controlado.
