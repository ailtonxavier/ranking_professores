from __future__ import annotations

import os
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("DATA_DIR", str(BASE_DIR / "data")))
DB_PATH = DATA_DIR / "ranking.db"

_env_csv = os.getenv("CSV_PATH")
if _env_csv:
    CSV_PATH = Path(_env_csv)
elif (BASE_DIR / "docentes.csv").exists():
    CSV_PATH = BASE_DIR / "docentes.csv"
else:
    CSV_PATH = BASE_DIR.parent / "docentes.csv"


def get_connection() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS docentes (
                siape TEXT PRIMARY KEY,
                nome TEXT NOT NULL,
                sexo TEXT NOT NULL,
                formacao TEXT NOT NULL,
                tipo_jornada_trabalho TEXT NOT NULL,
                vinculo TEXT NOT NULL,
                categoria TEXT NOT NULL,
                classe_funcional TEXT NOT NULL,
                id_unidade_lotacao TEXT NOT NULL,
                lotacao TEXT NOT NULL,
                admissao TEXT NOT NULL,
                anos_ufrn REAL NOT NULL,
                nota_objetiva REAL NOT NULL,
                pts_titulacao REAL NOT NULL,
                pts_classe REAL NOT NULL,
                pts_regime REAL NOT NULL,
                pts_vinculo REAL NOT NULL,
                pts_experiencia REAL NOT NULL,
                nota_comunidade REAL NOT NULL DEFAULT 0.0,
                total_avaliacoes INTEGER NOT NULL DEFAULT 0,
                rank_geral INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS avaliacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                siape TEXT NOT NULL,
                autor TEXT NOT NULL DEFAULT 'Estudante UFRN',
                didatica INTEGER NOT NULL CHECK(didatica BETWEEN 1 AND 5),
                pontualidade INTEGER NOT NULL CHECK(pontualidade BETWEEN 1 AND 5),
                acessibilidade INTEGER NOT NULL CHECK(acessibilidade BETWEEN 1 AND 5),
                clareza INTEGER NOT NULL CHECK(clareza BETWEEN 1 AND 5),
                comentario TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (siape) REFERENCES docentes(siape) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_docentes_nota ON docentes(nota_objetiva DESC);
            CREATE INDEX IF NOT EXISTS idx_docentes_ranking ON docentes(nota_objetiva DESC, anos_ufrn DESC, admissao ASC, nome ASC);
            CREATE INDEX IF NOT EXISTS idx_docentes_rank_geral ON docentes(rank_geral ASC);
            CREATE INDEX IF NOT EXISTS idx_docentes_lotacao ON docentes(lotacao);
            CREATE INDEX IF NOT EXISTS idx_docentes_formacao ON docentes(formacao);
            CREATE INDEX IF NOT EXISTS idx_docentes_classe ON docentes(classe_funcional);
            CREATE INDEX IF NOT EXISTS idx_docentes_jornada ON docentes(tipo_jornada_trabalho);
            CREATE INDEX IF NOT EXISTS idx_docentes_nome ON docentes(nome);
            CREATE INDEX IF NOT EXISTS idx_avaliacoes_siape ON avaliacoes(siape);
            """
        )
        conn.commit()
    finally:
        conn.close()
