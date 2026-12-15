#!/bin/bash
# ==============================================================================
# Instalador Universal para macOS (Apple Silicon M1-M5 + Intel x86_64)
# Oficina Oftalmológica de Investigación — Dr. Jesús Salvatierra
# No requiere tener Node.js ni Xcode instalados previamente y evita bloqueos
# de cuarentena de Gatekeeper al ensamblar la app directamente en esta Mac.
# ==============================================================================
set -euo pipefail

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
SUPPORT_DIR="$HOME/Library/Application Support/OficinaInvestigacion"
RUNTIME_DIR="$SUPPORT_DIR/runtime"
APP_CODE_DIR="$SUPPORT_DIR/app"
DATA_DIR="$SUPPORT_DIR/data"
LOGS_DIR="$SUPPORT_DIR/logs"

echo ""
echo "=================================================================="
echo "  INSTALADOR — OFICINA OFTALMOLÓGICA DE INVESTIGACIÓN (macOS)"
echo "=================================================================="
echo ""

# 1. Limpiar atributos de cuarentena del paquete descargado
/usr/bin/xattr -cr "$SRC_DIR" 2>/dev/null || true

# 2. Detectar arquitectura exacta de esta Mac (arm64 o x86_64)
ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  NODE_PLAT="darwin-arm64"
  echo "1/4 Arquitectura detectada: Apple Silicon (arm64)"
elif [ "$ARCH" = "x86_64" ]; then
  NODE_PLAT="darwin-x64"
  echo "1/4 Arquitectura detectada: Intel Mac (x86_64)"
else
  echo "Arquitectura no compatible: $ARCH"
  exit 1
fi

mkdir -p "$RUNTIME_DIR" "$APP_CODE_DIR" "$DATA_DIR" "$LOGS_DIR"

# 3. Preparar motor Node.js autónomo compatible con esta Mac
NODE_VERSION="v22.14.0"
BUNDLED_NODE="$RUNTIME_DIR/bin/node"

if [ -x "$BUNDLED_NODE" ] && "$BUNDLED_NODE" -v >/dev/null 2>&1; then
  echo "2/4 Motor Node.js autónomo ya instalado ($("$BUNDLED_NODE" -v))."
