"""Executes a submitted Solution class and returns one JSON result per test."""

import io
import json
import math
import resource
import sys
import time
from contextlib import redirect_stdout
from pathlib import Path


def normalize_answer(value, kind):
    """Checks the result shape and preserves exact signed 64-bit values."""
    if kind.endswith("[]"):
        if type(value) not in (list, tuple):
            raise TypeError("Expected an array result")
        return [normalize_answer(item, kind[:-2]) for item in value]

    if kind in ("int", "long"):
        bits = 32 if kind == "int" else 64
        if type(value) is not int or not -(1 << (bits - 1)) <= value < (1 << (bits - 1)):
            raise TypeError(f"Expected a signed {bits}-bit integer result")
        return str(value) if kind == "long" else value
    if kind == "boolean" and type(value) is bool:
        return value
    if kind == "String" and type(value) is str:
        return value
    if kind == "double" and type(value) in (int, float) and math.isfinite(value):
        return value
    raise TypeError(f"Invalid result for {kind}")


def run_case(namespace, case):
    """Calls the method on a fresh instance and handles in-place results."""
    args = case["args"]
    method = getattr(namespace["Solution"](), case["method"])
    started = time.perf_counter_ns()
    answer = method(*args)
    elapsed_ms = (time.perf_counter_ns() - started) / 1_000_000
    index = case["resultArgumentIndex"]
    if index is not None:
        if answer is not None:
            raise TypeError("An in-place solution must return None")
        answer = args[index]

    return {
        "answer": normalize_answer(answer, case["resultType"]),
        "runtimeMs": elapsed_ms,
        "returnType": case["returnType"],
        "memoryKb": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss or None,
    }


def main(source_path):
    """Compiles once and keeps solution output separate from the test protocol."""
    compiled = compile(Path(source_path).read_bytes(), source_path, "exec", dont_inherit=True)
    protocol_in, protocol_out = sys.stdin, sys.stdout
    namespace = {"__name__": "solution"}
    loaded = False
    print("__LITECODE_READY__", file=protocol_out, flush=True)

    for line in protocol_in:
        case = json.loads(line)
        try:
            sys.stdin = io.StringIO("")
            with redirect_stdout(sys.stderr):
                if not loaded:
                    exec(compiled, namespace)
                    loaded = True
                result = run_case(namespace, case)
            print(json.dumps(result, ensure_ascii=True, allow_nan=False, separators=(",", ":")),
                  file=protocol_out, flush=True)
        finally:
            sys.stdin = protocol_in


if __name__ == "__main__":
    main(sys.argv[1])