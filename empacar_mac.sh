#!/bin/bash
# ==============================================================================
# Empaquetador Oficial macOS — Oficina Oftalmológica de Investigación v2.0
# Genera:
#   - 02-Mac-App/Oficina de Investigación.app  (App nativa Cocoa + WKWebView + Node autónomo)
#   - 01-Mac-Instalador/Oficina-Investigacion-macOS-<arch>.dmg  (Imagen de disco arrastrar a Applications)
#   - 01-Mac-Instalador/Instalar-Oficina-Investigacion.pkg      (Asistente instalador guiado macOS)
#   - 01-Mac-Instalador/SHA256SUMS.txt
# ==============================================================================
set -euo pipefail
export COPYFILE_DISABLE=1

ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT_INST="$ROOT/01-Mac-Instalador"
OUT_APP="$ROOT/02-Mac-App"
APP_NAME="Oficina de Investigacion.app"
EXEC_NAME="OficinaInvestigacion"
BUNDLE_ID="com.pepinillolabs.oficina-investigacion"
VERSION="2.0.0"
ARCH="$(uname -m)"
DMG_NAME="Oficina-Investigacion-macOS-${ARCH}.dmg"
PKG_NAME="Instalar-Oficina-Investigacion.pkg"

WORK="$(mktemp -d "$ROOT/.mac_build_tmp.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

echo "1/6 Generando icono nativo macOS (AppIcon.icns)..."
/usr/bin/swift "$ROOT/macos/generar_icono.swift" "$ROOT/macos"
if [ ! -f "$ROOT/macos/AppIcon.icns" ]; then
  echo "ERROR: No se generó AppIcon.icns"
  exit 1
fi

echo "2/6 Compilando aplicación nativa Swift + WebKit ($ARCH)..."
APP_TMP="$WORK/$APP_NAME"
mkdir -p "$APP_TMP/Contents/MacOS"
mkdir -p "$APP_TMP/Contents/Resources/runtime"
mkdir -p "$APP_TMP/Contents/Resources/app"

/usr/bin/swiftc \
  -swift-version 5 \
  -O \
  -target "${ARCH}-apple-macos13.0" \
  -framework Cocoa \
  -framework WebKit \
  -framework AVFoundation \
  "$ROOT/macos/OficinaApp.swift" \
  -o "$APP_TMP/Contents/MacOS/$EXEC_NAME"

chmod +x "$APP_TMP/Contents/MacOS/$EXEC_NAME"
cp "$ROOT/macos/Info.plist" "$APP_TMP/Contents/Info.plist"
cp "$ROOT/macos/AppIcon.icns" "$APP_TMP/Contents/Resources/AppIcon.icns"
mkdir -p "$APP_TMP/Contents/Resources/es.lproj"
cat > "$APP_TMP/Contents/Resources/es.lproj/InfoPlist.strings" <<'STR'
"CFBundleDisplayName" = "Oficina de Investigación";
"CFBundleName" = "Oficina de Investigación";
STR
printf "APPL????" > "$APP_TMP/Contents/PkgInfo"

echo "3/6 Integrando motor Node.js autónomo y código limpio (sin .env ni secretos)..."
NODE_BIN="$(python3 -c 'import os, shutil; p = shutil.which("node"); print(os.path.realpath(p) if p else "")')"
if [ -z "$NODE_BIN" ] || [ ! -x "$NODE_BIN" ]; then
  for cand in /Users/fabian/.nvm/versions/node/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
    if [ -x "$cand" ]; then
      NODE_BIN="$(python3 -c "import os,sys; print(os.path.realpath(sys.argv[1]))" "$cand")"
      break
    fi
  done
fi
if [ -z "$NODE_BIN" ] || [ ! -x "$NODE_BIN" ]; then
  echo "ERROR: No se encontró binario Node.js para empaquetar."
  exit 1
fi

cp "$NODE_BIN" "$APP_TMP/Contents/Resources/runtime/node"
chmod +x "$APP_TMP/Contents/Resources/runtime/node"

# Copiar únicamente archivos de aplicación limpios (JAMÁS copiar .env, chats privados ni credenciales)
cp "$ROOT/server.js" "$APP_TMP/Contents/Resources/app/server.js"
cp "$ROOT/package.json" "$APP_TMP/Contents/Resources/app/package.json"
[ -f "$ROOT/README.md" ] && cp "$ROOT/README.md" "$APP_TMP/Contents/Resources/app/README.md"
cp -R "$ROOT/lib" "$APP_TMP/Contents/Resources/app/lib"
cp -R "$ROOT/public" "$APP_TMP/Contents/Resources/app/public"

mkdir -p "$APP_TMP/Contents/Resources/app/data/runs"
mkdir -p "$APP_TMP/Contents/Resources/app/data/chats"
mkdir -p "$APP_TMP/Contents/Resources/app/data/library/files"
mkdir -p "$APP_TMP/Contents/Resources/app/data/chat_uploads/files"
printf '{"seq":1,"docs":[]}\n' > "$APP_TMP/Contents/Resources/app/data/library/index.json"
printf '[]\n' > "$APP_TMP/Contents/Resources/app/data/chat_uploads/index.json"
printf '[]\n' > "$APP_TMP/Contents/Resources/app/data/schedule.json"

