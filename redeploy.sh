#!/usr/bin/env bash
set -euo pipefail

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$BASE_DIR/logs"
HASH_FILE="$LOG_DIR/.deploy-hashes"
LOCK_FILE="$LOG_DIR/.redeploy.lock"
JAVA_OPTS="${JAVA_OPTS:--Xms128m -Xmx256m}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"

mkdir -p "$LOG_DIR"

# Colors (disabled when stdout is not a TTY)
if [[ -t 1 ]]; then
  RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; BOLD='\033[1m'; NC='\033[0m'
else
  RED=''; GREEN=''; YELLOW=''; BLUE=''; BOLD=''; NC=''
fi

log_info()  { echo -e "${BLUE}[INFO]${NC} $*"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_err()   { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# Ordered list of Java modules (registry first, gateway last)
ALL_JAVA_MODULES=(
  "service-registry"
  "user-service"
  "vendor-service"
  "product-catalog-service"
  "inventory-service"
  "cart-service"
  "order-fulfilment-service"
  "payment-settlement-service"
  "seetu-service"
  "dispute-service"
  "api-gateway"
)

# Modules normally kept running in production (matches start-services.sh)
DEFAULT_ACTIVE_JAVA=(
  "service-registry"
  "user-service"
  "vendor-service"
  "product-catalog-service"
  "cart-service"
  "order-fulfilment-service"
  "payment-settlement-service"
  "seetu-service"
  "dispute-service"
  "api-gateway"
)

declare -A SERVICE_PORT=(
  [service-registry]=8761
  [user-service]=8081
  [vendor-service]=8082
  [product-catalog-service]=8083
  [inventory-service]=8084
  [cart-service]=8085
  [order-fulfilment-service]=8086
  [payment-settlement-service]=8087
  [dispute-service]=8088
  [seetu-service]=8089
  [api-gateway]=8080
  [frontend]=3000
)

declare -A SERVICE_LOG_KEY=(
  [service-registry]="registry"
  [user-service]="user"
  [vendor-service]="vendor"
  [product-catalog-service]="product"
  [inventory-service]="inventory"
  [cart-service]="cart"
  [order-fulfilment-service]="order"
  [payment-settlement-service]="payment"
  [dispute-service]="dispute"
  [seetu-service]="seetu"
  [api-gateway]="gateway"
  [frontend]="frontend"
)

usage() {
  cat <<'EOF'
Usage: ./redeploy.sh [OPTIONS] [MODULE...]

Smart Build-Verify-Then-Restart redeployment script.
Only rebuilds and restarts changed services; leaves live processes untouched if any build fails.

Options:
  (no args)       Auto-detect changed modules since last successful deploy and redeploy them
  -n, --dry-run   Show which modules changed without building or restarting
  --status        Show live status (PID, port, HTTP) of all services and frontend
  --init          Record current source state as the deployed baseline without restarting
  --all           Rebuild and restart all active backend services and frontend
  -h, --help      Show this help message

Modules:
  frontend, backend, all, common-library,
  service-registry, api-gateway, user-service, vendor-service,
  product-catalog-service, inventory-service, cart-service,
  order-fulfilment-service, payment-settlement-service, seetu-service, dispute-service

Examples:
  ./redeploy.sh                         # Auto-detect & redeploy only changed parts
  ./redeploy.sh --dry-run               # Preview what would be redeployed
  ./redeploy.sh frontend                # Redeploy only Next.js frontend
  ./redeploy.sh user-service api-gateway
EOF
}

is_known_java_module() {
  local target="$1"
  for m in "${ALL_JAVA_MODULES[@]}"; do
    [[ "$m" == "$target" ]] && return 0
  done
  return 1
}

is_default_active_java() {
  local target="$1"
  for m in "${DEFAULT_ACTIVE_JAVA[@]}"; do
    [[ "$m" == "$target" ]] && return 0
  done
  return 1
}

# Compute deterministic SHA-256 fingerprint of a module's source files
compute_module_hash() {
  local mod="$1"
  case "$mod" in
    root-pom)
      sha256sum "$BASE_DIR/pom.xml" | awk '{print $1}'
      ;;
    frontend-deps)
      {
        [[ -f "$BASE_DIR/frontend/package.json" ]] && sha256sum "$BASE_DIR/frontend/package.json"
        [[ -f "$BASE_DIR/frontend/package-lock.json" ]] && sha256sum "$BASE_DIR/frontend/package-lock.json"
      } | sha256sum | awk '{print $1}'
      ;;
    frontend)
      find "$BASE_DIR/frontend" \
        \( -path "$BASE_DIR/frontend/node_modules" \
        -o -path "$BASE_DIR/frontend/.next" \
        -o -path "$BASE_DIR/frontend/.next.bak" \
        -o -path "$BASE_DIR/frontend/out" \
        -o -path "$BASE_DIR/frontend/dist" \) -prune -o \
        -type f ! -name "*.tsbuildinfo" ! -name "next-env.d.ts" ! -name "*.log" -print0 \
        | LC_ALL=C sort -z \
        | xargs -0 -r sha256sum \
        | sha256sum | awk '{print $1}'
      ;;
    common-library|*)
      {
        [[ -f "$BASE_DIR/$mod/pom.xml" ]] && sha256sum "$BASE_DIR/$mod/pom.xml"
        if [[ -d "$BASE_DIR/$mod/src" ]]; then
          find "$BASE_DIR/$mod/src" -type f -print0 \
            | LC_ALL=C sort -z \
            | xargs -0 -r sha256sum
        fi
      } | sha256sum | awk '{print $1}'
      ;;
  esac
}

