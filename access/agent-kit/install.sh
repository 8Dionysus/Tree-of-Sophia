#!/usr/bin/env bash
# Give every local agent of this machine the ToS kit (TOS-D-0094):
#   - the MCP server `tos` for Claude Code (user scope) and Codex;
#   - the playbooks as skills: ~/.claude/skills/tos-* and ~/.codex/skills/tos-* (links into this checkout, so a
#     `git pull` updates them; a new playbook folder is linked by the next run).
#
#   access/agent-kit/install.sh            install or refresh
#   access/agent-kit/install.sh --remove   take it away (nothing else is touched)
#   access/agent-kit/install.sh --check    open the running stand headless and list what an agent gets
set -euo pipefail
kit="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
server="$kit/server.mjs"
mode="${1:-install}"

say() { printf 'набор агента ToS: %s\n' "$*"; }

if [[ "$mode" == "--check" ]]; then exec node "$server" --check "${2:-antiquity}"; fi

skills_dirs=("$HOME/.claude/skills")
[[ -d "$HOME/.codex" ]] && skills_dirs+=("$HOME/.codex/skills")

if [[ "$mode" == "--remove" ]]; then
  command -v claude >/dev/null && claude mcp remove --scope user tos >/dev/null 2>&1 && say "Claude Code: сервер tos убран" || true
  command -v codex >/dev/null && codex mcp remove tos >/dev/null 2>&1 && say "Codex: сервер tos убран" || true
  for dir in "${skills_dirs[@]}"; do
    for link in "$dir"/tos-*; do [[ -L "$link" ]] && rm "$link" && say "убран навык $link"; done
  done
  exit 0
fi

command -v node >/dev/null || { say "нужен Node 20+"; exit 1; }

if command -v claude >/dev/null; then
  claude mcp remove --scope user tos >/dev/null 2>&1 || true
  claude mcp add --scope user tos -- node "$server" >/dev/null && say "Claude Code: сервер tos (для всех папок)"
else say "Claude Code не найден — пропускаю"; fi

if command -v codex >/dev/null; then
  codex mcp remove tos >/dev/null 2>&1 || true
  codex mcp add tos -- node "$server" >/dev/null && say "Codex: сервер tos"
else say "Codex не найден — пропускаю"; fi

for dir in "${skills_dirs[@]}"; do
  mkdir -p "$dir"
  for playbook in "$kit"/playbooks/*/; do
    name="$(basename "$playbook")"
    target="$dir/$name"
    if [[ -e "$target" && ! -L "$target" ]]; then say "$target уже есть и это не ссылка — не трогаю"; continue; fi
    ln -sfn "${playbook%/}" "$target"
  done
  say "навыки: $(ls -d "$dir"/tos-* 2>/dev/null | xargs -n1 basename | tr '\n' ' ')→ $dir"
done
say "готово. В агенте: «открой Античность и запиши демо» — или /mcp, чтобы увидеть инструменты tos."
