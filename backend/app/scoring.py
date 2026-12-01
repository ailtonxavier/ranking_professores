from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any

TITULACAO_POINTS: dict[str, tuple[float, str]] = {
    "PÓS-DOUTORADO": (250.0, "Pós-Doutorado registrado (pontuação máxima)"),
    "DOUTORADO": (245.0, "Doutorado completo"),
    "MESTRADO": (175.0, "Mestrado completo"),
    "ESPECIALIZAÇÃO": (115.0, "Especialização lato sensu"),
    "GRADUAÇÃO": (70.0, "Graduação"),
    "DESCONHECIDA": (30.0, "Titulação não informada nos dados abertos"),
}

CLASSE_POINTS: dict[str, tuple[float, int, str]] = {
    "Classe D - Titular": (250.0, 4, "Classe D — Professor Titular (topo da carreira)"),
    "Titular": (250.0, 4, "Professor Titular EBTT (topo da carreira)"),
    "U": (250.0, 4, "Professor Titular-Livre"),
    "Classe C - Associado": (205.0, 3, "Classe C — Professor Associado"),
    "Classe C": (205.0, 3, "Classe C (EBTT)"),
    "Classe B - Adjunto": (160.0, 2, "Classe B — Professor Adjunto"),
    "Classe B": (160.0, 2, "Classe B (EBTT)"),
    "Classe A - Assistente": (115.0, 1, "Classe A — Professor Assistente"),
    "Classe A": (115.0, 1, "Classe A (EBTT)"),
    "Não Informada": (65.0, 1, "Classe funcional não informada"),
}

REGIME_POINTS: dict[str, tuple[float, str]] = {
    "Dedicação exclusiva": (200.0, "Dedicação Exclusiva (40h DE — ensino, pesquisa e extensão)"),
    "40 horas semanais": (140.0, "Jornada integral de 40 horas semanais"),
    "20 horas semanais": (80.0, "Jornada parcial de 20 horas semanais"),
}

VINCULO_POINTS: dict[str, tuple[float, str]] = {
    "Ativo Permanente": (75.0, "Quadro permanente efetivo da UFRN"),
    "Colaborador PCCTAE e Magistério Federal": (60.0, "Colaborador do Magistério Federal"),
    "Cedido": (55.0, "Servidor efetivo cedido"),
    "Exercicio provisorio": (55.0, "Exercício provisório"),
    "Excedente de lotação": (55.0, "Excedente de lotação"),
    "Professor Visitante": (55.0, "Professor Visitante"),
    "Professor Substituto": (40.0, "Professor Substituto"),
    "Professor Temporario": (40.0, "Professor Temporário"),
    "Contrato Temporário": (40.0, "Contrato Temporário"),
    "Celetista": (45.0, "Vínculo Celetista"),
}


def parse_admissao(admissao_raw: str, reference_now: datetime | None = None) -> tuple[str, float]:
    clean = admissao_raw.strip()
    date_part = clean.split(" ")[0] if clean else ""
    try:
        dt = datetime.strptime(date_part, "%Y/%m/%d").replace(tzinfo=timezone.utc)
        now = reference_now or datetime.now(timezone.utc)
        years = max(0.05, (now - dt).days / 365.25)
        return dt.strftime("%Y-%m-%d"), round(years, 2)
    except ValueError:
        return date_part or "2020-01-01", 1.0


def compute_experience_and_progression(anos_ufrn: float, classe_nivel: int, pts_titulacao: float) -> float:
    """
    Calcula até 200 pontos combinando:
    1) Senioridade acumulada (até 135 pts) em curva logarítmica contínua até 45 anos
    2) Velocidade/Eficiência de progressão funcional (até 65 pts)
    """
    capped_years = min(max(anos_ufrn, 0.1), 45.0)
    senioridade = 135.0 * (math.log1p(capped_years) / math.log1p(45.0))

    # Tempo esperado para atingir cada nível da carreira (em anos)
    expected_years = {4: 18.0, 3: 11.0, 2: 5.0, 1: 1.5}.get(classe_nivel, 5.0)
    ratio = expected_years / max(anos_ufrn, expected_years * 0.55)
    progressao_base = {4: 65.0, 3: 52.0, 2: 38.0, 1: 24.0}.get(classe_nivel, 20.0)
    progressao = min(65.0, progressao_base * (0.72 + 0.28 * min(1.35, ratio)))

    # Pequeno ajuste fino contínuo baseado na titulação + senioridade exata
    fine_tune = min(3.0, (pts_titulacao / 250.0) * 1.5 + (capped_years % 1.0) * 0.5)
    return round(min(200.0, senioridade + progressao + fine_tune * 0.1), 2)


