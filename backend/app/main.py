from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .database import get_connection, init_db
from .ingest import ingest_csv
from .scoring import build_breakdown_from_record


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    ingest_csv(force=False)
    yield


app = FastAPI(
    title="Ranking dos Docentes UFRN API",
    description="API de transparência e ranqueamento acadêmico dos professores da UFRN",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AvaliacaoIn(BaseModel):
    autor: str = Field(default="Estudante UFRN", max_length=60)
    didatica: int = Field(ge=1, le=5)
    pontualidade: int = Field(ge=1, le=5)
    acessibilidade: int = Field(ge=1, le=5)
    clareza: int = Field(ge=1, le=5)
    comentario: str = Field(default="", max_length=600)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/stats")
def get_stats():
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_docentes,
                COUNT(DISTINCT lotacao) AS total_unidades,
                ROUND(AVG(nota_objetiva), 1) AS media_geral,
                ROUND(MAX(nota_objetiva), 1) AS maior_nota,
                ROUND(MIN(nota_objetiva), 1) AS menor_nota,
                ROUND(AVG(anos_ufrn), 1) AS media_anos_ufrn,
                SUM(CASE WHEN formacao IN ('DOUTORADO', 'PÓS-DOUTORADO') THEN 1 ELSE 0 END) AS total_doutores,
                SUM(CASE WHEN tipo_jornada_trabalho = 'Dedicação exclusiva' THEN 1 ELSE 0 END) AS total_de,
                SUM(CASE WHEN classe_funcional IN ('Classe D - Titular', 'Titular', 'U') THEN 1 ELSE 0 END) AS total_titulares,
                SUM(CASE WHEN nota_objetiva >= 900 THEN 1 ELSE 0 END) AS faixa_excelencia,
                SUM(CASE WHEN nota_objetiva >= 800 AND nota_objetiva < 900 THEN 1 ELSE 0 END) AS faixa_alta,
                SUM(CASE WHEN nota_objetiva >= 700 AND nota_objetiva < 800 THEN 1 ELSE 0 END) AS faixa_consolidada,
                SUM(CASE WHEN nota_objetiva < 700 THEN 1 ELSE 0 END) AS faixa_inicial,
                SUM(total_avaliacoes) AS total_avaliacoes
            FROM docentes
            """
        ).fetchone()

        por_formacao = [
            dict(r)
            for r in conn.execute(
                """
                SELECT formacao AS label, COUNT(*) AS total
                FROM docentes
                GROUP BY formacao
                ORDER BY total DESC
                """
            ).fetchall()
        ]

        por_classe = [
            dict(r)
            for r in conn.execute(
                """
                SELECT classe_funcional AS label, COUNT(*) AS total
                FROM docentes
                GROUP BY classe_funcional
                ORDER BY total DESC
                """
            ).fetchall()
        ]

        top_unidades = [
            dict(r)
            for r in conn.execute(
                """
                SELECT
                    lotacao,
                    COUNT(*) AS total_docentes,
                    ROUND(AVG(nota_objetiva), 1) AS media_nota
                FROM docentes
                GROUP BY lotacao
                HAVING COUNT(*) >= 10
                ORDER BY media_nota DESC, AVG(anos_ufrn) DESC, total_docentes DESC, lotacao ASC
                LIMIT 6
                """
            ).fetchall()
        ]

        total = row["total_docentes"] or 1
        return {
            "total_docentes": row["total_docentes"],
            "total_unidades": row["total_unidades"],
            "media_geral": row["media_geral"] or 0.0,
            "maior_nota": row["maior_nota"] or 0.0,
            "menor_nota": row["menor_nota"] or 0.0,
            "media_anos_ufrn": row["media_anos_ufrn"] or 0.0,
            "total_doutores": row["total_doutores"] or 0,
            "total_de": row["total_de"] or 0,
            "total_titulares": row["total_titulares"] or 0,
            "pct_doutores": round((row["total_doutores"] or 0) * 100.0 / total, 1),
            "pct_dedicacao_exclusiva": round((row["total_de"] or 0) * 100.0 / total, 1),
            "pct_titulares": round((row["total_titulares"] or 0) * 100.0 / total, 1),
            "distribuicao_faixas": [
                {"faixa": "Excelência (900+)", "total": row["faixa_excelencia"] or 0, "cor": "emerald"},
                {"faixa": "Muito Alto (800–899)", "total": row["faixa_alta"] or 0, "cor": "sky"},
                {"faixa": "Consolidado (700–799)", "total": row["faixa_consolidada"] or 0, "cor": "amber"},
                {"faixa": "Em Progressão (<700)", "total": row["faixa_inicial"] or 0, "cor": "slate"},
            ],
            "total_avaliacoes": row["total_avaliacoes"] or 0,
            "por_formacao": por_formacao,
            "por_classe": por_classe,
            "top_unidades": top_unidades,
        }
    finally:
        conn.close()


@app.get("/api/docentes/filters")
def get_filters():
    conn = get_connection()
    try:
        def fetch_distinct(col: str):
            rows = conn.execute(
                f"SELECT {col} AS value, COUNT(*) AS count FROM docentes GROUP BY {col} ORDER BY count DESC, value ASC"
            ).fetchall()
            return [dict(r) for r in rows]

        return {
            "lotacoes": fetch_distinct("lotacao"),
            "formacoes": fetch_distinct("formacao"),
            "jornadas": fetch_distinct("tipo_jornada_trabalho"),
            "classes": fetch_distinct("classe_funcional"),
            "vinculos": fetch_distinct("vinculo"),
        }
    finally:
        conn.close()


@app.get("/api/docentes")
def list_docentes(
    q: str = Query(default="", description="Busca por nome, SIAPE ou lotação"),
    lotacao: str = Query(default=""),
    formacao: str = Query(default=""),
    jornada: str = Query(default=""),
    classe: str = Query(default=""),
    vinculo: str = Query(default=""),
    sexo: str = Query(default=""),
    sort_by: Literal["nota_objetiva", "anos_ufrn", "nome", "nota_comunidade"] = "nota_objetiva",
    order: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=3000),
):
    conn = get_connection()
    try:
        where_clauses: list[str] = []
        params: list[str | int] = []

        if q.strip():
            term = f"%{q.strip()}%"
            where_clauses.append("(nome LIKE ? OR siape LIKE ? OR lotacao LIKE ?)")
            params.extend([term, term, term])
        if lotacao:
            where_clauses.append("lotacao = ?")
            params.append(lotacao)
        if formacao:
            where_clauses.append("formacao = ?")
            params.append(formacao)
        if jornada:
            where_clauses.append("tipo_jornada_trabalho = ?")
            params.append(jornada)
        if classe:
            where_clauses.append("classe_funcional = ?")
            params.append(classe)
        if vinculo:
            where_clauses.append("vinculo = ?")
            params.append(vinculo)
        if sexo:
            where_clauses.append("sexo = ?")
            params.append(sexo)

        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        total = conn.execute(
            f"SELECT COUNT(*) FROM docentes {where_sql}", params
        ).fetchone()[0]

        sort_dir = "ASC" if order == "asc" else "DESC"
        if sort_by == "nota_objetiva":
            order_sql = (
                f"ORDER BY nota_objetiva {sort_dir}, anos_ufrn DESC, admissao ASC, nome ASC, siape ASC"
            )
        elif sort_by == "anos_ufrn":
            admissao_dir = "DESC" if order == "asc" else "ASC"
            order_sql = (
                f"ORDER BY anos_ufrn {sort_dir}, admissao {admissao_dir}, nota_objetiva DESC, nome ASC, siape ASC"
            )
        elif sort_by == "nota_comunidade":
            order_sql = (
                f"ORDER BY nota_comunidade {sort_dir}, total_avaliacoes DESC, nota_objetiva DESC, anos_ufrn DESC, admissao ASC, nome ASC, siape ASC"
            )
        else:
            order_sql = f"ORDER BY nome {sort_dir}, anos_ufrn DESC, admissao ASC, siape ASC"
        offset = (page - 1) * limit

        rows = conn.execute(
            f"""
            SELECT
                siape, nome, sexo, formacao, tipo_jornada_trabalho,
                vinculo, categoria, classe_funcional, id_unidade_lotacao,
                lotacao, admissao, anos_ufrn, nota_objetiva,
                pts_titulacao, pts_classe, pts_regime, pts_vinculo, pts_experiencia,
                nota_comunidade, total_avaliacoes, rank_geral
            FROM docentes
            {where_sql}
            {order_sql}
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()

        pages = max(1, (total + limit - 1) // limit)
        return {
            "items": [dict(r) for r in rows],
            "total": total,
            "page": page,
            "limit": limit,
            "pages": pages,
        }
    finally:
        conn.close()


@app.get("/api/docentes/{siape}")
def get_docente(siape: str):
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM docentes WHERE siape = ?", (siape.strip(),)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Docente não encontrado")

        doc = dict(row)

        lot_stats = conn.execute(
            """
            SELECT
                COUNT(*) AS total_na_lotacao,
                ROUND(AVG(nota_objetiva), 1) AS media_lotacao
            FROM docentes
            WHERE lotacao = ?
            """,
            (doc["lotacao"],),
        ).fetchone()

        doc["score_breakdown"] = build_breakdown_from_record(
            doc, unit_size=lot_stats["total_na_lotacao"]
        )

        rank_lotacao = conn.execute(
            """
            SELECT COUNT(*) + 1 AS pos
            FROM docentes
            WHERE lotacao = ? AND (
                nota_objetiva > ?
                OR (nota_objetiva = ? AND (
                    anos_ufrn > ?
                    OR (anos_ufrn = ? AND (
                        admissao < ?
                        OR (admissao = ? AND (
                            nome < ?
                            OR (nome = ? AND siape < ?)
                        ))
                    ))
                ))
            )
            """,
            (
                doc["lotacao"],
                doc["nota_objetiva"],
                doc["nota_objetiva"],
                doc["anos_ufrn"],
                doc["anos_ufrn"],
                doc["admissao"],
                doc["admissao"],
                doc["nome"],
                doc["nome"],
                doc["siape"],
            ),
        ).fetchone()[0]

        avaliacoes = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, autor, didatica, pontualidade, acessibilidade, clareza, comentario, created_at
                FROM avaliacoes
                WHERE siape = ?
                ORDER BY id DESC
                LIMIT 30
                """,
                (siape.strip(),),
            ).fetchall()
        ]

        medias_comunidade = conn.execute(
            """
            SELECT
                ROUND(AVG(didatica), 2) AS didatica,
                ROUND(AVG(pontualidade), 2) AS pontualidade,
                ROUND(AVG(acessibilidade), 2) AS acessibilidade,
                ROUND(AVG(clareza), 2) AS clareza
            FROM avaliacoes
            WHERE siape = ?
            """,
            (siape.strip(),),
        ).fetchone()

        doc["lotacao_stats"] = {
            "rank_lotacao": rank_lotacao,
            "total_na_lotacao": lot_stats["total_na_lotacao"],
            "media_lotacao": lot_stats["media_lotacao"],
        }
        doc["avaliacoes"] = avaliacoes
        doc["medias_comunidade"] = dict(medias_comunidade) if avaliacoes else None
        return doc
    finally:
        conn.close()


@app.post("/api/docentes/{siape}/avaliacoes", status_code=201)
def create_avaliacao(siape: str, payload: AvaliacaoIn):
    conn = get_connection()
    try:
        exists = conn.execute(
            "SELECT siape FROM docentes WHERE siape = ?", (siape.strip(),)
        ).fetchone()
        if not exists:
            raise HTTPException(status_code=404, detail="Docente não encontrado")

        now_iso = datetime.now(timezone.utc).isoformat()
        autor = payload.autor.strip() or "Estudante UFRN"
        comentario = payload.comentario.strip()

        conn.execute(
            """
            INSERT INTO avaliacoes (siape, autor, didatica, pontualidade, acessibilidade, clareza, comentario, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                siape.strip(),
                autor,
                payload.didatica,
                payload.pontualidade,
                payload.acessibilidade,
                payload.clareza,
                comentario,
                now_iso,
            ),
        )

        agg = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                ROUND(AVG((didatica + pontualidade + acessibilidade + clareza) / 4.0), 2) AS media
            FROM avaliacoes
            WHERE siape = ?
            """,
            (siape.strip(),),
        ).fetchone()

        conn.execute(
            """
            UPDATE docentes
            SET nota_comunidade = ?, total_avaliacoes = ?
            WHERE siape = ?
            """,
            (agg["media"] or 0.0, agg["total"] or 0, siape.strip()),
        )
        conn.commit()

        return {
            "ok": True,
            "nota_comunidade": agg["media"] or 0.0,
            "total_avaliacoes": agg["total"] or 0,
        }
    finally:
        conn.close()


@app.get("/api/unidades")
def list_unidades(
    q: str = Query(default=""),
    min_docentes: int = Query(default=1, ge=1),
):
    conn = get_connection()
    try:
        where_q = "WHERE lotacao LIKE ?" if q.strip() else ""
        params: list[str | int] = [f"%{q.strip()}%"] if q.strip() else []
        params.append(min_docentes)

        rows = conn.execute(
            f"""
            SELECT
                lotacao,
                COUNT(*) AS total_docentes,
                ROUND(AVG(nota_objetiva), 1) AS media_nota,
                ROUND(MAX(nota_objetiva), 1) AS maior_nota,
                ROUND(MIN(nota_objetiva), 1) AS menor_nota,
                ROUND(AVG(anos_ufrn), 1) AS media_anos,
                ROUND(SUM(CASE WHEN formacao IN ('DOUTORADO', 'PÓS-DOUTORADO') THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS pct_doutores,
                ROUND(SUM(CASE WHEN tipo_jornada_trabalho = 'Dedicação exclusiva' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS pct_de,
                SUM(CASE WHEN classe_funcional IN ('Classe D - Titular', 'Titular', 'U') THEN 1 ELSE 0 END) AS total_titulares
            FROM docentes
            {where_q}
            GROUP BY lotacao
            HAVING COUNT(*) >= ?
            ORDER BY media_nota DESC, AVG(anos_ufrn) DESC, total_docentes DESC, lotacao ASC
            """,
            params,
        ).fetchall()
        return {"items": [dict(r) for r in rows], "total": len(rows)}
    finally:
        conn.close()