# Semilla opcional de casos demostrativos (sin credenciales ni chats privados)
if [ -d "$ROOT/data/runs" ]; then
  cp -R "$ROOT/data/runs/"* "$APP_TMP/Contents/Resources/app/data/runs/" 2>/dev/null || true
fi

# Guardrail estricto: eliminar cualquier rastro accidental de .env o archivos ocultos sensibles
find "$APP_TMP/Contents/Resources/app" \( -name ".env*" -o -name ".DS_Store" -o -name "*secret*" -o -name "google_account.json" \) -delete

if [ -n "$(find "$APP_TMP" -name ".env*" -print)" ]; then
  echo "ERROR CRÍTICO DE SEGURIDAD: Se detectó un archivo .env dentro del paquete."
  exit 1
fi

echo "4/6 Firmando paquete macOS con permisos de Micrófono, Red y Llavero..."
xattr -cr "$APP_TMP" || true
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$APP_TMP/Contents/Resources/runtime/node"
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$APP_TMP/Contents/MacOS/$EXEC_NAME"
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$APP_TMP"
/usr/bin/codesign --verify --deep --strict "$APP_TMP"

# Verificar ejecución del motor Node firmado en Apple Silicon
NODE_CHECK="$("$APP_TMP/Contents/Resources/runtime/node" -e "console.log('NODE_RUNTIME_OK_' + process.version)")"
echo "   → Runtime verificado: $NODE_CHECK"

mkdir -p "$OUT_APP" "$OUT_INST"
rm -rf "$OUT_APP/$APP_NAME" "$OUT_APP/Oficina de Investigación.app" "$OUT_APP/Oficina de Investigación.app"
mv "$APP_TMP" "$OUT_APP/$APP_NAME"
/usr/bin/xattr -cr "$OUT_APP/$APP_NAME" 2>/dev/null || true
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$OUT_APP/$APP_NAME/Contents/Resources/runtime/node"
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$OUT_APP/$APP_NAME/Contents/MacOS/$EXEC_NAME"
/usr/bin/codesign --force --entitlements "$ROOT/macos/entitlements.plist" --sign - "$OUT_APP/$APP_NAME"
/usr/bin/codesign --verify --deep --strict "$OUT_APP/$APP_NAME"

echo "5/6 Creando imagen de disco instalable ($DMG_NAME)..."
DMG_STAGE="$WORK/dmg_stage"
mkdir -p "$DMG_STAGE"
/usr/bin/ditto --norsrc "$OUT_APP/$APP_NAME" "$DMG_STAGE/$APP_NAME"
ln -s /Applications "$DMG_STAGE/Applications"

cat > "$DMG_STAGE/COMO_INSTALAR.txt" <<'TXT'
Oficina Oftalmológica de Investigación para macOS (v2.0)
========================================================

INSTALACIÓN EN 2 PASOS:
1. Arrastra "Oficina de Investigacion.app" hacia la carpeta "Applications" (Aplicaciones).
2. Ábrela desde Aplicaciones o Launchpad.
   (Si macOS muestra un aviso en el primer arranque por firma local, haz clic derecho
    sobre "Oficina de Investigacion.app" -> Abrir -> Abrir, o utiliza el instalador
    guiado "Instalar-Oficina-Investigacion.pkg" incluido en 01-Mac-Instalador/.)

CONEXIÓN CON TU CUENTA DE GOOGLE (IA GEMINI):
- Al abrir la aplicación por primera vez se mostrará automáticamente la ventana
  "Conecta tu cuenta de Google" (también accesible desde el botón superior derecho
  o con Cmd + ,).
- Puedes vincular tu cuenta de Google mediante Google AI Studio (1 paso) o mediante
  OAuth 2.0 Directo. Tu credencial se cifra localmente en el Llavero de macOS.

ARCHIVOS ADJUNTOS Y VOZ EN EL CHAT:
- Usa el botón "Adjuntar" (o arrastra archivos / pega imágenes con Cmd+V) para subir
  PDFs, imágenes clínicas OCT, Word, Excel, CSV o referencias directamente al chat.
- Usa el botón "Dictar" para hablar con los especialistas por micrófono y activa
  "Voz ON" o "Continuo" para conversar por voz en tiempo real.

DATOS LOCALES DEL USUARIO:
~/Library/Application Support/OficinaInvestigacion/
TXT

rm -f "$OUT_INST/$DMG_NAME"
/usr/bin/hdiutil create \
  -volname "Oficina de Investigación" \
  -srcfolder "$DMG_STAGE" \
  -ov \
  -format UDZO \
  "$OUT_INST/$DMG_NAME" >/dev/null

echo "6/6 Creando asistente instalador nativo macOS ($PKG_NAME)..."
PKG_ROOT="$WORK/pkg_root/Applications"
PKG_SCRIPTS="$WORK/pkg_scripts"
PKG_RES="$WORK/pkg_resources"
mkdir -p "$PKG_ROOT" "$PKG_SCRIPTS" "$PKG_RES"

