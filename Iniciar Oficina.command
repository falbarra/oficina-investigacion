#!/bin/zsh
# Doble clic para abrir la Oficina Oftalmológica de Investigación.
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ -z "$GEMINI_API_KEY" ] && [ -z "$GOOGLE_API_KEY" ] && [ -f "$HOME/.zshrc" ]; then
  source "$HOME/.zshrc" >/dev/null 2>&1 || true
fi
( sleep 2 && open "http://localhost:${PORT:-4790}" ) &
exec node server.js
