#!/bin/sh
set -eu

changes=$(git status --porcelain --untracked-files=normal)
dirty=false
if [ -n "$changes" ]; then
  dirty=true
  if [ "${1:-}" != "--allow-dirty" ]; then
    printf '%s\n' 'Docker benchmarks require a clean checkout. Use vp run bench:docker:dirty to benchmark these changes:' "$changes" >&2
    exit 1
  fi
fi
commit=$(git rev-parse HEAD)

mkdir -p .bench-reports
reports=$(mktemp -d .bench-reports/docker-XXXXXX)
docker build --file benchmarks/docker/Dockerfile --tag cssdoc-benchmark:local --iidfile "$reports/image-id" .
container=$(docker create \
  --env "CSSDOC_BENCH_COMMIT=$commit" \
  --env "CSSDOC_BENCH_DIRTY=$dirty" \
  "$(cat "$reports/image-id")")
trap 'docker rm -f "$container" >/dev/null' EXIT
docker start -a "$container"
status=$(docker inspect --format '{{.State.ExitCode}}' "$container")
if [ "$status" -ne 0 ]; then
  exit "$status"
fi
docker cp "$container:/home/vp/cssdoc/.bench-reports/." "$reports"
printf 'Docker benchmark reports: %s\n' "$reports"/run-*