get_saved_hash() {
  local mod="$1"
  [[ -f "$HASH_FILE" ]] || return 1
  local line
  line=$(grep -E "^${mod}=" "$HASH_FILE" | tail -n 1 || true)
  [[ -n "$line" ]] || return 1
  echo "${line#*=}"
}

save_module_hash() {
  local mod="$1"
  local hash="$2"
  local tmp_file="${HASH_FILE}.tmp.$$"
  touch "$HASH_FILE"
  grep -v -E "^${mod}=" "$HASH_FILE" > "$tmp_file" || true
  echo "${mod}=${hash}" >> "$tmp_file"
  mv "$tmp_file" "$HASH_FILE"
}

init_hashes() {
  log_info "Recording current source baseline in logs/.deploy-hashes..."
  save_module_hash "root-pom" "$(compute_module_hash root-pom)"
  save_module_hash "common-library" "$(compute_module_hash common-library)"
  save_module_hash "frontend-deps" "$(compute_module_hash frontend-deps)"
  save_module_hash "frontend" "$(compute_module_hash frontend)"
  for mod in "${ALL_JAVA_MODULES[@]}"; do
    save_module_hash "$mod" "$(compute_module_hash "$mod")"
  done
  log_ok "Baseline hashes initialized."
}

# Fallback change check if HASH_FILE does not exist yet
module_newer_than_artifact() {
  local mod="$1"
  if [[ "$mod" == "frontend" ]]; then
    local marker="$BASE_DIR/frontend/.next/BUILD_ID"
    [[ -f "$marker" ]] || return 0
    local changed
    changed=$(find "$BASE_DIR/frontend" \
      \( -path "$BASE_DIR/frontend/node_modules" \
      -o -path "$BASE_DIR/frontend/.next" \
      -o -path "$BASE_DIR/frontend/.next.bak" \) -prune -o \
      -type f ! -name "*.tsbuildinfo" ! -name "next-env.d.ts" ! -name "*.log" -newer "$marker" -print -quit)
    [[ -n "$changed" ]]
    return
  fi

  local jar="$BASE_DIR/$mod/target/${mod}-1.0.0-SNAPSHOT.jar"
  [[ -f "$jar" ]] || return 0
  if [[ "$BASE_DIR/$mod/pom.xml" -nt "$jar" ]]; then
    return 0
  fi
  if [[ -d "$BASE_DIR/$mod/src" ]]; then
    local changed
    changed=$(find "$BASE_DIR/$mod/src" -type f -newer "$jar" -print -quit)
    [[ -n "$changed" ]] && return 0
  fi
  return 1
}

module_has_changed() {
  local mod="$1"
  local saved
  if saved=$(get_saved_hash "$mod"); then
    local current
    current=$(compute_module_hash "$mod")
    [[ "$current" != "$saved" ]]
    return
  fi
  # No saved hash yet -> fallback to artifact timestamp check
  if [[ "$mod" == "root-pom" || "$mod" == "common-library" || "$mod" == "frontend-deps" ]]; then
    return 1
  fi
  module_newer_than_artifact "$mod"
}

