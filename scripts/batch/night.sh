#!/usr/bin/env bash
# Overnight GPU batch on uwh: embeddings first, then vocab chunks and matura rounds in turn until the deadline.
# Launch detached (survives the Mac): ssh uwh 'cd ~/code/lesson-notes-batch && setsid nohup scripts/batch/night.sh 12 > ~/data/lesson-notes-batch/night.log 2>&1 < /dev/null & disown'
# Stop: touch $BATCH_OUT/STOP (the current step finishes first).
set -uo pipefail

HOURS="${1:-12}"
export BATCH_OUT="${BATCH_OUT:-$HOME/data/lesson-notes-batch}"
export OLLAMA_HOST="${OLLAMA_HOST:-http://127.0.0.1:11434}"
TEKST_DIR="${TEKST_DIR:-$BATCH_OUT/tekst}"
DEADLINE=$(( $(date +%s) + HOURS * 3600 ))
mkdir -p "$BATCH_OUT"
rm -f "$BATCH_OUT/STOP"

log() { echo "$(date '+%F %T') night: $*"; }
running() { [ "$(date +%s)" -lt "$DEADLINE" ] && [ ! -e "$BATCH_OUT/STOP" ]; }
# Tokens/s of a tiny generation; a game on the Windows box drops it from ~50 to ~1.5.
speed() {
  curl -s -m 120 "$OLLAMA_HOST/api/generate" -d '{"model":"qwen3.5:9b","prompt":"Count from 1 to 20.","stream":false,"think":false,"keep_alive":"10m","options":{"num_predict":60}}' |
    python3 -c 'import sys,json; d=json.load(sys.stdin); print(int(d["eval_count"]/(d["eval_duration"]/1e9)))' 2>/dev/null || echo 0
}
wait_for_gpu() {
  while running; do
    local tps; tps=$(speed)
    [ "$tps" -ge 15 ] && return 0
    log "GPU zajęte albo Ollama niedostępna (${tps} tok/s), czekam 10 min"
    sleep 600
  done
  return 1 # deadline or STOP: a bare loop exit would return 0 and let the step run anyway
}
step() {
  wait_for_gpu || return 0
  npx tsx "$@" || { log "krok nieudany ($*), pauza 5 min"; sleep 300; }
}

log "start, koniec za ${HOURS} h, wyniki w $BATCH_OUT"
[ -d "$TEKST_DIR" ] && step scripts/batch/embed-materials.ts "$TEKST_DIR"
# Samples first (20 + 20), so the morning review starts from a known set.
step scripts/batch/vocab-enrich.ts 20
step scripts/batch/matura-generate.ts 1 20

while running; do
  step scripts/batch/vocab-enrich.ts 150
  running || break
  step scripts/batch/matura-generate.ts 1 24
done
log "koniec"
