FROM gcc:14-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends rapidjson-dev && rm -rf /var/lib/apt/lists/*
USER 10001:10001
ENTRYPOINT ["sh", "-c", "timeout -k 1s 18s g++ -std=c++20 -O2 -Wno-deprecated-declarations -fmax-errors=5 /work/Main.cpp -o /tmp/main >&2 && exec timeout -k 1s 120s /tmp/main"]