find_module_pids() {
  local mod="$1"
  local key="${SERVICE_LOG_KEY[$mod]}"
  local pid_file="$LOG_DIR/${key}.pid"
  local pids=()

  if [[ -f "$pid_file" ]]; then
    local pid
    pid=$(tr -d '[:space:]' < "$pid_file" || true)
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      pids+=("$pid")
    fi
  fi

  if [[ "$mod" == "frontend" ]]; then
    while IFS= read -r p; do
      [[ -n "$p" ]] && pids+=("$p")
    done < <(pgrep -f "next-server" || true)
  else
    while IFS= read -r p; do
      [[ -n "$p" ]] && pids+=("$p")
    done < <(pgrep -f "$BASE_DIR/$mod/target/${mod}-" || true)
  fi

  if [[ ${#pids[@]} -gt 0 ]]; then
    printf '%s\n' "${pids[@]}" | sort -u
  fi
}

is_module_running() {
  local mod="$1"
  local pids
  pids=$(find_module_pids "$mod")
  [[ -n "$pids" ]]
}

port_is_listening() {
  local port="$1"
  ss -ltn 2>/dev/null | grep -qE ":${port}[[:space:]]"
}

check_http_ready() {
  local mod="$1"
  local port="${SERVICE_PORT[$mod]}"
  case "$mod" in
    service-registry)
      curl -sf --max-time 2 "http://127.0.0.1:${port}/actuator/health" 2>/dev/null | grep -q '"status":"UP"'
      ;;
    frontend)
      local code
      code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${port}/" 2>/dev/null || echo "000")
      [[ "$code" == "200" || "$code" == "302" || "$code" == "307" || "$code" == "308" ]]
      ;;
    *)
      local code
      code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${port}/" 2>/dev/null || echo "000")
      [[ "$code" != "000" ]]
      ;;
  esac
}

show_status() {
  printf "${BOLD}%-28s %-7s %-10s %-10s %-10s${NC}\n" "MODULE" "PORT" "PROCESS" "LISTENING" "HTTP"
  printf '%s\n' "---------------------------------------------------------------------"
  for mod in "${ALL_JAVA_MODULES[@]}" "frontend"; do
    local port="${SERVICE_PORT[$mod]}"
    local proc_state="STOPPED" listen_state="NO" http_state="-"
    if is_module_running "$mod"; then
      local first_pid
      first_pid=$(find_module_pids "$mod" | head -n 1)
      proc_state="UP($first_pid)"
    fi
    if port_is_listening "$port"; then
      listen_state="YES"
      if check_http_ready "$mod"; then
        http_state="OK"
      else
        http_state="WAIT/ERR"
      fi
    fi
    printf "%-28s %-7s %-10s %-10s %-10s\n" "$mod" "$port" "$proc_state" "$listen_state" "$http_state"
  done
}

stop_module() {
  local mod="$1"
  local key="${SERVICE_LOG_KEY[$mod]}"
  local pid_file="$LOG_DIR/${key}.pid"
  local pids
  pids=$(find_module_pids "$mod")

  if [[ -n "$pids" ]]; then
    log_info "Stopping $mod (PIDs: $(echo "$pids" | tr '\n' ' '))..."
    # shellcheck disable=SC2086
    kill -TERM $pids 2>/dev/null || true

    local waited=0
    while [[ $waited -lt 20 ]]; do
      local still_alive=""
      for p in $pids; do
        if kill -0 "$p" 2>/dev/null; then
          still_alive="$still_alive $p"
        fi
      done
      [[ -z "$still_alive" ]] && break
      sleep 0.5
      waited=$((waited + 1))
    done

    for p in $pids; do
      if kill -0 "$p" 2>/dev/null; then
        log_warn "$mod PID $p did not stop gracefully; sending SIGKILL."
        kill -KILL "$p" 2>/dev/null || true
      fi
    done
  fi
  rm -f "$pid_file"
}

