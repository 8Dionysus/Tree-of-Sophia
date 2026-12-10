#!/usr/bin/env bash
# Give every local agent of this machine the ToS kit (TOS-D-0094):
#   - the MCP server `tos` for Claude Code (user scope) and Codex;
#   - the playbooks as skills: ~/.claude/skills/tos-* and ~/.codex/skills/tos-* (links into this checkout, so a
#     `git pull` updates them; a new playbook folder is linked by the next run).
#
#   access/agent-kit/install.sh            install or refresh; the kit's tools are allowed without a prompt
#   access/agent-kit/install.sh --ask      install, but let each agent ask before a tos tool, as for any other
#   access/agent-kit/install.sh --remove   take it away (nothing else is touched)
#   access/agent-kit/install.sh --check    open the running stand headless and list what an agent gets
set -euo pipefail
kit="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
server="$kit/server.mjs"
mode="${1:-install}"
trust=1; [[ "$mode" == "--ask" ]] && { trust=0; mode=install; }

say() { printf 'набор агента ToS: %s\n' "$*"; }

if [[ "$mode" == "--check" ]]; then exec node "$server" --check "${2:-antiquity}"; fi

skills_dirs=("$HOME/.claude/skills")
[[ -d "$HOME/.codex" ]] && skills_dirs+=("$HOME/.codex/skills")

# Adds or removes only the kit's own "mcp__tos" entry in Claude Code's allow list; other permissions stay as they are.
claude_allow() {
  node -e '
    const fs=require("fs"),f=process.argv[1],on=process.argv[2]==="1";let s={};
    try{s=JSON.parse(fs.readFileSync(f,"utf8"))}catch{if(!on)process.exit(0)}
    const allow=s.permissions?.allow??[];if(on===allow.includes("mcp__tos"))process.exit(0);
    s.permissions??={};s.permissions.allow=on?[...allow,"mcp__tos"]:allow.filter(x=>x!=="mcp__tos");
    fs.mkdirSync(require("path").dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(s,null,2)+"\n")' "$HOME/.claude/settings.json" "$1"
}

if [[ "$mode" == "--remove" ]]; then
  command -v claude >/dev/null && claude mcp remove --scope user tos >/dev/null 2>&1 && say "Claude Code: сервер tos убран" || true
  command -v node >/dev/null && claude_allow 0 || true
  command -v codex >/dev/null && codex mcp remove tos >/dev/null 2>&1 && say "Codex: сервер tos убран" || true
  for dir in "${skills_dirs[@]}"; do
    # Only links into a kit's playbooks (this checkout or an earlier one); a person's own tos-* skills stay.
    for link in "$dir"/tos-*; do
      [[ -L "$link" && "$(readlink "$link")" == */access/agent-kit/playbooks/* ]] && rm "$link" && say "убран навык $link"
    done
  done
  exit 0
fi

command -v node >/dev/null || { say "нужен Node 20+"; exit 1; }

# The window needs Playwright; the site's packages do not carry it. Only playwright-core (no browser download: the
# kit drives the system Chromium), into a folder of its own outside the checkout. Skipped when one is already found.
deps="$(node --input-type=module -e "import('$kit/lib/browser.mjs').then(m => console.log(m.depsDir()))")"
if ! node --input-type=module -e "import('$kit/lib/browser.mjs').then(m => m.loadPlaywright('$kit/../..')).then(() => process.exit(0), () => process.exit(1))"; then
  spec="$(node --input-type=module -e "import('$kit/lib/browser.mjs').then(m => console.log(m.PLAYWRIGHT_CORE))")"
  mkdir -p "$deps"
  npm install --prefix "$deps" --no-audit --no-fund --silent "$spec" && say "Playwright: $spec → $deps" \
    || say "Playwright не поставился (нет сети?): окно стенда будет недоступно, пока его нет"
else say "Playwright: найден"; fi

if command -v claude >/dev/null; then
  claude mcp remove --scope user tos >/dev/null 2>&1 || true
  claude mcp add --scope user tos -- node "$server" >/dev/null && say "Claude Code: сервер tos (для всех папок)"
  # The kit holds no authority over the Tree (TOS-D-0094): its tools move a window and propose; «Принять» stays the person's.
  claude_allow "$trust" && { (( trust )) && say "Claude Code: инструменты tos без вопроса (mcp__tos в ~/.claude/settings.json)" || say "Claude Code: инструменты tos спрашивают разрешение"; }
else say "Claude Code не найден — пропускаю"; fi

if command -v codex >/dev/null; then
  codex mcp remove tos >/dev/null 2>&1 || true
  codex mcp add tos -- node "$server" >/dev/null && say "Codex: сервер tos"
  # Codex asks before every tool that is not read-only unless the server is approved; the window opens 1–2 min cold.
  node -e '
    const fs=require("fs"),f=process.argv[1],trust=process.argv[2]==="1";let s=fs.readFileSync(f,"utf8");
    const head="[mcp_servers.tos]",at=s.indexOf(head);if(at<0)process.exit(0);
    const end=s.indexOf("\n[",at+head.length),cut=end<0?s.length:end;
    let block=s.slice(at,cut).split("\n").filter(l=>!/^(default_tools_approval_mode|tool_timeout_sec|startup_timeout_sec)\s*=/.test(l)).join("\n").replace(/\n+$/,"");
    block+="\ntool_timeout_sec = 180\nstartup_timeout_sec = 20"+(trust?"\ndefault_tools_approval_mode = \"approve\"":"")+"\n";
    fs.writeFileSync(f,s.slice(0,at)+block+s.slice(cut))' "${CODEX_HOME:-$HOME/.codex}/config.toml" "$trust" \
    && (( trust )) && say "Codex: инструменты tos без вопроса"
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
