# Oficina Oftalmológica de Investigación (`v2.0`)

Estación local de investigación biomédica en oftalmología con **maqueta interactiva 3D 360°**, **8 especialistas de IA**, búsqueda en **PubMed en tiempo real** con auditoría automática de PMIDs, **archivos adjuntos multimodales en el chat** (PDF, imágenes OCT, Word, Excel, CSV) y **comunicación bidireccional por voz**.

---

## Instalación rápida en cualquier Mac (Apple Silicon M1–M5 o Intel)

Este método instala la aplicación directamente en tu Mac sin bloqueos de seguridad de Apple (Gatekeeper) y sin necesidad de tener Node.js ni Xcode instalados previamente.

### Opción 1 — Instalación en 1 paso desde Descargas (Recomendada)

1. En esta página de GitHub, haz clic en el botón verde **`<> Code`** → **`Download ZIP`** (se descargará y descomprimirá en tu carpeta `Descargas` / `Downloads`).
2. Abre la app **Terminal** en tu Mac (`⌘ + Espacio` → escribe `Terminal` → `Enter`), copia y pega este comando completo y pulsa **`Enter`**:

```bash
xattr -cr ~/Downloads/oficina-investigacion-main && bash ~/Downloads/oficina-investigacion-main/Instalar-en-esta-Mac.command
```

*(Si ya tienes `git` configurado, también puedes clonar directamente)*:

```bash
git clone https://github.com/falbarra/oficina-investigacion.git ~/OficinaInvestigacion && bash ~/OficinaInvestigacion/Instalar-en-esta-Mac.command
```

En unos segundos quedará instalada **`Oficina de Investigación`** en tu carpeta **Aplicaciones** (`/Applications`) y se abrirá automáticamente.

---

## Primer arranque: Conectar tu cuenta de Google

1. Al abrir la aplicación por primera vez aparecerá la ventana **«Conecta tu cuenta de Google»** (también disponible arriba a la derecha o con `⌘,`).
2. Pulsa **«Iniciar sesión con Google en AI Studio ↗»**, copia tu clave de Gemini y pégala en la ventana.
3. Tu credencial queda **cifrada localmente en el Llavero de macOS (Keychain)** de tu computadora.

---

## Funciones del Chat de la Oficina

- **Archivos adjuntos (`Adjuntar` / `⌘O` / arrastrar / `⌘V`):** sube PDFs científicos, imágenes clínicas OCT, documentos Word, tablas Excel/CSV o referencias bibliográficas directamente en la conversación.
- **Voz bidireccional (`Dictar` + `Voz ON` + `Continuo`):** habla por micrófono con cualquiera de los 8 especialistas y escucha sus respuestas con voces neurales diferenciadas.
- **Documentación completa:** consulta la carpeta [`docs-vibe/`](./docs-vibe/) y el manual ejecutivo en PDF dentro de [`docs-vibe/pdf/`](./docs-vibe/pdf/).
