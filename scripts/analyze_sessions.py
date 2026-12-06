#!/usr/bin/env python3
"""
NeuroSound — análise pareada de sessões exportadas em CSV.

Compara a condição ativa com a sham dentro de cada participante.

Uso:
    python scripts/analyze_sessions.py sessoes.csv
    python scripts/analyze_sessions.py sessoes.csv --metric accuracyPct
    python scripts/analyze_sessions.py sessoes.csv --metric reactionMs --lower-is-better
    python scripts/analyze_sessions.py sessoes.csv --metric focus --boot 20000

Sem dependências: apenas a biblioteca padrão (Python 3.8+).
"""

from __future__ import annotations

import argparse
import csv
import math
import random
import statistics as st
import sys
from collections import defaultdict

# Windows consoles often default to cp1252, which cannot encode Δ. Reconfigure
# stdout/stderr so the script never dies on a print statement.
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors="replace")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Análise pareada ativa × sham do NeuroSound.")
    parser.add_argument("csv", help="CSV exportado pelo NeuroSound")
    parser.add_argument(
        "--metric",
        default="accuracyPct",
        help="coluna numérica: accuracyPct, reactionMs, focus, calm, alert (padrão: accuracyPct)",
    )
    parser.add_argument("--boot", type=int, default=10000, help="reamostragens bootstrap (padrão: 10000)")
    parser.add_argument("--seed", type=int, default=42, help="semente do bootstrap")
    parser.add_argument(
        "--lower-is-better",
        action="store_true",
        help="inverte o sinal (para tempo de reação: menor é melhor)",
    )
    args = parser.parse_args()
    if args.boot < 1:
        parser.error("--boot deve ser um inteiro >= 1")
    return args


def to_float(value: object) -> float | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    try:
        number = float(text)
    except ValueError:
        return None
    # CSV exports can contain nan/inf; treat them as missing, not as data.
    return number if math.isfinite(number) else None


def as_bool(value: object) -> bool:
    return str(value or "").strip().lower() in ("1", "true", "yes", "sim")


def load_rows(path: str) -> list[dict[str, str]]:
    with open(path, newline="", encoding="utf-8-sig") as handle:
        return list(csv.DictReader(handle))


def bootstrap_ci(values: list[float], boot: int, rng: random.Random) -> tuple[float, float]:
    n = len(values)
    if n < 2 or boot < 1:
        return (float("nan"), float("nan"))
    means = [st.fmean(values[rng.randrange(n)] for _ in range(n)) for _ in range(boot)]
    means.sort()
    lo = means[int(0.025 * boot)]
    hi = means[min(boot - 1, int(0.975 * boot))]
    return (lo, hi)


def paired_p(diffs: list[float]) -> float:
    n = len(diffs)
    if n < 2:
        return float("nan")
    mean = st.fmean(diffs)
    sd = st.stdev(diffs)
    if sd == 0:
        return 0.0 if mean != 0 else 1.0
    t = mean / (sd / math.sqrt(n))
    # Two-sided p via normal approximation; fine for n >= 20, indicative below.
    return math.erfc(abs(t) / math.sqrt(2))


def verdict(dz: float, dz_ci: tuple[float, float]) -> str:
    if math.isnan(dz):
        return "sem dados suficientes"
    lo, hi = dz_ci
    if lo > 0.2:
        return "efeito positivo consistente (IC95% inteiro acima de +0,2)"
    if hi < -0.2:
        return "efeito negativo consistente (IC95% inteiro abaixo de -0,2)"
    if lo >= -0.2 and hi <= 0.2:
        return "equivalencia pratica (IC95% inteiro dentro de +/-0,2)"
    return "inconclusivo (IC95% cruza 0 e/ou o limite de +/-0,2)"


def num(value: float, signed: bool = True) -> str:
    if math.isnan(value):
        return "n/a"
    return f"{value:+.3f}" if signed else f"{value:.4f}"


def blinding_summary(rows: list[dict[str, str]]) -> dict[str, dict[str, int]]:
    """Count correct/incorrect/unsure guesses per condition (blind sessions only)."""
    summary = {
        condition: {"correct": 0, "incorrect": 0, "unsure": 0, "missing": 0}
        for condition in ("active", "sham")
    }
    for row in rows:
        if not as_bool(row.get("blind")):
            continue
        condition = (row.get("condition") or "").strip()
        if condition not in summary:
            continue
        guess = (row.get("guess") or "").strip()
        if guess == "unsure":
            summary[condition]["unsure"] += 1
        elif guess not in ("active", "sham"):
            summary[condition]["missing"] += 1
        elif guess == condition:
            summary[condition]["correct"] += 1
        else:
            summary[condition]["incorrect"] += 1
    return summary


