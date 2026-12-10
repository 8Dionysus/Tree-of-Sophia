#!/usr/bin/env bash
# Put the Tree of Sophia into the applications menu of this machine: one icon, one full-screen window, no terminal.
#
#   access/app/install.sh                    install (or update) the launcher for this checkout; it follows main by itself
#   access/app/install.sh --no-auto-update   the launcher stays on this checkout as it is
#   access/app/install.sh --remove           take it away again (the journal, the practice ground, learn.json and the
#                                            releases stay)
#
# Writes only into the person's own home: ~/.local/bin/tos-app, ~/.local/share/applications/tos-app.desktop,
# ~/.local/share/icons/hicolor/*/apps/tos-sophia.{svg,png} (the Tree's mark), a place in the GNOME dock and, for the
# updates (TOS-D-0103), ~/.local/share/tos/app/ and the user timer tos-app-update.timer. New releases are built beside
# this checkout, in ../tos-app-releases.
set -euo pipefail
app="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bin="$HOME/.local/bin/tos-app"
desktop="${XDG_DATA_HOME:-$HOME/.local/share}/applications/tos-app.desktop"
icon="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/scalable/apps/tos-sophia.svg"
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
if [[ "${1:-}" == "--remove" ]]; then
  if command -v systemctl >/dev/null; then systemctl --user disable --now tos-app-update.timer 2>/dev/null || true; fi
  rm -f "$units/tos-app-update.service" "$units/tos-app-update.timer"
  rm -f "$bin" "$desktop" "$icon" "${XDG_DATA_HOME:-$HOME/.local/share}"/icons/hicolor/*/apps/tos-sophia.png
  if command -v gsettings >/dev/null && favourites="$(gsettings get org.gnome.shell favorite-apps 2>/dev/null)"; then
    gsettings set org.gnome.shell favorite-apps "$(sed "s/'tos-app.desktop', \{0,1\}//; s/, \]/]/" <<<"$favourites")" 2>/dev/null || true
  fi
  update-desktop-database "$(dirname "$desktop")" 2>/dev/null || true
  echo "tos-app: removed"; exit 0
fi
node="$(command -v node)" || { echo "tos-app: node is not installed" >&2; exit 1; }
mkdir -p "$(dirname "$bin")" "$(dirname "$desktop")" "$(dirname "$icon")"
apphome="${TOS_APP_HOME:-${XDG_DATA_HOME:-$HOME/.local/share}/tos}/app"
auto=1; [[ "${1:-}" == "--no-auto-update" ]] && auto=0
# Where this install keeps its state, if not the default: the launcher and the timer read the same place later.
keep_env=""; unit_env=""
for name in TOS_APP_HOME XDG_DATA_HOME XDG_STATE_HOME; do
  if [[ -n "${!name:-}" ]]; then keep_env+="export $name=$(printf %q "${!name}")"$'\n'; unit_env+="Environment=$name=${!name}"$'\n'; fi
done
if (( auto )); then
  # The checkout becomes the first release; the updater builds each new commit of main beside it (TOS-D-0103).
  "$node" "$app/update.mjs" init "$app/../.." --quiet >/dev/null
  cargo_target="$("$node" -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).cargo_target)' "$apphome/config.json")"
  # One cargo target for every release, begun from this checkout's own (hard links: no copy of gigabytes).
  if [[ ! -d "$cargo_target" && -d "$app/../../target" ]]; then cp -al "$app/../../target" "$cargo_target" 2>/dev/null || true; fi
  cat > "$bin" <<SH
#!/usr/bin/env bash
# The Tree of Sophia application: the release in use is $apphome/current; it follows main by itself (TOS-D-0103).
export PATH="\$HOME/.cargo/bin:\$HOME/.local/bin:/usr/local/bin:/usr/bin:\$PATH"
export CARGO_TARGET_DIR="$cargo_target"
${keep_env}# A release built and checked while the application was closed is taken now, before the window opens.
# The mark running/<pid> keeps the timer from moving the release under the open application, whatever its hub port.
"$node" "$apphome/current/access/app/update.mjs" switch --hold \$\$ --quiet || true
trap 'rm -f "$apphome/running/\$\$"' EXIT
release="\$(readlink -f "$apphome/current")"
started=\$SECONDS
"$node" "\$release/access/app/tos-app.mjs" "\$@"; code=\$?
# A release that does not even start, just after a move, gives way to the one before.
if (( code != 0 && SECONDS - started < 30 )) && "$node" "\$release/access/app/update.mjs" rollback --if-fresh --hold \$\$ --quiet; then
  exec "$node" "\$(readlink -f "$apphome/current")/access/app/tos-app.mjs" "\$@"
fi
exit \$code
SH
  if command -v systemctl >/dev/null && systemctl --user show-environment >/dev/null 2>&1; then
    mkdir -p "$units"
    cat > "$units/tos-app-update.service.tmp" <<INI
[Unit]
Description=Древо Софии: собрать и проверить новую версию из main
After=network-online.target

[Service]
Type=oneshot
Environment=PATH=$HOME/.cargo/bin:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin
Environment=CARGO_TARGET_DIR=$cargo_target
${unit_env}ExecStart=$node $apphome/current/access/app/update.mjs run --quiet
Nice=19
IOSchedulingClass=idle
CPUSchedulingPolicy=idle
TimeoutStartSec=3h
INI
    cat > "$units/tos-app-update.timer.tmp" <<INI
[Unit]
Description=Древо Софии: следить за main

[Timer]
OnBootSec=10min
OnUnitActiveSec=15min
RandomizedDelaySec=2min
Persistent=true

[Install]
WantedBy=timers.target
INI
    # Written whole or not at all: an empty unit file is a mask to systemd.
    mv "$units/tos-app-update.service.tmp" "$units/tos-app-update.service"
    mv "$units/tos-app-update.timer.tmp" "$units/tos-app-update.timer"
    systemctl --user daemon-reload
    systemctl --user enable --now tos-app-update.timer >/dev/null 2>&1 || true
  fi
else
  # Without updates nothing may move the release under this launcher: an updater installed before is taken away.
  if command -v systemctl >/dev/null; then systemctl --user disable --now tos-app-update.timer 2>/dev/null || true; fi
  rm -f "$units/tos-app-update.service" "$units/tos-app-update.timer"
  if command -v systemctl >/dev/null; then systemctl --user daemon-reload 2>/dev/null || true; fi
  cat > "$bin" <<SH
#!/usr/bin/env bash
# The Tree of Sophia application (access/app/tos-app.mjs in $app/../..).
export PATH="\$HOME/.cargo/bin:\$HOME/.local/bin:/usr/local/bin:/usr/bin:\$PATH"
${keep_env}
exec "$node" "$app/tos-app.mjs" "\$@"
SH
fi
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
