#!/bin/sh
# Runs the compiled submission in a named, resource-limited container.
set -eu
source_file=$(realpath -- "$1")
container_name="$2"

exec docker run --rm -i \
  --name "$container_name" \
  --network none \
  --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,size=64m,mode=1777 \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --memory 256m --cpus 0.5 --pids-limit 64 \
  --mount "type=bind,src=$source_file,dst=/work/Solution.java,readonly" \
  litecode-java-runner
