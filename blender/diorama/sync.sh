#!/usr/bin/env bash
# Copies the venue teams' scene code (never edited here) into blender/diorama/kit/<a|b|c|h>. usage: blender/diorama/sync.sh   (run from the repo; takes the newest of the local and pushed branch)
set -euo pipefail; cd "$(git rev-parse --show-toplevel)"; K=blender/diorama/kit; : > $K/SOURCES.txt
for p in a:venues-a b:venues-b c:venues-c h:home; do k=${p%%:*}; b=look-${p##*:}-wip; git fetch -q origin "+refs/heads/$b:refs/remotes/origin/$b" || true
  R=refs/remotes/origin/$b; if L=$(git rev-parse -q --verify "refs/heads/$b") && git merge-base --is-ancestor "$R" "$L"; then R=$L; fi
  T=$(mktemp -d); git archive "$R" blender/lib $([ $k = h ] && echo blender/jobs/home_rooms.py) | tar -x -C "$T"; rm -rf "$K/$k"; mkdir -p "$K/$k"; cp -r "$T"/blender/lib/. "$K/$k"/; [ $k = h ] && cp "$T"/blender/jobs/home_rooms.py "$K/$k"/; rm -rf "$T"; echo "$b $(git rev-parse "$R")" >> $K/SOURCES.txt; done; cat $K/SOURCES.txt
