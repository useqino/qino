#!/usr/bin/env bash
# Starts or stops a website server in the background:
# `apps/website/scripts/dev-server.sh start|preview|stop [port]`. `start` runs
# the Vite dev server, on port 3000 by default. `preview` serves the last build
# through the Cloudflare Worker with `wrangler dev`, as a deploy does, on port
# 8787 by default. Both wait until the server answers. Its pid and log live in
# `apps/website/.dev-server/`, so `stop <port>` kills that server only, and
# `<port>.log` holds its output, request errors included. When the server
# exits before answering, it prints the log's error lines, or its last lines
# when none says error.
set -u
cd "$(dirname "$0")/.." || exit 2
action=${1:-}
default_port=3000
if [ "$action" = preview ]; then default_port=8787; fi
port=${2:-$default_port}
pid_file=.dev-server/$port.pid
log=.dev-server/$port.log
wait_seconds=60

case $action in
  start | preview)
    server=(node_modules/.bin/vite dev --port "$port" --strictPort)
    if [ "$action" = preview ]; then
      if [ ! -d dist/client ]; then
        echo "no build to serve: run \`pnpm turbo run build --filter=website\` first" >&2
        exit 1
      fi
      server=(node_modules/.bin/wrangler dev --port "$port")
    fi
    if [ -f "$pid_file" ] && kill -0 "$(cat "$pid_file")" 2>/dev/null; then
      echo "already running: http://localhost:$port (log: apps/website/$log)"
      exit 0
    fi
    # Another server's answer would pass for this one's.
    if curl -s -o /dev/null "http://localhost:$port/"; then
      echo "port $port is taken by another server" >&2
      exit 1
    fi
    mkdir -p .dev-server
    # Vite's shim execs node, so the pid is the server's own. Wrangler's runs
    # its CLI as a child, and stops it, and workerd, on SIGTERM.
    nohup "${server[@]}" >"$log" 2>&1 &
    pid=$!
    echo $pid >"$pid_file"
    for _ in $(seq 1 $wait_seconds); do
      if ! kill -0 $pid 2>/dev/null; then
        rm "$pid_file"
        # Wrangler marks its errors with ✘, and Vite names them, above a stack.
        { grep -iE -A2 '✘|error' "$log" || tail -5 "$log"; } | head -12 |
          sed $'s/\e\\[[0-9;]*m//g' >&2
        echo "the server exited: see apps/website/$log" >&2
        exit 1
      fi
      if curl -s -o /dev/null "http://localhost:$port/"; then
        echo "http://localhost:$port (log: apps/website/$log)"
        exit 0
      fi
      sleep 1
    done
    echo "no answer on port $port after ${wait_seconds}s: see apps/website/$log" >&2
    exit 1
    ;;
  stop)
    if [ -f "$pid_file" ]; then
      kill "$(cat "$pid_file")" 2>/dev/null
      rm "$pid_file"
    fi
    ;;
  *)
    echo "usage: dev-server.sh start|preview|stop [port]" >&2
    exit 2
    ;;
esac