def print_blinding(rows: list[dict[str, str]]) -> None:
    print("Cegamento (indice de Bang):")
    if not rows or "guess" not in rows[0]:
        print("  coluna 'guess' ausente neste CSV (formato antigo).")
        return
    summary = blinding_summary(rows)
    total = sum(
        counts["correct"] + counts["incorrect"] + counts["unsure"]
        for counts in summary.values()
    )
    if total == 0:
        print("  nenhuma sessao cega com palpite registrado.")
        return
    for condition in ("active", "sham"):
        counts = summary[condition]
        n = counts["correct"] + counts["incorrect"] + counts["unsure"]
        if n == 0:
            continue
        # Bang et al. (2004): (correct - incorrect) / responses, unsure = 0.
        bi = (counts["correct"] - counts["incorrect"]) / n
        print(
            f"  {condition:<7} BI = {bi:+.2f}  "
            f"(n={n}; {counts['correct']} corretos, "
            f"{counts['incorrect']} errados, {counts['unsure']} nao sei)"
        )
        decided = counts["correct"] + counts["incorrect"]
        if decided:
            print(f"          acertos entre decididos: {counts['correct'] / decided:.0%}")
    print("  BI = (corretos - errados) / respostas; 0 = cegamento perfeito; +/-1 = extremo.")
    print("  n pequeno: trate como descritivo.")


def main() -> int:
    args = parse_args()
    rows = load_rows(args.csv)

    grouped: dict[str, dict[str, list[float]]] = defaultdict(lambda: {"active": [], "sham": []})
    skipped = 0
    for row in rows:
        condition = (row.get("condition") or "").strip()
        if condition not in ("active", "sham"):
            skipped += 1
            continue
        value = to_float(row.get(args.metric))
        if value is None:
            skipped += 1
            continue
        participant = (row.get("participant") or "").strip()
        if not participant:
            participant = f"__sessao_{row.get('id') or '?'}"
        grouped[participant][condition].append(value)

    paired: list[tuple[str, float, float, float]] = []
    for participant, conditions in sorted(grouped.items()):
        if conditions["active"] and conditions["sham"]:
            active = st.fmean(conditions["active"])
            sham = st.fmean(conditions["sham"])
            delta = active - sham
            if args.lower_is_better:
                delta = -delta
            paired.append((participant, active, sham, delta))

    if not paired:
        print(f"Metrica: {args.metric}")
        print("Nenhum participante tem as duas condicoes com essa metrica preenchida.")
        print()
        print("O que conferir:")
        print("  1. A coluna 'participant' está preenchida (ex.: P01)?")
        print("  2. Cada participante tem ao menos uma sessão 'active' e uma 'sham'?")
        print("  3. A coluna da métrica está preenchida (ex.: accuracyPct)?")
        print("  4. O modo cego estava ligado? Sem ele não há sorteio de condição.")
        if skipped:
            print(f"\n({skipped} linha(s) ignorada(s) por condição ou métrica ausente.)")
        print()
        print_blinding(rows)
        return 1

    diffs = [item[3] for item in paired]
    n = len(diffs)
    rng = random.Random(args.seed)

    mean_diff = st.fmean(diffs)
    ci = bootstrap_ci(diffs, args.boot, rng)
    sd = st.stdev(diffs) if n > 1 else float("nan")
    dz = mean_diff / sd if sd and sd > 0 else float("nan")
    p_value = paired_p(diffs)

    if n > 1 and sd and sd > 0:
        # Express the bootstrap CI of the mean difference in SD units. This is
        # far more stable than bootstrapping the ratio itself, which explodes
        # when a resample happens to have a tiny SD.
        dz_ci = (ci[0] / sd, ci[1] / sd)
    else:
        dz_ci = (float("nan"), float("nan"))

    direction = "ativa - sham (invertido: menor e melhor)" if args.lower_is_better else "ativa - sham"

    print(f"Metrica: {args.metric}   |   delta = {direction}")
    print(f"Participantes pareados: {n}")
    if skipped:
        print(f"Linhas ignoradas: {skipped}")
    print()

    header = f"{'Participante':<14} {'ativa':>10} {'sham':>10} {'delta':>10}"
    print(header)
    print("-" * len(header))
    for participant, active, sham, delta in paired:
        print(f"{participant:<14} {active:>10.3f} {sham:>10.3f} {delta:>+10.3f}")

    print()
    pilot = n < 20
    suffix = " (exploratorio)" if pilot else ""
    print(f"delta medio:  {num(mean_diff)}   IC95%{suffix} [{num(ci[0])}, {num(ci[1])}]")
    print(f"d_z:          {num(dz)}   IC95%{suffix} [{num(dz_ci[0])}, {num(dz_ci[1])}]")
    if pilot:
        print("Piloto (n < 20): descritivo, sem inferência.")
        print("Veredito:     não aplicável (n < 20)")
    else:
        print(f"p (aprox.):   {num(p_value, signed=False)}   (bilateral, aproximacao normal)")
        print(f"Veredito:     {verdict(dz, dz_ci)}")
    print()

    if pilot:
        print(f"AVISO: n = {n}. Abaixo de ~20 o IC e largo demais para decidir qualquer coisa.")
        print("       Trate como piloto, nao como evidencia.")
    if n < 88:
        print("Nota: o protocolo estima n ~ 88 para detectar d_z = 0,3 com 80% de poder.")

    print()
    print("Lembrete: d_z e o efeito padronizado dentro do participante.")
    print("IC cruzando 0 nao prova ausencia de efeito; IC dentro de +/-0,2 sugere equivalencia pratica.")
    print()
    print_blinding(rows)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
