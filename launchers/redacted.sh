#!/bin/bash
# redacted suite launcher (same file in openmosh, redactedclip, redactedmotion and redactedglyph).
#   redacted.sh start mosh|clip|motion|glyph|suite [--pull]
#   redacted.sh stop  mosh|clip|motion|glyph|suite
#   redacted.sh status
# Finds each app's folder, frees its port, builds what changed, starts it in the
# background with a log in ~/Moshes/logs/<app>.log, waits for the port, opens the browser.

# Desktop launchers start with a bare PATH (no ~/.bun/bin, no nvm, no Homebrew).
export PATH="$HOME/.bun/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
for d in "$HOME"/.nvm/versions/node/*/bin "$HOME"/.volta/bin "$HOME"/.local/share/fnm/aliases/default/bin; do
	[[ -d "$d" ]] && PATH="$d:$PATH"
done
export PATH

LOGS="$HOME/Moshes/logs"
mkdir -p "$LOGS"
OS="$(uname -s)"

app_label() { case "$1" in mosh) echo redactedMosh ;; clip) echo redactedClip ;; motion) echo redactedMotion ;; glyph) echo redactedGlyph ;; esac; }
# Default ports. Glyph uses an uncommon one (8797): 8790 clashed with other local projects.
app_default_port() { case "$1" in mosh) echo "${REDACTED_MOSH_PORT:-5173}" ;; clip) echo "${REDACTED_CLIP_PORT:-8765}" ;; motion) echo "${MOTION_API_PORT:-8741}" ;; glyph) echo "${REDACTED_GLYPH_PORT:-8797}" ;; esac; }
# The port the app is actually on: the default, unless the last start had to move it
# because something else (not ours) was holding the default.
app_port() {
	local f="$HOME/.config/redacted/$1.port" p
	p="$(cat "$f" 2>/dev/null)"
	# A saved port is only a hint: trust it only while that port really answers as this app.
	# (An old launcher saved Glyph as 8790, where another local project now lives.)
	if [[ "$p" =~ ^[0-9]+$ ]] && is_ours "$1" "$p"; then echo "$p"; return; fi
	app_default_port "$1"
}
app_repo() { case "$1" in mosh) echo openmosh ;; clip) echo redactedclip ;; motion) echo redactedmotion ;; glyph) echo redactedglyph ;; esac; }

# Folder names Kevin has used: ~/OpenMosh on the Mac, ~/openmosh on the PC, etc.
find_dir() {
	local app="$1" repo name cand
	repo="$(app_repo "$app")"
	local saved="$HOME/.config/redacted/$app.path"
	if [[ -f "$saved" ]]; then
		cand="$(cat "$saved")"
		[[ -d "$cand/.git" ]] && { echo "$cand"; return 0; }
	fi
	case "$app" in
		mosh) names="OpenMosh openmosh openMosh Openmosh redactedMosh redactedmosh" ;;
		clip) names="redactedClip redactedclip RedactedClip" ;;
		motion) names="redactedMotion redactedmotion RedactedMotion" ;;
		glyph) names="redactedGlyph redactedglyph RedactedGlyph" ;;
	esac
	for base in "$HOME" "$HOME/Projects" "$HOME/projects" "$HOME/code" "$HOME/Code" "$HOME/dev" "$HOME/Developer" "$HOME/src" "$HOME/Documents" "$HOME/Desktop" "$HOME/Documents/GitHub" "$HOME/Desktop/Claude Projects" "$HOME/Documents/Claude Projects" "$HOME/Claude Projects"; do
		for name in $names; do
			cand="$base/$name"
			[[ -d "$cand/.git" ]] && { echo "$cand"; return 0; }
		done
	done
	# Last try: any clone of the repo two levels down.
	while IFS= read -r cfg; do
		if grep -qi "$repo" "$cfg" 2>/dev/null; then
			dirname "$(dirname "$cfg")"
			return 0
		fi
	done < <(find "$HOME" -maxdepth 6 -path '*/.git/config' -not -path '*/node_modules/*' -not -path '*/Library/*' -not -path '*/.Trash/*' 2>/dev/null)
	return 1
}

say_error() {
	local title="$1" body="$2"
	echo "ERROR: $title" >&2
	echo "$body" >&2
	if [[ "$OS" == Darwin ]]; then
		local esc=${body//\\/\\\\}
		esc=${esc//\"/\\\"}
		osascript -e "display dialog \"$esc\" with title \"$title\" buttons {\"OK\"} default button 1 with icon stop" >/dev/null 2>&1
	elif command -v zenity >/dev/null 2>&1; then
		zenity --error --title="$title" --no-markup --width=640 --text="$body" >/dev/null 2>&1
	elif command -v notify-send >/dev/null 2>&1; then
		notify-send -u critical "$title" "$body"
	elif command -v xmessage >/dev/null 2>&1; then
		xmessage -center "$title"$'\n\n'"$body"
	fi
}

say_info() {
	echo "$2"
	if [[ "$OS" != Darwin ]] && command -v notify-send >/dev/null 2>&1; then
		notify-send -i "$HOME/.local/share/redacted/icon.png" "$1" "$2" 2>/dev/null
	fi
}

port_pids() {
	local port="$1"
	if command -v lsof >/dev/null 2>&1; then
		lsof -nP -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null
	elif command -v ss >/dev/null 2>&1; then
		ss -ltnpH "sport = :$port" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2
	elif command -v fuser >/dev/null 2>&1; then
		fuser "$port/tcp" 2>/dev/null
	fi | sort -u
}

port_up() { curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$1/"; }

# is_ours <app> <port>: true only when the thing answering on <port> is that redacted app.
# Mosh and Glyph answer /__redacted/id with {"app":"redactedmosh"} etc.; Clip and Motion
# are recognised by /api/health plus their page title. Anything else is a stranger.
is_ours() {
	local app="$1" port="$2" label id body
	label="$(app_label "$app")"
	id="$(curl -s --max-time 2 "http://127.0.0.1:$port/__redacted/id" 2>/dev/null)"
	# Only a JSON reply counts: Vite apps answer unknown paths with index.html, which can
	# contain id="app" and used to be mistaken for an identity reply.
	if [[ "$id" =~ ^[[:space:]]*\{ && "$id" == *'"app"'* ]]; then
		[[ "$id" =~ \"app\"[[:space:]]*:[[:space:]]*\"$(echo "$label" | tr '[:upper:]' '[:lower:]')\" ]]
		return
	fi
	case "$app" in
		clip | motion)
			curl -s -o /dev/null -f --max-time 2 "http://127.0.0.1:$port/api/health" || return 1 ;;
	esac
	body="$(curl -s --max-time 2 "http://127.0.0.1:$port/" 2>/dev/null)"
	[[ "$body" == *"<title>$label</title>"* ]]
}

port_busy() { [[ -n "$(port_pids "$1")" ]] || port_up "$1"; }

# pick_port <app>: frees the port if our own old copy holds it; if a different program
# holds it, leaves that program alone and returns the next free port instead.
pick_port() {
	local app="$1" base p
	base="$(app_default_port "$app")"
	for p in $(seq "$base" $((base + 20))); do
		case "$p" in 5173 | 8765 | 8741 | 8742 | 8797) [[ "$p" != "$base" ]] && continue ;; esac
		if ! port_busy "$p"; then echo "$p"; return 0; fi
		if is_ours "$app" "$p"; then free_port "$p" && { echo "$p"; return 0; }; fi
		echo "== port $p is used by another program ($(for q in $(port_pids "$p"); do ps -o command= -p "$q" 2>/dev/null; done | head -1)); trying the next one" >&2
	done
	return 1
}

free_port() {
	local port="$1" pids pid
	pids="$(port_pids "$port")"
	[[ -z "$pids" ]] && return 0
	for pid in $pids; do
		kill "$pid" 2>/dev/null
		pkill -P "$pid" 2>/dev/null
	done
	for _ in $(seq 1 20); do
		[[ -z "$(port_pids "$port")" ]] && return 0
		sleep 0.25
	done
	for pid in $(port_pids "$port"); do kill -9 "$pid" 2>/dev/null; done
	sleep 0.5
	[[ -z "$(port_pids "$port")" ]]
}

stale() { # stale <stamp-file> <path>... : true if any path is newer than the stamp
	local stamp="$1"; shift
	[[ -e "$stamp" ]] || return 0
	[[ -n "$(find "$@" -newer "$stamp" -type f -not -path '*/node_modules/*' -print -quit 2>/dev/null)" ]]
}

# Chrome first on a Mac: Safari can drop the on-screen overlays. Falls back to the default browser.
mac_chrome() {
	local app
	for app in "/Applications/Google Chrome.app" "$HOME/Applications/Google Chrome.app"; do
		[[ -d "$app" ]] && { echo "$app"; return 0; }
	done
	return 1
}

open_url() {
	if [[ "$OS" == Darwin ]]; then
		local chrome
		if [[ "${REDACTED_BROWSER:-}" != default ]] && chrome="$(mac_chrome)"; then
			open -a "$chrome" "$1" || open "$1"
		else
			open "$1"
		fi
	else (xdg-open "$1" >/dev/null 2>&1 || sensible-browser "$1" >/dev/null 2>&1) & fi
}

hash_files() { # hash_files <file>... : one checksum over whichever files exist
	local f
	for f in "$@"; do [[ -f "$f" ]] && { printf '%s\n' "$f"; cat "$f"; }; done |
		{ if command -v shasum >/dev/null 2>&1; then shasum -a 256; elif command -v sha256sum >/dev/null 2>&1; then sha256sum; else cksum; fi; } | cut -d' ' -f1
}

missing_deps() { # missing_deps <dir> : prints package.json dependencies absent from node_modules
	local dir="$1" js
	js='const fs=require("fs"),path=require("path");const d=process.argv[process.argv.length-1];
const p=JSON.parse(fs.readFileSync(path.join(d,"package.json"),"utf8"));
for(const n of Object.keys({...(p.dependencies||{}),...(p.devDependencies||{})}))
 if(!fs.existsSync(path.join(d,"node_modules",n,"package.json")))console.log(n);'
	if command -v node >/dev/null 2>&1; then node -e "$js" -- "$dir"
	elif command -v bun >/dev/null 2>&1; then bun -e "$js" -- "$dir"
	else echo "(no node or bun to check)"; fi
}

ensure_js_deps() { # ensure_js_deps <dir> <bun|npm> : install when manifests changed or a dependency is missing
	local dir="$1" tool="$2" stamp="$1/node_modules/.redacted-deps" want have miss reason=""
	[[ -f "$dir/package.json" ]] || return 0
	command -v "$tool" >/dev/null 2>&1 || {
		echo "ERROR: $tool isn't installed or isn't on PATH, so the packages in $dir can't be installed."
		[[ "$tool" == bun ]] && echo "Install it with: curl -fsSL https://bun.sh/install | bash" || echo "Install Node.js from https://nodejs.org"
		return 1
	}
	want="$(hash_files "$dir/package.json" "$dir/bun.lock" "$dir/bun.lockb" "$dir/package-lock.json")"
	have="$(cat "$stamp" 2>/dev/null)"
	if [[ ! -d "$dir/node_modules" ]]; then reason="node_modules is missing"
	elif [[ "$want" != "$have" ]]; then reason="package.json or the lockfile changed since the last install"
	else
		miss="$(missing_deps "$dir")"
		[[ -n "$miss" ]] && reason="missing packages: $(echo $miss)"
	fi
	if [[ -z "$reason" ]]; then echo "== packages up to date ($dir)"; return 0; fi
	echo "== $tool install in $dir ($reason)"
	if ! (cd "$dir" && "$tool" install); then
		echo "ERROR: '$tool install' failed in $dir. See the lines above. To retry by hand, run:"
		echo "cd \"$dir\" && $tool install"
		return 1
	fi
	miss="$(missing_deps "$dir")"
	if [[ -n "$miss" ]]; then
		echo "ERROR: after '$tool install' these packages are still missing in $dir: $(echo $miss)"
		echo "Try: cd \"$dir\" && rm -rf node_modules && $tool install"
		return 1
	fi
	printf '%s\n' "$want" >"$stamp"
	echo "== $tool install finished"
}

prepare() { # install / build steps after a pull
	local app="$1" dir="$2"
	case "$app" in
		mosh | glyph)
			ensure_js_deps "$dir" bun || return 1
			;;
		clip)
			command -v uv >/dev/null 2>&1 || { echo "uv isn't installed. Run bash install.sh in $dir."; return 1; }
			if [[ -f "$dir/web/package.json" ]] && command -v npm >/dev/null 2>&1; then ensure_js_deps "$dir/web" npm || return 1; fi
			if stale "$dir/web/dist/index.html" "$dir/web/src" "$dir/web/package.json" "$dir/web/index.html"; then
				command -v npm >/dev/null 2>&1 || { echo "npm (Node.js) isn't on PATH, so the UI can't be rebuilt."; return 1; }
				echo "== building the UI"
				(cd "$dir/web" && npm run build) || return 1
			fi
			;;
		motion)
			[[ -x "$dir/.venv/bin/python" ]] || { echo "Run ./install.sh in $dir first."; return 1; }
			if [[ -f "$dir/frontend/package.json" ]] && command -v npm >/dev/null 2>&1; then ensure_js_deps "$dir/frontend" npm || return 1; fi
			if stale "$dir/frontend/dist/index.html" "$dir/frontend/src" "$dir/frontend/package.json" "$dir/frontend/index.html"; then
				command -v npm >/dev/null 2>&1 || { echo "npm (Node.js) isn't on PATH, so the UI can't be rebuilt."; return 1; }
				echo "== building the UI"
				(cd "$dir/frontend" && npm run build) || return 1
			fi
			if stale "$dir/.venv/.redacted-stamp" "$dir/requirements.txt"; then
				echo "== python packages"
				if command -v uv >/dev/null 2>&1; then
					uv pip install -q --python "$dir/.venv/bin/python" -r "$dir/requirements.txt"
				else
					"$dir/.venv/bin/python" -m pip install -q -r "$dir/requirements.txt"
				fi && touch "$dir/.venv/.redacted-stamp" || echo "(python packages did not update; starting anyway)"
			fi
			;;
	esac
}

run_cmd() {
	local app="$1" port="$2"
	case "$app" in
		mosh) echo "bun run dev --host 127.0.0.1 --port $port --strictPort" ;;
		clip) echo "uv run redactedclip serve --host 127.0.0.1 --port $port" ;;
		motion) echo "env MOTION_API_PORT=$port bin/motion" ;;
		glyph) echo "bun run dev --host 127.0.0.1 --port $port --strictPort" ;;
	esac
}

start_one() {
	local app="$1" pull="$2" open_it="${3:-1}"
	local label port dir log
	label="$(app_label "$app")"; port="$(app_port "$app")"; log="$LOGS/$app.log"
	if ! dir="$(find_dir "$app")" && [[ "$app" == glyph ]]; then
		# New in the suite: fetch it once, next to redactedMosh (or in ~).
		local home_dir; home_dir="$(dirname "$(find_dir mosh 2>/dev/null || echo "$HOME/x")")"
		echo "== cloning redactedGlyph into $home_dir/redactedglyph" >>"$log"
		if GIT_TERMINAL_PROMPT=0 git clone https://github.com/chapo112-lab/redactedglyph.git "$home_dir/redactedglyph" >>"$log" 2>&1; then
			dir="$home_dir/redactedglyph"
		else
			say_error "redactedGlyph is missing" "redactedGlyph isn't on this computer yet and I couldn't download it. In Terminal, run:
cd \"$home_dir\" && gh repo clone chapo112-lab/redactedglyph
then try again."
			return 1
		fi
	fi
	if [[ -z "$dir" ]] && ! dir="$(find_dir "$app")"; then
		say_error "$label didn't start" "I couldn't find the $label folder (looked for ~/$(app_repo "$app") and similar).
Put its path in ~/.config/redacted/$app.path and try again."
		return 1
	fi
	mkdir -p "$HOME/.config/redacted"; echo "$dir" >"$HOME/.config/redacted/$app.path"
	{
		echo "=== $label  $(date '+%Y-%m-%d %H:%M:%S %Z')  $dir  port $port"
		echo "PATH=$PATH"
	} >"$log"
	echo "Starting $label from $dir"
	# Stop an old copy of ours left on the last port, if the default has changed since.
	local last; last="$(app_port "$app")"
	[[ "$last" != "$(app_default_port "$app")" ]] && is_ours "$app" "$last" && free_port "$last"
	if ! port="$(pick_port "$app" 2>>"$log")"; then
		say_error "$label didn't start" "Port $(app_default_port "$app") and the next 20 are busy with other programs, or held by a copy I couldn't stop."
		return 1
	fi
	rm -f "$HOME/.config/redacted/$app.port"
	echo "== using port $port" >>"$log"
	if [[ "$pull" == 1 ]]; then
		echo "== git pull" >>"$log"
		local before after
		before="$(cd "$dir" && git rev-parse --short HEAD 2>/dev/null)"
		(cd "$dir" && git pull --ff-only) >>"$log" 2>&1 || echo "(git pull failed; starting the copy on disk)" >>"$log"
		after="$(cd "$dir" && git rev-parse --short HEAD 2>/dev/null)"
		echo "== version: ${before:-?} -> ${after:-?}" >>"$log"
		if [[ "$app" == mosh && "$before" != "$after" ]]; then
			# New code: drop Vite's pre-bundled module cache so nothing old is served.
			rm -rf "$dir/node_modules/.vite" "$dir/node_modules/.vite-temp"
			echo "== cleared the Vite cache" >>"$log"
		fi
		# Keep the installed launcher in step with the repo (used from the next start).
		# Only redactedMosh's copy counts: the other repos can carry older copies,
		# and pulling them after Mosh would undo the update.
		local self="$HOME/.local/share/redacted/redacted.sh"
		if [[ "$app" == mosh && -f "$dir/launchers/redacted.sh" && -f "$self" ]] && ! cmp -s "$dir/launchers/redacted.sh" "$self"; then
			cp "$dir/launchers/redacted.sh" "$self.new" && chmod +x "$self.new" && mv -f "$self.new" "$self" &&
				echo "== refreshed the launcher script" >>"$log"
		fi
	fi
	if ! prepare "$app" "$dir" >>"$log" 2>&1; then
		say_error "$label didn't start" "Setup failed. Last lines of $log:

$(tail -n 15 "$log")"
		return 1
	fi
	echo "== start: $(run_cmd "$app" "$port")" >>"$log"
	local runner=(nohup)
	command -v setsid >/dev/null 2>&1 && runner=(setsid nohup)
	cd "$dir" || return 1
	"${runner[@]}" bash -c "exec $(run_cmd "$app" "$port")" </dev/null >>"$log" 2>&1 &
	local pid=$! i
	disown "$pid" 2>/dev/null
	cd - >/dev/null || true
	for i in $(seq 1 180); do
		if port_up "$port" && is_ours "$app" "$port"; then
			echo "$port" >"$HOME/.config/redacted/$app.port"
			echo "$label is up: http://127.0.0.1:$port/"
			[[ "$open_it" == 1 ]] && open_url "http://127.0.0.1:$port/"
			return 0
		fi
		# The first page load can take a few seconds (Vite optimising deps), so only give up
		# early when the process is gone AND nothing is listening on the port.
		kill -0 "$pid" 2>/dev/null || [[ -n "$(port_pids "$port")" ]] || port_up "$port" || { sleep 1; port_busy "$port" || break; }
		sleep 0.5
	done
	say_error "$label didn't start" "$label never answered on port $port. Last lines of $log:

$(tail -n 15 "$log")"
	return 1
}

stop_one() {
	local app="$1" label port
	label="$(app_label "$app")"; port="$(app_port "$app")"
	if [[ -z "$(port_pids "$port")" ]] || ! is_ours "$app" "$port"; then echo "$label wasn't running (port $port)."; return 0; fi
	if [[ "$app" == motion ]]; then free_port "${MOTION_UI_PORT:-8742}"; fi
	free_port "$port" && echo "Stopped $label (port $port)."
}

# Desktop icons for apps added to the suite later (redactedGlyph): add them once, quietly.
ensure_icons() {
	local have=1 mdir
	if [[ "$OS" == Darwin ]]; then [[ -d "$HOME/Desktop/Start redactedGlyph.app" ]] || have=0
	else [[ -f "$HOME/.local/share/applications/redacted-glyph.desktop" ]] || have=0; fi
	[[ "$have" == 1 ]] && return 0
	mdir="$(find_dir mosh 2>/dev/null)" || return 0
	grep -q glyph "$mdir/launchers/install-launchers.sh" 2>/dev/null || return 0
	bash "$mdir/launchers/install-launchers.sh" >>"$LOGS/launchers.log" 2>&1 || true
}

# Self-update. The Desktop icons run the copy in ~/.local/share/redacted, and that copy
# used to refresh only on "Update" and only for the NEXT start, so a git pull by hand (or a
# failed pull during Update) left old code running (Glyph on 8790 opened another project).
# Now: on Update, pull redactedMosh first; then whenever the repo's launcher differs from
# the one running, install it, re-run install-launchers on Update (fresh Desktop icons), and
# restart with the new code before doing anything else.
self_update() {
	[[ -n "${REDACTED_NO_SELF_UPDATE:-}" || -n "${REDACTED_REEXEC:-}" ]] && return 0
	local mdir self="$HOME/.local/share/redacted/redacted.sh" me
	mdir="$(find_dir mosh 2>/dev/null)" || return 0
	[[ -f "$mdir/launchers/redacted.sh" ]] || return 0
	if [[ "$pull" == 1 ]]; then
		local before after
		before="$(git -C "$mdir" rev-parse HEAD 2>/dev/null)"
		echo "== git pull in $mdir" >>"$LOGS/launchers.log"
		(cd "$mdir" && GIT_TERMINAL_PROMPT=0 git pull --ff-only) >>"$LOGS/launchers.log" 2>&1 || echo "(git pull failed in $mdir)" >>"$LOGS/launchers.log"
		after="$(git -C "$mdir" rev-parse HEAD 2>/dev/null)"
		# New code: drop Vite's pre-bundled module cache so nothing old is served.
		[[ "$before" != "$after" ]] && rm -rf "$mdir/node_modules/.vite" "$mdir/node_modules/.vite-temp"
	fi
	me="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
	# Compare with the file this run started from BEFORE anything replaces it.
	local changed=0
	cmp -s "$mdir/launchers/redacted.sh" "$me" || changed=1
	if [[ "$pull" == 1 ]]; then
		# Fresh Desktop icons + launcher script on every Update.
		bash "$mdir/launchers/install-launchers.sh" >>"$LOGS/launchers.log" 2>&1 || true
	elif ! cmp -s "$mdir/launchers/redacted.sh" "$self"; then
		mkdir -p "$(dirname "$self")"
		cp "$mdir/launchers/redacted.sh" "$self.new" && chmod +x "$self.new" && mv -f "$self.new" "$self"
	fi
	if [[ "$changed" == 1 ]]; then
		echo "== running the updated launcher from $mdir" >>"$LOGS/launchers.log"
		REDACTED_REEXEC=1 exec bash "$mdir/launchers/redacted.sh" "$@"
	fi
}

cmd="${1:-start}"; target="${2:-mosh}"; pull=0
for a in "$@"; do [[ "$a" == --pull ]] && pull=1; done
[[ "$cmd" == start ]] && self_update "$@"
case "$target" in suite | all) apps="mosh clip motion glyph" ;; mosh | clip | motion | glyph) apps="$target" ;; *) echo "Unknown app: $target"; exit 2 ;; esac

case "$cmd" in
	start)
		ensure_icons
		ok=0; failed=""
		for app in $apps; do
			if [[ "$target" == suite || "$target" == all ]]; then
				start_one "$app" "$pull" 0 && ok=$((ok + 1)) || failed="$failed $(app_label "$app")"
			else
				start_one "$app" "$pull" 1 || exit 1
			fi
		done
		if [[ "$target" == suite || "$target" == all ]]; then
			for app in $apps; do is_ours "$app" "$(app_port "$app")" && open_url "http://127.0.0.1:$(app_port "$app")/"; done
			[[ -n "$failed" ]] && exit 1
		fi
		;;
	stop)
		for app in $apps; do stop_one "$app"; done
		say_info "redacted" "Stopped: $(for a in $apps; do printf '%s ' "$(app_label "$a")"; done)"
		;;
	status)
		for app in mosh clip motion glyph; do
			port="$(app_port "$app")"
			if is_ours "$app" "$port"; then s="running"; elif port_busy "$port"; then s="stopped (port used by another program)"; else s="stopped"; fi
			printf '%-15s %-8s port %-5s %s\n' "$(app_label "$app")" "$s" "$port" "$(find_dir "$app" 2>/dev/null || echo 'folder not found')"
		done
		;;
	*) echo "Use: redacted.sh start|stop|status mosh|clip|motion|glyph|suite [--pull]"; exit 2 ;;
esac