start_java_module() {
  local mod="$1"
  local key="${SERVICE_LOG_KEY[$mod]}"
  local jar="$BASE_DIR/$mod/target/${mod}-1.0.0-SNAPSHOT.jar"
  local log_file="$LOG_DIR/${key}.log"
  local pid_file="$LOG_DIR/${key}.pid"

  if [[ ! -f "$jar" ]]; then
    log_err "JAR not found: $jar"
    return 1
  fi

  log_info "Starting $mod on port ${SERVICE_PORT[$mod]}..."
  if command -v setsid >/dev/null 2>&1; then
    setsid -f nohup java $JAVA_OPTS -jar "$jar" > "$log_file" 2>&1 < /dev/null 9>&-
    sleep 0.3
    local spawned_pid
    spawned_pid=$(pgrep -n -f "$BASE_DIR/$mod/target/${mod}-" || true)
    echo "$spawned_pid" > "$pid_file"
  else
    nohup java $JAVA_OPTS -jar "$jar" > "$log_file" 2>&1 < /dev/null 9>&- &
    echo $! > "$pid_file"
  fi
}

start_frontend() {
  local log_file="$LOG_DIR/frontend.log"
  local pid_file="$LOG_DIR/frontend.pid"

  log_info "Starting frontend (Next.js production server) on port ${SERVICE_PORT[frontend]}..."
  if command -v setsid >/dev/null 2>&1; then
    (
      cd "$BASE_DIR/frontend"
      setsid -f nohup npm start > "$log_file" 2>&1 < /dev/null 9>&-
    )
    sleep 0.5
    local spawned_pid
    spawned_pid=$(pgrep -n -f "next-server|npm start" || true)
    echo "$spawned_pid" > "$pid_file"
  else
    (
      cd "$BASE_DIR/frontend"
      nohup npm start > "$log_file" 2>&1 < /dev/null 9>&- &
      echo $! > "$pid_file"
    )
  fi
}

wait_for_health() {
  local mod="$1"
  local key="${SERVICE_LOG_KEY[$mod]}"
  local port="${SERVICE_PORT[$mod]}"
  local log_file="$LOG_DIR/${key}.log"
  local pid_file="$LOG_DIR/${key}.pid"
  local elapsed=0

  # Give Node wrapper a moment to spawn next-server
  sleep 1

  while [[ $elapsed -lt $HEALTH_TIMEOUT ]]; do
    if [[ -f "$pid_file" ]]; then
      local pid
      pid=$(tr -d '[:space:]' < "$pid_file" || true)
      if [[ -n "$pid" ]] && ! kill -0 "$pid" 2>/dev/null; then
        # For frontend, npm parent may delegate; verify next-server isn't up before failing
        if [[ "$mod" != "frontend" ]] || ! is_module_running "frontend"; then
          log_err "$mod crashed during startup! Last 30 lines of $log_file:"
          tail -n 30 "$log_file" >&2 || true
          return 1
        fi
      fi
    fi

    if port_is_listening "$port" && check_http_ready "$mod"; then
      log_ok "$mod is UP and healthy on port $port."
      return 0
    fi

    sleep 1
    elapsed=$((elapsed + 1))
  done

  log_err "$mod failed health check on port $port after ${HEALTH_TIMEOUT}s. Last 30 lines of $log_file:"
  tail -n 30 "$log_file" >&2 || true
  return 1
}

