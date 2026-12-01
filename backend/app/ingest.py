from __future__ import annotations

import collections
import csv
from datetime import datetime, timezone
from pathlib import Path

from .database import CSV_PATH, get_connection, init_db
from .scoring import compute_score, ranking_sort_key

SCORING_VERSION = 3


def ingest_csv(csv_path: Path = CSV_PATH, force: bool = False) -> int:
    init_db()
    conn = get_connection()
    try:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)"
        )
        ver_row = conn.execute(
            "SELECT value FROM meta WHERE key = 'scoring_version'"
        ).fetchone()
        current_ver = int(ver_row[0]) if ver_row else 0

        existing = conn.execute("SELECT COUNT(*) FROM docentes").fetchone()[0]
        if existing > 0 and not force and current_ver == SCORING_VERSION:
            return existing

        if not csv_path.exists():
            raise FileNotFoundError(f"Arquivo CSV não encontrado: {csv_path}")

        raw_rows: list[dict[str, str]] = []
        seen_siape: set[str] = set()
        unit_counts: collections.Counter[str] = collections.Counter()

        with csv_path.open("r", encoding="utf-8") as f:
            reader = csv.DictReader(f, delimiter=";")
            for row in reader:
                siape = (row.get("siape") or "").strip()
                if not siape or siape in seen_siape:
                    continue
                seen_siape.add(siape)
                lotacao = (row.get("lotacao") or "").strip()
                unit_counts[lotacao] += 1
                raw_rows.append(row)

        # Preservar avaliações existentes ao recalcular scores
        existing_ratings: dict[str, tuple[float, int]] = {}
        for r in conn.execute(
            "SELECT siape, nota_comunidade, total_avaliacoes FROM docentes WHERE total_avaliacoes > 0"
        ).fetchall():
            existing_ratings[r["siape"]] = (r["nota_comunidade"], r["total_avaliacoes"])

        reference_now = datetime.now(timezone.utc)
        records: list[dict] = []
        for row in raw_rows:
            siape = (row.get("siape") or "").strip()
            lotacao = (row.get("lotacao") or "").strip()
            score = compute_score(row, unit_size=unit_counts[lotacao], reference_now=reference_now)
            nota_com, total_av = existing_ratings.get(siape, (0.0, 0))
            records.append(
                {
                    "siape": siape,
                    "nome": (row.get("nome") or "").strip(),
                    "sexo": (row.get("sexo") or "").strip(),
                    "formacao": (row.get("formacao") or "").strip(),
                    "tipo_jornada_trabalho": (row.get("tipo_jornada_trabalho") or "").strip(),
                    "vinculo": (row.get("vinculo") or "").strip(),
                    "categoria": (row.get("categoria") or "").strip(),
                    "classe_funcional": (row.get("classe_funcional") or "").strip(),
                    "id_unidade_lotacao": (row.get("id_unidade_lotacao") or "").strip(),
                    "lotacao": lotacao,
                    "admissao": score["admissao_iso"],
                    "anos_ufrn": score["anos_ufrn"],
                    "nota_objetiva": score["nota_objetiva"],
                    "pts_titulacao": score["pts_titulacao"],
                    "pts_classe": score["pts_classe"],
                    "pts_regime": score["pts_regime"],
                    "pts_vinculo": score["pts_vinculo"],
                    "pts_experiencia": score["pts_experiencia"],
                    "nota_comunidade": nota_com,
                    "total_avaliacoes": total_av,
                }
            )

        records.sort(key=ranking_sort_key)

        conn.execute("DELETE FROM docentes")

        ranked_records = [
            (
                rec["siape"],
                rec["nome"],
                rec["sexo"],
                rec["formacao"],
                rec["tipo_jornada_trabalho"],
                rec["vinculo"],
                rec["categoria"],
                rec["classe_funcional"],
                rec["id_unidade_lotacao"],
                rec["lotacao"],
                rec["admissao"],
                rec["anos_ufrn"],
                rec["nota_objetiva"],
                rec["pts_titulacao"],
                rec["pts_classe"],
                rec["pts_regime"],
                rec["pts_vinculo"],
                rec["pts_experiencia"],
                rec["nota_comunidade"],
                rec["total_avaliacoes"],
                idx + 1,
            )
            for idx, rec in enumerate(records)
        ]

        conn.executemany(
            """
            INSERT OR REPLACE INTO docentes (
                siape, nome, sexo, formacao, tipo_jornada_trabalho,
                vinculo, categoria, classe_funcional, id_unidade_lotacao,
                lotacao, admissao, anos_ufrn, nota_objetiva,
                pts_titulacao, pts_classe, pts_regime, pts_vinculo, pts_experiencia,
                nota_comunidade, total_avaliacoes, rank_geral
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ranked_records,
        )
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('scoring_version', ?)",
            (str(SCORING_VERSION),),
        )
        conn.commit()
        return len(ranked_records)
    finally:
        conn.close()


if __name__ == "__main__":
    count = ingest_csv(force=True)
    print(f"Ingestão concluída: {count} docentes carregados (v{SCORING_VERSION}).")
