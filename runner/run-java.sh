#!/bin/sh
# Runs a submission in a named, resource-limited container.
set -eu
source_file=$(realpath -- "$1")
container_name="$2"
case "${3:-java}" in
  java) image=litecode-java-runner; container_source=/work/Solution.java ;;
  python) image=litecode-python-runner; container_source=/work/Solution.py ;;
  *) exit 126 ;;
esac

exec docker run --rm -i \
  --name "$container_name" \
  --network none \
  --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,size=64m,mode=1777 \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --memory 256m --cpus 0.5 --pids-limit 64 \
  --mount "type=bind,src=$source_file,dst=$container_source,readonly" \
  "$image"
