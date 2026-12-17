FROM golang:1.24-bookworm
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off GOMAXPROCS=2
# Cache the standard library while building the image.
RUN GOCACHE=/runner/cache go build encoding/json fmt bufio os time syscall sort strings math strconv container/heap
ENV GOCACHE=/tmp/cache HOME=/tmp
USER 10001:10001
ENTRYPOINT ["sh", "-c", "cp -as /runner/cache /tmp/cache && timeout -k 1s 18s go build -buildvcs=false -o /tmp/main /work/Main.go /work/Solution.go >&2 && exec timeout -k 1s 120s /tmp/main"]
