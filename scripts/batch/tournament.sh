#!/usr/bin/env bash
# Runs the answer-first tournament model by model: pull (if missing), 10 items with thinking, next.
# Launch: ssh uwh 'cd ~/code/lesson-notes-batch && setsid nohup scripts/batch/tournament.sh > ~/data/lesson-notes-batch/tournament.log 2>&1 < /dev/null & disown'
set -uo pipefail
export BATCH_OUT="${BATCH_OUT:-$HOME/data/lesson-notes-batch}"
export OLLAMA_HOST="${OLLAMA_HOST:-http://127.0.0.1:11434}"
MODELS=(${MODELS:-qwen3.5:9b gemma4:26b qwen3.5:35b-a3b qwen3.5:27b})

for model in "${MODELS[@]}"; do
  echo "$(date '+%F %T') pull $model"
  curl -s "$OLLAMA_HOST/api/pull" -d "{\"model\":\"$model\",\"stream\":false}" | head -c 300; echo
  npx tsx scripts/batch/tournament.ts "$model" 1 || echo "$(date '+%F %T') $model nieudany"
  curl -s "$OLLAMA_HOST/api/generate" -d "{\"model\":\"$model\",\"keep_alive\":0}" > /dev/null
done
echo "$(date '+%F %T') koniec turnieju"