/usr/bin/ditto --norsrc "$OUT_APP/$APP_NAME" "$PKG_ROOT/$APP_NAME"
/usr/bin/codesign --verify --deep --strict "$PKG_ROOT/$APP_NAME"

cat > "$PKG_SCRIPTS/postinstall" <<'POST'
#!/bin/bash
APP_DEST="/Applications/Oficina de Investigacion.app"
if [ -d "$APP_DEST" ]; then
  /usr/bin/xattr -dr com.apple.quarantine "$APP_DEST" 2>/dev/null || true
  /bin/chmod -R a+rX "$APP_DEST" 2>/dev/null || true
fi
exit 0
POST
chmod +x "$PKG_SCRIPTS/postinstall"

cat > "$PKG_RES/welcome.html" <<'HTML'
<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><style>
body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #1d1d1f; line-height: 1.5; padding: 8px 4px; }
h1 { font-size: 20px; color: #16213A; margin-bottom: 8px; }
ul { padding-left: 20px; }
li { margin-bottom: 6px; }
.tag { color: #C4560A; font-weight: 600; }
</style></head>
<body>
<h1>Oficina Oftalmológica de Investigación v2.0</h1>
<p>Este asistente instalará <b>Oficina de Investigación.app</b> en tu carpeta <b>Aplicaciones</b> con motor autónomo incluido (no requiere instalar Node.js ni dependencias externas).</p>
<ul>
  <li><span class="tag">Cuenta de Google + Gemini IA:</span> Solicita conexión segura al iniciar y guarda tus credenciales cifradas en el Llavero de macOS.</li>
  <li><span class="tag">Archivos adjuntos en el chat:</span> Sube PDFs, imágenes clínicas OCT, Word, Excel, CSV y bibliografía arrastrando o con ⌘O / ⌘V.</li>
  <li><span class="tag">Comunicación por voz:</span> Dictado clínico por micrófono y respuestas habladas con voces neurales diferenciadas para los 8 especialistas.</li>
</ul>
</body></html>
HTML

cat > "$PKG_RES/conclusion.html" <<'HTML'
<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><style>
body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #1d1d1f; line-height: 1.5; padding: 8px 4px; }
h1 { font-size: 20px; color: #1d7a3a; margin-bottom: 8px; }
code { background: #f1f5f9; padding: 2px 6px; border-radius: 5px; }
</style></head>
<body>
<h1>✓ Instalación completada</h1>
<p><b>Oficina de Investigación</b> ya está disponible en tu carpeta <code>/Applications</code> y en Launchpad.</p>
<p>Al abrirla por primera vez, conecta tu cuenta de Google para activar los modelos Gemini, el análisis multimodal de archivos adjuntos y la conversación por voz con tu equipo de investigación.</p>
</body></html>
HTML

COMP_PKG="$WORK/component.pkg"
/usr/bin/pkgbuild \
  --root "$WORK/pkg_root" \
  --scripts "$PKG_SCRIPTS" \
  --identifier "$BUNDLE_ID" \
  --version "$VERSION" \
  --install-location "/" \
  "$COMP_PKG" >/dev/null

DIST_XML="$WORK/distribution.xml"
cat > "$DIST_XML" <<XML
<?xml version="1.0" encoding="utf-8"?>
<installer-gui-script minSpecVersion="2">
    <title>Oficina Oftalmológica de Investigación</title>
    <welcome file="welcome.html" mime-type="text/html"/>
    <conclusion file="conclusion.html" mime-type="text/html"/>
    <options customize="never" require-scripts="false" hostArchitectures="${ARCH}"/>
    <domains enable_anywhere="false" enable_currentUserHome="false" enable_localSystem="true"/>
    <choices-outline>
        <line choice="default">
            <line choice="${BUNDLE_ID}"/>
        </line>
    </choices-outline>
    <choice id="default"/>
    <choice id="${BUNDLE_ID}" visible="false">
        <pkg-ref id="${BUNDLE_ID}"/>
    </choice>
    <pkg-ref id="${BUNDLE_ID}" version="${VERSION}" onConclusion="none">component.pkg</pkg-ref>
</installer-gui-script>
XML

rm -f "$OUT_INST/$PKG_NAME"
/usr/bin/productbuild \
  --distribution "$DIST_XML" \
  --resources "$PKG_RES" \
  --package-path "$WORK" \
  "$OUT_INST/$PKG_NAME" >/dev/null

(cd "$OUT_INST" && /usr/bin/shasum -a 256 "$DMG_NAME" "$PKG_NAME" > SHA256SUMS.txt)

echo ""
echo "=================================================================="
echo " EMPAQUETADO MACOS COMPLETADO CON ÉXITO"
echo "=================================================================="
echo "  App Nativa:       $OUT_APP/$APP_NAME"
echo "  Instalador DMG:   $OUT_INST/$DMG_NAME"
echo "  Instalador PKG:   $OUT_INST/$PKG_NAME"
echo "  Checksums SHA256: $OUT_INST/SHA256SUMS.txt"
du -sh "$OUT_APP/$APP_NAME" "$OUT_INST/$DMG_NAME" "$OUT_INST/$PKG_NAME"
