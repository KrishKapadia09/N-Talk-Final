from typing import Literal, List, Dict, Any, Optional, Union
from pydantic import BaseModel, field_validator


# Canonical chart types — must stay in sync with frontend/src/components/ChartRenderer.jsx
# (SWITCH_TYPES ∪ NO_CATEGORY_SCALING = 25 types, plus their ALIASES normalize to these).
CHART_TYPES = [
    # generic axis-based (SWITCH_TYPES)
    "bar", "grouped_bar", "stacked_bar", "horizontal_bar",
    "line", "area", "streamgraph",
    "scatter", "bubble",
    "histogram",
    "treemap", "funnel", "radar", "polar_area",
    "waterfall", "candlestick",
    # bespoke top-level renderers (NO_CATEGORY_SCALING, minus overlap already listed above)
    "pie", "donut",
    "heatmap", "gauge",
    "boxplot", "violin",
    "sankey", "gantt", "sunburst",
]


class ChartDetails(BaseModel):
    """Chart configuration details."""
    type: Literal[
        "bar", "grouped_bar", "stacked_bar", "horizontal_bar",
        "line", "area", "streamgraph",
        "scatter", "bubble",
        "histogram",
        "treemap", "funnel", "radar", "polar_area",
        "waterfall", "candlestick",
        "pie", "donut",
        "heatmap", "gauge",
        "boxplot", "violin",
        "sankey", "gantt", "sunburst",
    ]
    x: str                               # column for X‑axis / categories
    y: Union[str, List[str]]            # either a single column name or a list of column names
    series: Optional[str] = None         # optional grouping column
    title: str                           # title of the chart

    # How the y-value(s) should be abbreviated for large numbers. The LLM
    # decides this per-chart from what the data actually represents —
    # frontend never guesses currency vs. weight vs. length vs. a plain
    # count from the column name alone.
    #   "indian_currency" -> thousand/lakh/crore (₹ amounts, revenue, price)
    #   "western_count"   -> thousand/million/billion/trillion (generic counts,
    #                        durations, or any large number that isn't a
    #                        physical measurement)
    #   "none"            -> no abbreviation; show the raw number plus
    #                        unit_label if given (weights, lengths, temps,
    #                        percentages, or anything where "2.5 L" would
    #                        be misread as lakh instead of the real unit)
    unit_system: Literal["indian_currency", "western_count", "none"] = "western_count"
    # Optional short unit suffix to render after the (possibly abbreviated)
    # number, e.g. "kg", "m", "%", "₹". Leave null when the column has no
    # natural unit (plain counts, IDs, etc).
    unit_label: Optional[str] = None

    @field_validator("y")
    def ensure_y_is_str_or_list(cls, v):
        if isinstance(v, str):
            return v
        if isinstance(v, list) and all(isinstance(item, str) for item in v):
            return v
        raise ValueError("y must be a string or a list of strings")


class ChartConfig(BaseModel):
    """Strict schema for the JSON that the LLM must return."""
    type: Literal["table", "chart"]
    chart: Optional[ChartDetails] = None
    description: str

    @field_validator("chart", mode="before")
    def validate_chart_presence(cls, v, info):
        config_type = info.data.get("type")
        if config_type == "chart" and v is None:
            raise ValueError("chart must be provided when type is 'chart'")
        if config_type == "table" and v is not None:
            raise ValueError("chart must not be provided when type is 'table'")
        return v