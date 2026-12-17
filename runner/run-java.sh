#!/bin/sh
# Runs a submission in a named, resource-limited container.
set -eu
source_file=$(realpath -- "$1")
container_name="$2"
memory=256m
tmp_options=rw,nosuid,nodev,size=64m,mode=1777
case "${3:-java}" in
  java) image=litecode-java-runner; container_source=/work/Solution.java ;;
  python) image=litecode-python-runner; container_source=/work/Solution.py ;;
  javascript) image=litecode-javascript-runner; container_source=/work/Solution.js ;;
  typescript) image=litecode-typescript-runner; container_source=/work/Solution.ts ;;
  cpp|go)
    source_file=$(dirname "$source_file")
    image="litecode-$3-runner"
    container_source=/work
    tmp_options="$tmp_options,exec"
    # Allow for compiler memory in the same container.
    memory=512m
    ;;
  *) exit 126 ;;
esac

exec docker run --rm -i \
  --name "$container_name" \
  --network none \
  --read-only \
  --tmpfs "/tmp:$tmp_options" \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --memory "$memory" --cpus 0.5 --pids-limit 64 \
  --mount "type=bind,src=$source_file,dst=$container_source,readonly" \
  "$image"
