# Launchers

Double-click launchers for the whole redacted suite. The same files are in openmosh,
redactedclip, redactedmotion and redactedglyph; whichever repo installs last wins.

    bash launchers/install-launchers.sh          # install or refresh
    bash launchers/install-launchers.sh --remove

Each launcher runs `~/.local/share/redacted/redacted.sh`:

- finds the app folder (`~/OpenMosh`, `~/openmosh`, `~/redactedclip`, ... or the path saved in `~/.config/redacted/<app>.path`)
- default ports: 5173 mosh, 8765 clip, 8741 motion, 8797 glyph
- checks who is on the port before using it: Mosh and Glyph answer `/__redacted/id` with `{"app":"redactedmosh"}` / `{"app":"redactedglyph"}`; Clip and Motion are recognised by `/api/health` plus their page title
- if an old copy of the same app holds the port it is stopped and restarted; if a different program holds it, that program is left alone and the app starts on the next free port (saved in `~/.config/redacted/<app>.port`, shown by `redacted.sh status`)
- only opens the browser once the port answers as the right app, so it never opens a stranger's page
- with Update: `git pull --ff-only`
- reinstalls / rebuilds only what changed (`bun install`, the clip and motion UIs)
- starts the server in the background, log in `~/Moshes/logs/<app>.log`
- waits for the app, then opens the browser; on failure shows the last 15 log lines (osascript on Mac, zenity or notify-send on Linux)

From a terminal: `~/.local/share/redacted/redacted.sh start|stop|status mosh|clip|motion|glyph|suite [--pull]`.

redactedGlyph (the code-art app) is part of the suite: if it isn't on the computer yet,
Start / Update clones it next to redactedMosh the first time.
