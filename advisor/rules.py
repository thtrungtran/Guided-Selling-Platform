"""Nạp advisor/rules.json một lần và dựng sẵn các bảng tra cứu."""
import json
import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from .text import fold, norm_tag


@dataclass(frozen=True)
class Rules:
    category: str
    excluded_tags: frozenset
    max_items: int
    threshold: int
    weights: dict
    needs: tuple
    priorities: tuple
    budgets: tuple
    aliases: dict
    synonyms: dict
    labels: dict

    @property
    def need_ids(self):
        return {item["id"] for item in self.needs}

    @property
    def priority_ids(self):
        return {item["id"] for item in self.priorities}

    @property
    def budget_ids(self):
        return {item["id"] for item in self.budgets}

    def budget(self, budget_id):
        return next((b for b in self.budgets if b["id"] == budget_id), None)


def rules_path():
    return Path(os.getenv("SHOP_ADVISOR_RULES") or Path(__file__).with_name("rules.json"))


@lru_cache(maxsize=1)
def load_rules():
    data = json.loads(rules_path().read_text(encoding="utf-8"))
    aliases = {norm_tag(k): norm_tag(v) for k, v in data.get("aliases", {}).items()}
    labels = {item["id"]: item["label"] for item in data["needs"] + data["priorities"]}
    synonyms = {}
    for tag, phrases in data.get("synonyms", {}).items():
        base = [fold(p) for p in phrases] + [fold(labels.get(tag, "")), fold(tag.replace("-", " "))]
        synonyms[tag] = [p for p in dict.fromkeys(base) if p]
    return Rules(
        category=data["category"],
        excluded_tags=frozenset(norm_tag(t) for t in data.get("excluded_tags", [])),
        max_items=int(data["max_items"]),
        threshold=int(data["threshold"]),
        weights=dict(data["weights"]),
        needs=tuple(data["needs"]),
        priorities=tuple(data["priorities"]),
        budgets=tuple(data["budgets"]),
        aliases=aliases,
        synonyms=synonyms,
        labels=labels,
    )
