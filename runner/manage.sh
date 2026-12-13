#!/bin/sh
# Управляет локальным Node.js worker из Makefile.
# Docker-команды выполняются на хосте, Docker socket в контейнеры не передаём.
set -eu

runner_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
worker="$runner_dir/worker.mjs"
state="$runner_dir/.state"
pid_file="$state/worker.pid"
log_file="$state/worker.log"
port=${LITECODE_RUNNER_PORT:-8081}

# Не останавливаем чужой процесс, даже если PID-файл оказался устаревшим.
managed_pid() {
  [ -f "$pid_file" ] || return 1
  pid=$(cat "$pid_file")
  case "$pid" in ''|*[!0-9]*) return 1 ;; esac
  [ "$pid" -gt 1 ] || return 1
  kill -0 "$pid" 2>/dev/null || return 1
  command_line=$(ps -p "$pid" -o args= 2>/dev/null || true)
  case "$command_line" in
    "node $worker"|*"node $worker") printf '%s\n' "$pid" ;;
    *) return 1 ;;
  esac
}

stop_worker() {
  if pid=$(managed_pid); then
    kill "$pid"
    attempts=0
    while managed_pid >/dev/null 2>&1; do
      attempts=$((attempts + 1))
      if [ "$attempts" -ge 50 ]; then
        echo "Runner did not stop; PID: $pid" >&2
        return 1
      fi
      sleep 0.1
    done
    echo "LiteCode runner stopped"
  fi
  rm -f "$pid_file"
}

start_worker() {
  if ! command -v node >/dev/null 2>&1; then
    echo "Node.js 22 or newer is required on the host" >&2
    return 1
  fi
  node -e 'if (Number(process.versions.node.split(".")[0]) < 18) process.exit(1)' || {
    echo "Node.js 22 or newer is required on the host" >&2
    return 1
  }

  mkdir -p "$state/tmp"
  stop_worker

  # Для Linux привязываемся к IP docker0, а не ко всем сетевым интерфейсам.
  # Для Docker Desktop используется локальный адрес хоста.
  if [ -n "${LITECODE_RUNNER_HOST:-}" ]; then
    host="$LITECODE_RUNNER_HOST"
  else
    host=$(docker network inspect bridge --format '{{range .IPAM.Config}}{{println .Gateway}}{{end}}' | awk '/^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ {print; exit}')
    if [ -z "$host" ]; then
      echo "Could not determine the Docker bridge address" >&2
      return 1
    fi
  fi

  # TMPDIR внутри проекта доступен локальному Docker daemon для bind mount.
  # nohup позволяет worker продолжать работу после завершения make.
  nohup env LITECODE_RUNNER_HOST="$host" LITECODE_RUNNER_PORT="$port" \
    TMPDIR="$state/tmp" node "$worker" > "$log_file" 2>&1 < /dev/null &
  echo "$!" > "$pid_file"

  # GET /run -> 405: это проверка готовности HTTP, а не запуск решения.
  attempts=0
  while [ "$attempts" -lt 40 ]; do
    if managed_pid >/dev/null 2>&1 && node -e '
      fetch("http://" + process.argv[1] + ":" + process.argv[2] + "/run", {
        signal: AbortSignal.timeout(500)
      }).then(r => process.exit(r.status === 405 ? 0 : 1)).catch(() => process.exit(1))
    ' "$host" "$port"; then
      echo "LiteCode runner ready at http://$host:$port"
      return 0
    fi
    attempts=$((attempts + 1))
    sleep 0.25
  done

  echo "Runner failed to start. See: $log_file" >&2
  tail -n 25 "$log_file" >&2
  stop_worker
  return 1
}

case "${1:-}" in
  compose-files)
    if is_desktop; then
      printf '%s\n' '-f compose.yaml'
    else
      printf '%s\n' '-f compose.yaml -f compose.linux.yaml'
    fi
    ;;
  start) start_worker ;;
  stop) stop_worker ;;
  status)
    if pid=$(managed_pid); then
      echo "LiteCode runner: running (PID $pid)"
    else
      echo "LiteCode runner: stopped"
    fi
    ;;
  logs)
    if [ ! -f "$log_file" ]; then
      echo "No runner logs yet"
      exit 1
    fi
    exec tail -n 100 -f "$log_file"
    ;;
  *) echo "Usage: $0 {start|stop|status|logs|compose-files}" >&2; exit 2 ;;
esac
