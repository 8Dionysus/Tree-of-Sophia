#!/usr/bin/env bash
# Put the Tree of Sophia into the applications menu of this machine: one icon, one full-screen window, no terminal.
#
#   access/app/install.sh            install (or update) the launcher for this checkout
#   access/app/install.sh --remove   take it away again (the journal, the practice ground and learn.json stay)
#
# Writes only into the person's own home: ~/.local/bin/tos-app, ~/.local/share/applications/tos-app.desktop and
# ~/.local/share/icons/hicolor/scalable/apps/tos-app.svg.
set -euo pipefail
app="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bin="$HOME/.local/bin/tos-app"
desktop="${XDG_DATA_HOME:-$HOME/.local/share}/applications/tos-app.desktop"
icon="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/scalable/apps/tos-app.svg"
if [[ "${1:-}" == "--remove" ]]; then
  rm -f "$bin" "$desktop" "$icon"
  update-desktop-database "$(dirname "$desktop")" 2>/dev/null || true
  echo "tos-app: removed"; exit 0
fi
node="$(command -v node)" || { echo "tos-app: node is not installed" >&2; exit 1; }
mkdir -p "$(dirname "$bin")" "$(dirname "$desktop")" "$(dirname "$icon")"
cat > "$bin" <<SH
#!/usr/bin/env bash
# The Tree of Sophia application (access/app/tos-app.mjs in $app/../..).
export PATH="\$HOME/.cargo/bin:\$HOME/.local/bin:/usr/local/bin:/usr/bin:\$PATH"
exec "$node" "$app/tos-app.mjs" "\$@"
SH
chmod +x "$bin"
cp "$app/tos-app.svg" "$icon"
cat > "$desktop" <<INI
[Desktop Entry]
Type=Application
Name=Древо Софии
Name[en]=Tree of Sophia
GenericName=Агент и человек над Древом
Comment=Полигон с путём посвящения и ваше рабочее Древо: агент предлагает, вы решаете
Comment[en]=The practice ground with its guided path and your own Tree: the agent proposes, you decide
Exec=$bin
TryExec=$bin
Icon=tos-app
Terminal=false
StartupNotify=true
StartupWMClass=tos-app
Categories=Education;Science;
Keywords=Древо;София;философия;агент;Tree;Sophia;philosophy;agent;
Actions=practice;work;

[Desktop Action practice]
Name=Полигон и путь посвящения
Exec=$bin --door practice

[Desktop Action work]
Name=Ваше Древо
Exec=$bin --door work
INI
update-desktop-database "$(dirname "$desktop")" 2>/dev/null || true
gtk-update-icon-cache -q "${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor" 2>/dev/null || true
echo "tos-app: «Древо Софии» is in the applications menu ($desktop)"
