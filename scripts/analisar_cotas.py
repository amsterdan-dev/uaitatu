"""Sumariza apenas as nove leituras bem-sucedidas do laboratório isolado."""
import json
import math
import sys


def percentile(values, p):
    return sorted(values)[math.ceil(len(values) * p / 100) - 1]


def natural(value):
    return type(value) is int and 0 <= value <= 2**31 - 1


def check(condition):
    if not condition:
        raise ValueError("amostra incompatível")


def analyze(lines):
    rows = []
    for line in lines:
        if not line.startswith("UAITATU_READ "):
            continue
        check(len(line) <= 1024 and len(rows) < 9)
        row = json.loads(line.partition(" ")[2])
        check(set(row) == {"trees", "blobs", "histories", "ms", "rest", "graph"})
        check(all(natural(row[k]) for k in ("trees", "blobs", "histories", "ms")))
        check(row["histories"] == 1 and row["ms"] > 0)
        cold = len(rows) in (0, 8)
        check(row["trees"] == int(cold) and bool(row["blobs"]) == cold)
        for name in ("rest", "graph"):
            b = row[name]
            check(set(b) == {"calls", "samples", "changed", "remaining", "limit"})
            check(natural(b["calls"]) and natural(b["samples"]) and b["samples"] <= b["calls"])
            check(b["calls"] >= (row["blobs"] + row["trees"] + 1 if name == "rest" else 2))
            check(type(b["changed"]) is bool)
            check(b["limit"] is None or (natural(b["limit"]) and b["limit"] > 0))
            if b["remaining"] is not None:
                check(not b["changed"] and b["samples"] == b["calls"] and natural(b["remaining"])
                      and b["limit"] is not None and b["remaining"] <= b["limit"])
        rows.append(row)
    check(len(rows) == 9 and rows[0]["blobs"] == rows[-1]["blobs"])
    warm = [r["ms"] for r in rows[1:-1]]
    result = {"initial_ms": rows[0]["ms"], "warm_p50_ms": percentile(warm, 50),
              "warm_p95_ms": percentile(warm, 95), "expired_ms": rows[-1]["ms"]}
    for name in ("rest", "graph"):
        budgets = [r[name] for r in rows]
        result[name] = {"first_eight_calls": sum(b["calls"] for b in budgets[:8]),
                        "total_calls": sum(b["calls"] for b in budgets),
                        "unknown_balances": sum(b["remaining"] is None for b in budgets),
                        "last_balance": budgets[-1]["remaining"]}
    return result


if __name__ == "__main__":
    try:
        print(json.dumps(analyze(sys.stdin)))
    except (TypeError, ValueError, KeyError, RecursionError):
        sys.exit("Rodada incompleta ou inconsistente. Confira o roteiro sem divulgar os logs.")
