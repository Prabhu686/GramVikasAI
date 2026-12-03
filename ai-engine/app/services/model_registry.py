"""Model registry: tracks which ML models are trained and loaded.

Models are trained in Phase 9. The registry exists now so the health
endpoint and downstream services can report honestly which AI features
are actually implemented versus rule-based.
"""

MODEL_REGISTRY = {
    "demand_forecast": {"trained": False, "algorithm": None, "path": None},
    "artisan_allocation": {"trained": False, "algorithm": None, "path": None},
    "quality_inspection": {"trained": False, "algorithm": None, "path": None},
    "inventory_shortage": {"trained": False, "algorithm": None, "path": None},
}


def register_model(name, algorithm, path):
    if name in MODEL_REGISTRY:
        MODEL_REGISTRY[name]["trained"] = True
        MODEL_REGISTRY[name]["algorithm"] = algorithm
        MODEL_REGISTRY[name]["path"] = path


class _Registry:
    def list_models(self):
        return MODEL_REGISTRY


registry = _Registry()
