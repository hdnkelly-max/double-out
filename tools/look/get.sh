#!/usr/bin/env bash
# usage: tools/look/get.sh <branch> <dir>   waits for the look run on the branch's newest commit, then fetches its stills/renders from out/<branch>
set -uo pipefail; B=$1; D=$2; SHA=$(git rev-parse "$B"); R=hdnkelly-max/double-out
for i in $(seq 1 ${3:-22}); do git fetch -q --depth=1 origin "+refs/heads/out/$B:refs/out/$B" 2>/dev/null && [ "$(git show "refs/out/$B:SOURCE.txt" 2>/dev/null)" = "source $SHA" ] && { mkdir -p "$D"; git archive "refs/out/$B" | tar -x -C "$D"; echo "ready in $D"; exit 0; }; sleep 25; done
echo "not ready yet (run it again)"; gh run list -R $R -b "$B" -L 3; exit 2