else
  echo "2/4 Descargando motor oficial Node.js ($NODE_VERSION para $NODE_PLAT)..."
  TAR_URL="https://nodejs.org/dist/${NODE_VERSION}/node-${NODE_VERSION}-${NODE_PLAT}.tar.gz"
  TMP_TAR="$(mktemp /tmp/oficina_node.XXXXXX.tar.gz)"
  /usr/bin/curl -fL --progress-bar "$TAR_URL" -o "$TMP_TAR"
  rm -rf "$RUNTIME_DIR"/*
  /usr/bin/tar -xzf "$TMP_TAR" -C "$RUNTIME_DIR" --strip-components=1
  rm -f "$TMP_TAR"
  /usr/bin/xattr -cr "$RUNTIME_DIR" 2>/dev/null || true
  echo "   → Motor Node.js listo: $("$BUNDLED_NODE" -v)"
fi

# 4. Copiar archivos limpios de la Oficina
echo "3/4 Instalando archivos de la Oficina en tu cuenta..."
rm -rf "$APP_CODE_DIR"/*
cp "$SRC_DIR/server.js" "$APP_CODE_DIR/server.js"
cp "$SRC_DIR/package.json" "$APP_CODE_DIR/package.json"
[ -f "$SRC_DIR/README.md" ] && cp "$SRC_DIR/README.md" "$APP_CODE_DIR/README.md"
cp -R "$SRC_DIR/lib" "$APP_CODE_DIR/lib"
cp -R "$SRC_DIR/public" "$APP_CODE_DIR/public"

mkdir -p "$APP_CODE_DIR/data/runs"
if [ -d "$SRC_DIR/data/runs" ]; then
  cp -R "$SRC_DIR/data/runs/"* "$APP_CODE_DIR/data/runs/" 2>/dev/null || true
fi

# 5. Crear aplicación nativa en /Applications (o ~/Applications si no tiene permisos de escritura)
if [ -w "/Applications" ]; then
  DEST_APPS="/Applications"
else
  DEST_APPS="$HOME/Applications"
  mkdir -p "$DEST_APPS"
fi

APP_BUNDLE="$DEST_APPS/Oficina de Investigacion.app"
echo "4/4 Creando aplicación en: $APP_BUNDLE"
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE/Contents/MacOS"
mkdir -p "$APP_BUNDLE/Contents/Resources/es.lproj"
mkdir -p "$APP_BUNDLE/Contents/Resources/runtime"

cp "$SRC_DIR/macos/Info.plist" "$APP_BUNDLE/Contents/Info.plist"
[ -f "$SRC_DIR/macos/AppIcon.icns" ] && cp "$SRC_DIR/macos/AppIcon.icns" "$APP_BUNDLE/Contents/Resources/AppIcon.icns"
cat > "$APP_BUNDLE/Contents/Resources/es.lproj/InfoPlist.strings" <<'STR'
"CFBundleDisplayName" = "Oficina de Investigación";
"CFBundleName" = "Oficina de Investigación";
STR
printf "APPL????" > "$APP_BUNDLE/Contents/PkgInfo"

# Si esta Mac tiene Command Line Tools de Swift, compilamos la ventana WKWebView nativa;
# si no (Mac clínica estándar sin Xcode), creamos un lanzador nativo instantáneo en modo App.
COMPILED_NATIVE=0
if /usr/bin/xcode-select -p >/dev/null 2>&1 && [ -x /usr/bin/swiftc ]; then
  ln -sf "$BUNDLED_NODE" "$APP_BUNDLE/Contents/Resources/runtime/node"
  ln -sf "$APP_CODE_DIR" "$APP_BUNDLE/Contents/Resources/app"
  if /usr/bin/swiftc \
      -swift-version 5 \
      -O \
      -target "${ARCH}-apple-macos12.0" \
      -framework Cocoa \
      -framework WebKit \
      -framework AVFoundation \
      "$SRC_DIR/macos/OficinaApp.swift" \
      -o "$APP_BUNDLE/Contents/MacOS/OficinaInvestigacion" 2>/dev/null; then
    chmod +x "$APP_BUNDLE/Contents/MacOS/OficinaInvestigacion"
    COMPILED_NATIVE=1
    echo "   → Ventana nativa Cocoa + WebKit compilada para esta Mac ($ARCH)."
  fi
fi

if [ "$COMPILED_NATIVE" -eq 0 ]; then
  cat > "$APP_BUNDLE/Contents/MacOS/OficinaInvestigacion" <<'LAUNCHER'
#!/bin/bash
SUPPORT_DIR="$HOME/Library/Application Support/OficinaInvestigacion"
NODE_BIN="$SUPPORT_DIR/runtime/bin/node"
APP_DIR="$SUPPORT_DIR/app"
DATA_DIR="$SUPPORT_DIR/data"
LOG_FILE="$SUPPORT_DIR/logs/server.log"
PORT=4790
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

mkdir -p "$DATA_DIR" "$SUPPORT_DIR/logs"

# Si el servidor ya está activo en 4790, reutilizarlo directamente
if ! /usr/bin/curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  cd "$APP_DIR"
  PORT="$PORT" \
  OFICINA_DATA_DIR="$DATA_DIR" \
  OFICINA_DESKTOP_APP="1" \
  OFICINA_IGNORE_BUNDLED_ENV="1" \
  nohup "$NODE_BIN" "$APP_DIR/server.js" >>"$LOG_FILE" 2>&1 &
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    if /usr/bin/curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
      break
    fi
    sleep 0.25
  done
fi

URL="http://127.0.0.1:${PORT}/"
if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
  open -na "Google Chrome" --args --app="$URL"
else
  open "$URL"
fi
LAUNCHER
  chmod +x "$APP_BUNDLE/Contents/MacOS/OficinaInvestigacion"
  echo "   → Lanzador universal macOS configurado (sin requerir Xcode)."
fi

/usr/bin/xattr -cr "$APP_BUNDLE" 2>/dev/null || true

echo ""
echo "=================================================================="
echo "  ✓ INSTALACIÓN COMPLETADA CON ÉXITO"
echo "=================================================================="
echo "  Aplicación instalada en: $APP_BUNDLE"
echo "  Abriendo la Oficina Oftalmológica de Investigación..."
echo ""

open "$APP_BUNDLE"