redeploy_java_modules() {
  local -a modules=("$@")
  [[ ${#modules[@]} -eq 0 ]] && return 0

  local -a build_targets=()
  local -a restart_targets=()

  for mod in "${modules[@]}"; do
    build_targets+=("$mod")
    if is_module_running "$mod" || is_default_active_java "$mod" || [[ "${EXPLICIT_REQUEST[$mod]:-0}" == "1" ]]; then
      restart_targets+=("$mod")
    else
      log_warn "$mod is not currently active/running; building JAR only (pass './redeploy.sh $mod' to start it)."
    fi
  done

  # Backup existing JARs so a failed Maven build never corrupts disk artifacts
  local -a backed_up=()
  for mod in "${build_targets[@]}"; do
    local jar="$BASE_DIR/$mod/target/${mod}-1.0.0-SNAPSHOT.jar"
    if [[ -f "$jar" ]]; then
      cp -f "$jar" "${jar}.bak"
      backed_up+=("$jar")
    fi
  done

  local csv
  csv=$(IFS=,; echo "${build_targets[*]}")
  local mvn_log="$LOG_DIR/redeploy-maven.log"

  log_info "Building Java module(s): $csv (live services remain running during build)..."
  if ! (cd "$BASE_DIR" && mvn package -pl "$csv" -am -DskipTests -T 1C > "$mvn_log" 2>&1); then
    log_err "Maven build FAILED! Live services were NOT stopped or modified."
    for jar in "${backed_up[@]}"; do
      [[ -f "${jar}.bak" ]] && mv -f "${jar}.bak" "$jar"
    done
    echo "--- Last 40 lines of $mvn_log ---" >&2
    tail -n 40 "$mvn_log" >&2 || true
    return 1
  fi

  for jar in "${backed_up[@]}"; do
    rm -f "${jar}.bak"
  done
  log_ok "Maven build verified and packaged cleanly."

  local all_healthy=0
  for mod in "${restart_targets[@]}"; do
    stop_module "$mod"
    start_java_module "$mod"
    if wait_for_health "$mod"; then
      save_module_hash "$mod" "$(compute_module_hash "$mod")"
    else
      all_healthy=1
    fi
  done

  # Update non-restarted built modules' hashes too
  for mod in "${build_targets[@]}"; do
    local was_restarted=0
    for r in "${restart_targets[@]}"; do
      [[ "$r" == "$mod" ]] && was_restarted=1 && break
    done
    if [[ $was_restarted -eq 0 ]]; then
      save_module_hash "$mod" "$(compute_module_hash "$mod")"
    fi
  done

  if [[ $all_healthy -ne 0 ]]; then
    return 1
  fi

  # Only mark shared build descriptors clean after all affected services passed
  if [[ "$REBUILD_COMMON" == "1" ]]; then
    save_module_hash "common-library" "$(compute_module_hash common-library)"
  fi
  if [[ "$REBUILD_ROOT_POM" == "1" ]]; then
    save_module_hash "root-pom" "$(compute_module_hash root-pom)"
  fi
}

redeploy_frontend() {
  local fe_dir="$BASE_DIR/frontend"
  local fe_build_log="$LOG_DIR/redeploy-frontend.log"

  # Install dependencies only if package.json / package-lock.json changed or node_modules missing
  if [[ ! -d "$fe_dir/node_modules" ]] || module_has_changed "frontend-deps"; then
    log_info "Frontend dependencies changed; running npm install..."
    if ! (cd "$fe_dir" && npm install --production=false > "$fe_build_log" 2>&1); then
      log_err "npm install FAILED! Live frontend was NOT stopped."
      tail -n 30 "$fe_build_log" >&2 || true
      return 1
    fi
  fi

  # Step 1: Non-destructive TypeScript check BEFORE touching live .next
  log_info "Verifying TypeScript types (npx tsc --noEmit)..."
  if ! (cd "$fe_dir" && npx tsc --noEmit > "$fe_build_log" 2>&1); then
    log_err "TypeScript verification FAILED! Live frontend was NOT touched."
    tail -n 40 "$fe_build_log" >&2 || true
    return 1
  fi

  # Step 2: Backup live .next before running next build
  local has_backup=0
  if [[ -d "$fe_dir/.next" ]]; then
    rm -rf "$fe_dir/.next.bak"
    cp -a "$fe_dir/.next" "$fe_dir/.next.bak"
    has_backup=1
  fi

  log_info "Building Next.js production bundle (npm run build)..."
  if ! (cd "$fe_dir" && npm run build >> "$fe_build_log" 2>&1); then
    log_err "Next.js build FAILED! Restoring previous .next bundle; live frontend untouched."
    if [[ $has_backup -eq 1 ]]; then
      rm -rf "$fe_dir/.next"
      mv "$fe_dir/.next.bak" "$fe_dir/.next"
    fi
    tail -n 40 "$fe_build_log" >&2 || true
    return 1
  fi

  rm -rf "$fe_dir/.next.bak"
  log_ok "Next.js build verified cleanly."

  stop_module "frontend"
  start_frontend
  if wait_for_health "frontend"; then
    save_module_hash "frontend" "$(compute_module_hash frontend)"
    save_module_hash "frontend-deps" "$(compute_module_hash frontend-deps)"
  else
    return 1
  fi
}

main() {
  local dry_run=0
  local init_mode=0
  local status_mode=0
  local all_mode=0
  local -a cli_modules=()

  while [[ $# -gt 0 ]]; do
    case "$1" in
      -n|--dry-run) dry_run=1 ;;
      --init)       init_mode=1 ;;
      --status)     status_mode=1 ;;
      --all)        all_mode=1 ;;
      -h|--help)    usage; exit 0 ;;
      -*)           log_err "Unknown option: $1"; usage; exit 1 ;;
      *)            cli_modules+=("$1") ;;
    esac
    shift
  done

  if [[ $status_mode -eq 1 ]]; then
    show_status
    exit 0
  fi

  # Serialize concurrent redeploy runs
  exec 9>"$LOCK_FILE"
  if ! flock -n 9; then
    log_err "Another redeploy.sh process is already running."
    exit 1
  fi

  if [[ $init_mode -eq 1 ]]; then
    init_hashes
    exit 0
  fi

  declare -g REBUILD_COMMON=0
  declare -g REBUILD_ROOT_POM=0
  declare -gA EXPLICIT_REQUEST=()
  declare -A selected_java=()
  local redeploy_fe=0

  if [[ $all_mode -eq 1 ]]; then
    REBUILD_COMMON=1
    REBUILD_ROOT_POM=1
    for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
      selected_java["$mod"]=1
    done
    redeploy_fe=1
  elif [[ ${#cli_modules[@]} -gt 0 ]]; then
    for req in "${cli_modules[@]}"; do
      case "$req" in
        all)
          REBUILD_COMMON=1
          REBUILD_ROOT_POM=1
          for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
            selected_java["$mod"]=1
          done
          redeploy_fe=1
          ;;
        backend)
          REBUILD_COMMON=1
          for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
            selected_java["$mod"]=1
          done
          ;;
        frontend)
          redeploy_fe=1
          ;;
        common-library)
          REBUILD_COMMON=1
          for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
            [[ "$mod" != "service-registry" ]] && selected_java["$mod"]=1
          done
          ;;
        *)
          if is_known_java_module "$req"; then
            selected_java["$req"]=1
            EXPLICIT_REQUEST["$req"]=1
          else
            log_err "Unknown module: $req"
            usage
            exit 1
          fi
          ;;
      esac
    done
  else
    # Auto-detect changes
    if module_has_changed "root-pom"; then
      REBUILD_ROOT_POM=1
      for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
        selected_java["$mod"]=1
      done
    fi
    if module_has_changed "common-library"; then
      REBUILD_COMMON=1
      for mod in "${DEFAULT_ACTIVE_JAVA[@]}"; do
        [[ "$mod" != "service-registry" ]] && selected_java["$mod"]=1
      done
    fi
    for mod in "${ALL_JAVA_MODULES[@]}"; do
      if module_has_changed "$mod"; then
        selected_java["$mod"]=1
      fi
    done
    if module_has_changed "frontend" || module_has_changed "frontend-deps"; then
      redeploy_fe=1
    fi
  fi

  # Maintain canonical startup order (service-registry first, api-gateway last)
  local -a ordered_java=()
  for mod in "${ALL_JAVA_MODULES[@]}"; do
    if [[ "${selected_java[$mod]:-0}" == "1" ]]; then
      ordered_java+=("$mod")
    fi
  done

  if [[ ${#ordered_java[@]} -eq 0 && $redeploy_fe -eq 0 ]]; then
    log_ok "No backend or frontend changes detected since last deploy. Live services untouched."
    exit 0
  fi

  echo -e "${BOLD}=== Redeploy Plan ===${NC}"
  if [[ $REBUILD_ROOT_POM -eq 1 ]]; then echo "  * root pom.xml changed"; fi
  if [[ $REBUILD_COMMON -eq 1 ]]; then echo "  * common-library changed"; fi
  if [[ ${#ordered_java[@]} -gt 0 ]]; then
    echo "  * Java modules: ${ordered_java[*]}"
  fi
  if [[ $redeploy_fe -eq 1 ]]; then
    echo "  * Frontend: frontend (Next.js)"
  fi

  if [[ $dry_run -eq 1 ]]; then
    log_info "Dry-run mode: no builds or restarts executed."
    exit 0
  fi

  if [[ ${#ordered_java[@]} -gt 0 ]]; then
    redeploy_java_modules "${ordered_java[@]}"
  fi

  if [[ $redeploy_fe -eq 1 ]]; then
    redeploy_frontend
  fi

  echo ""
  log_ok "Redeploy complete! Current live status:"
  show_status
}

main "$@"
