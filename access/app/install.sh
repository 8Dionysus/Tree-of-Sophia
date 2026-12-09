#!/usr/bin/env bash
# Put the Tree of Sophia into the applications menu of this machine: one icon, one full-screen window, no terminal.
#
#   access/app/install.sh            install (or update) the launcher for this checkout
#   access/app/install.sh --remove   take it away again (the journal, the practice ground and learn.json stay)
#
# Writes only into the person's own home: ~/.local/bin/tos-app, ~/.local/share/applications/tos-app.desktop and
# ~/.local/share/icons/hicolor/*/apps/tos-sophia.{svg,png} (the Tree's mark), and a place in the GNOME dock.
set -euo pipefail
app="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bin="$HOME/.local/bin/tos-app"
desktop="${XDG_DATA_HOME:-$HOME/.local/share}/applications/tos-app.desktop"
icon="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/scalable/apps/tos-sophia.svg"
if [[ "${1:-}" == "--remove" ]]; then
  rm -f "$bin" "$desktop" "$icon" "${XDG_DATA_HOME:-$HOME/.local/share}"/icons/hicolor/*/apps/tos-sophia.png
  if command -v gsettings >/dev/null && favourites="$(gsettings get org.gnome.shell favorite-apps 2>/dev/null)"; then
    gsettings set org.gnome.shell favorite-apps "$(sed "s/'tos-app.desktop', \{0,1\}//; s/, \]/]/" <<<"$favourites")" 2>/dev/null || true
  fi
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
# An earlier install drew an icon of its own; the Tree's mark replaces it.
rm -f "${XDG_DATA_HOME:-$HOME/.local/share}"/icons/hicolor/*/apps/tos-app.{png,svg}
# The Tree's own mark, the same as the site's and the Android app's icon.
cp "$app/../web/public/favicon.svg" "$icon"
# Raster sizes too: a dock or menu that does not read SVG still shows the tree.
icons="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor"
raster=""
for size in 16 32 48 64 128 256 512; do
  mkdir -p "$icons/${size}x${size}/apps"
  if command -v magick >/dev/null; then magick -background none -density 384 "$icon" -resize "${size}x${size}" "$icons/${size}x${size}/apps/tos-sophia.png" && raster="$icons/256x256/apps/tos-sophia.png"
  elif command -v rsvg-convert >/dev/null; then rsvg-convert -w "$size" -h "$size" "$icon" -o "$icons/${size}x${size}/apps/tos-sophia.png" && raster="$icons/256x256/apps/tos-sophia.png"; fi
done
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
Icon=${raster:-tos-sophia}
Terminal=false
StartupNotify=true
StartupWMClass=tos-app
Categories=Education;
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
gtk-update-icon-cache -q -f -t "$icons" 2>/dev/null || true
# In the dock as well, first among the favourites (GNOME); --remove takes it out again.
if command -v gsettings >/dev/null && favourites="$(gsettings get org.gnome.shell favorite-apps 2>/dev/null)" && [[ "$favourites" != *tos-app.desktop* ]]; then
  gsettings set org.gnome.shell favorite-apps "$(sed "s/^\[/['tos-app.desktop', /; s/, \]/]/" <<<"$favourites")" 2>/dev/null || true
fi
echo "tos-app: «Древо Софии» is in the applications menu ($desktop)"