def compute_score(
    row: dict[str, str],
    unit_size: int = 20,
    reference_now: datetime | None = None,
) -> dict[str, Any]:
    formacao = row.get("formacao", "").strip()
    classe = row.get("classe_funcional", "").strip()
    jornada = row.get("tipo_jornada_trabalho", "").strip()
    vinculo = row.get("vinculo", "").strip()
    admissao_iso, anos_ufrn = parse_admissao(row.get("admissao", ""), reference_now=reference_now)

    pts_titulacao, _ = TITULACAO_POINTS.get(formacao, (30.0, f"Titulação: {formacao or 'N/A'}"))
    pts_classe, classe_nivel, _ = CLASSE_POINTS.get(classe, (65.0, 1, f"Classe: {classe or 'N/A'}"))
    pts_regime, _ = REGIME_POINTS.get(jornada, (80.0, f"Regime: {jornada or 'N/A'}"))
    pts_vinculo_base, _ = VINCULO_POINTS.get(vinculo, (40.0, f"Vínculo: {vinculo or 'N/A'}"))

    # Bônus institucional de inserção e consolidação na unidade (até 25 pts -> total vínculo até 100 pts)
    qual_ratio = (pts_titulacao + pts_classe + pts_regime) / 700.0
    unit_factor = min(1.0, math.log1p(max(1, unit_size)) / math.log1p(120.0))
    pts_vinculo = round(min(100.0, pts_vinculo_base + 25.0 * (0.65 * qual_ratio + 0.35 * unit_factor)), 2)

    pts_experiencia = compute_experience_and_progression(anos_ufrn, classe_nivel, pts_titulacao)

    nota_objetiva = round(
        pts_titulacao + pts_classe + pts_regime + pts_vinculo + pts_experiencia,
        2,
    )

    return {
        "admissao_iso": admissao_iso,
        "anos_ufrn": anos_ufrn,
        "pts_titulacao": round(pts_titulacao, 2),
        "pts_classe": round(pts_classe, 2),
        "pts_regime": round(pts_regime, 2),
        "pts_vinculo": pts_vinculo,
        "pts_experiencia": pts_experiencia,
        "nota_objetiva": nota_objetiva,
    }


def build_breakdown_from_record(
    record: dict[str, Any],
    unit_size: int | None = None,
) -> list[dict[str, Any]]:
    formacao = record["formacao"]
    classe = record["classe_funcional"]
    jornada = record["tipo_jornada_trabalho"]
    vinculo = record["vinculo"]
    anos_ufrn = float(record["anos_ufrn"])
    admissao = record["admissao"]

    _, reason_tit = TITULACAO_POINTS.get(formacao, (30.0, f"Titulação: {formacao}"))
    _, _, reason_classe = CLASSE_POINTS.get(classe, (65.0, 1, f"Classe: {classe}"))
    _, reason_regime = REGIME_POINTS.get(jornada, (80.0, f"Regime: {jornada}"))
    pts_vinculo_base, reason_vinculo = VINCULO_POINTS.get(
        vinculo, (40.0, f"Vínculo: {vinculo}")
    )

    pts_vinculo = round(float(record["pts_vinculo"]), 2)
    bonus_vinculo = round(max(0.0, pts_vinculo - pts_vinculo_base), 2)
    if unit_size is not None:
        unit_desc = f"qualificação + porte da unidade ({unit_size} docentes)"
    else:
        unit_desc = "qualificação + porte da unidade"

    if anos_ufrn >= 45.0:
        exp_desc = (
            f"Senioridade no teto de 45 anos (admissão em {admissao}) + taxa de progressão na carreira"
        )
    else:
        exp_desc = (
            f"Senioridade acumulada desde {admissao} (curva com teto de 45 anos) + taxa de progressão na carreira"
        )

    return [
        {
            "criterio": "Titulação Acadêmica",
            "pontos": round(float(record["pts_titulacao"]), 2),
            "maximo": 250.0,
            "valor": formacao,
            "descricao": reason_tit,
        },
        {
            "criterio": "Carreira & Classe Funcional",
            "pontos": round(float(record["pts_classe"]), 2),
            "maximo": 250.0,
            "valor": classe,
            "descricao": reason_classe,
        },
        {
            "criterio": "Regime de Dedicação",
            "pontos": round(float(record["pts_regime"]), 2),
            "maximo": 200.0,
            "valor": jornada,
            "descricao": reason_regime,
        },
        {
            "criterio": "Trajetória & Progressão na UFRN",
            "pontos": round(float(record["pts_experiencia"]), 2),
            "maximo": 200.0,
            "valor": f"{anos_ufrn:.2f} anos",
            "descricao": exp_desc,
        },
        {
            "criterio": "Vínculo & Inserção Institucional",
            "pontos": pts_vinculo,
            "maximo": 100.0,
            "valor": vinculo,
            "descricao": f"{reason_vinculo}: {pts_vinculo_base:.0f} pts base + {bonus_vinculo:.2f} pts de bônus ({unit_desc})",
        },
    ]


def ranking_sort_key(record: dict[str, Any]) -> tuple[float, float, str, str, str]:
    """
    Chave canônica de ordenação do ranking geral:
    1) Maior nota objetiva
    2) Desempate por maior tempo de UFRN (anos_ufrn decrescente e, em caso de empate
       no arredondamento, admissao crescente — data de ingresso mais antiga)
    3) Ordem alfabética por nome e matrícula SIAPE
    """
    return (
        -float(record["nota_objetiva"]),
        -float(record["anos_ufrn"]),
        str(record["admissao"]),
        str(record["nome"]),
        str(record["siape"]),
    )
