import React, { useState, useRef, useCallback, useMemo } from "react";
import {
  BarChart, Bar, LineChart, Line,
  PieChart, Pie,
  AreaChart, Area,
  ScatterChart, Scatter, Cell,
  ComposedChart,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  RadialBarChart, RadialBar,
  Treemap,
  FunnelChart, Funnel,
  Sankey,
  XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, LabelList,
} from "recharts";

// matplotlib's actual default color cycle ("tab10"), extended with more hues
const palette = [
  "#1F77B4", // blue
  "#FF7F0E", // orange
  "#2CA02C", // green
  "#D62728", // red
  "#9467BD", // purple
  "#8C564B", // brown
  "#E377C2", // pink
  "#BCBD22", // olive
  "#17BECF", // cyan
  "#FFD700", // gold

  "#00A86B", // jade green
  "#FF4500", // orange red
  "#4B0082", // indigo
  "#00CED1", // turquoise
  "#DC143C", // crimson
  "#8B4513", // saddle brown
  "#7FFF00", // chartreuse
  "#FF1493", // deep pink
  "#4169E1", // royal blue
  "#DAA520", // goldenrod

  "#008080", // teal
  "#FF6347", // tomato
  "#6A5ACD", // slate blue
  "#32CD32", // lime green
  "#B22222", // firebrick
  "#20B2AA", // light sea green
  "#C71585", // medium violet red
  "#4682B4", // steel blue
  "#9ACD32", // yellow green
  "#FF8C00", // dark orange

  "#8A2BE2", // blue violet
  "#00BFFF", // deep sky blue
  "#FF69B4", // hot pink
  "#228B22", // forest green
  "#CD5C5C", // indian red
  "#40E0D0", // turquoise
  "#9932CC", // dark orchid
  "#F4A261", // sandy orange
  "#2A9D8F", // sea green
  "#E9C46A", // mustard yellow

  "#E76F51", // coral
  "#264653", // dark teal
  "#A8DADC", // light cyan
  "#457B9D", // muted blue
  "#F72585", // vivid pink
  "#7209B7", // vivid purple
  "#3A86FF", // bright blue
  "#FB5607", // bright orange
  "#06D6A0", // bright mint
  "#EF476F", // bright rose
];
// matplotlib's default font stack
const MPL_FONT = '"DejaVu Sans", "Bitstream Vera Sans", Arial, sans-serif';

/**
 * Reduce an extremely long category list to the top N by value plus a
 * single aggregated "Other (n)" bucket. Now that the plot area scrolls
 * horizontally (see computedMinWidth below), there's no longer a need to
 * collapse a normal-sized result set (tens of categories, e.g. districts)
 * into "Other" just to keep it visually narrow — scrolling handles that.
 * This only kicks in for genuinely unwieldy category counts, where even a
 * scrollable chart stops being useful to look at.
 */
const MAX_CATEGORIES = 60; // beyond this, aggregate the tail into "Other"

/**
 * Parse a possibly-formatted numeric string defensively:
 * '26,850' -> 26850, '$1,200.50' -> 1200.5, '26.85T' -> 26850000000000,
 * '600M' -> 600000000, '12%' -> 12. Returns 0 if not parseable.
 * This is a second line of defense — the backend should already normalize
 * these, but a table spanning trillions to millions in mixed abbreviated
 * units is exactly the kind of data that silently becomes 0 if any single
 * layer misses a format, so we parse defensively here too.
 */
const UNIT_MULT = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };
function parseNumeric(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (value == null) return 0;
  const str = String(value).trim();
  const match = str.match(/^\$?-?([\d,]+\.?\d*)\s*([kmbtKMBT])?%?$/);
  if (!match) {
    const fallback = Number(str);
    return Number.isFinite(fallback) ? fallback : 0;
  }
  let num = parseFloat(match[1].replace(/,/g, ""));
  if (!Number.isFinite(num)) return 0;
  const unit = match[2];
  if (unit) num *= UNIT_MULT[unit.toLowerCase()];
  return num;
}

// Indian-style abbreviation: thousand (1e3), lakh (1e5), crore (1e7).
// E.g. 11111111 -> "1.11 Cr", 250000 -> "2.5 L", 8200 -> "8.2 K".
function formatIndianCurrency(value) {
  const abs = Math.abs(value);
  if (abs >= 1e7) return (value / 1e7).toFixed(abs % 1e7 === 0 ? 0 : 2) + " Cr";
  if (abs >= 1e5) return (value / 1e5).toFixed(abs % 1e5 === 0 ? 0 : 2) + " L";
  if (abs >= 1e3) return (value / 1e3).toFixed(abs % 1e3 === 0 ? 0 : 2) + " K";
  return String(value);
}

// Western-style abbreviation: thousand/million/billion/trillion. Used for
// plain counts and anything that isn't a currency amount or a physical
// measurement.
function formatWesternCount(value) {
  const abs = Math.abs(value);
  if (abs >= 1e12) return (value / 1e12).toFixed(abs % 1e12 === 0 ? 0 : 1) + " T";
  if (abs >= 1e9) return (value / 1e9).toFixed(abs % 1e9 === 0 ? 0 : 1) + " B";
  if (abs >= 1e6) return (value / 1e6).toFixed(abs % 1e6 === 0 ? 0 : 1) + " M";
  if (abs >= 1e3) return (value / 1e3).toFixed(abs % 1e3 === 0 ? 0 : 1) + " K";
  return String(value);
}

// Which abbreviation style (if any) to apply is decided by the LLM per
// chart in generate_chart_config, not guessed here from the column name —
// a "weight" column and an "amount" column both just look like numbers by
// the time they reach the frontend, so the backend is the only place that
// actually knows what the data represents.
//   unitSystem: "indian_currency" | "western_count" | "none"
//   unitLabel: optional short suffix, e.g. "kg", "km", "%"
function makeAxisFormatter(unitSystem, unitLabel) {
  return function formatAxisNumber(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
    let formatted;
    if (unitSystem === "indian_currency") formatted = formatIndianCurrency(value);
    else if (unitSystem === "western_count") formatted = formatWesternCount(value);
    else formatted = value.toLocaleString("en-IN");
    return unitLabel ? `${formatted} ${unitLabel}` : formatted;
  };
}

/**
 * Reduce a long category list to the top N by value plus a single
 * aggregated "Other (n)" bucket — the same thing a careful analyst does
 * before handing a 200-row table to matplotlib, since an unlabeled wall of
 * bars communicates nothing.
 */
function limitCategories(rows, xKey, yKey) {
  if (rows.length <= MAX_CATEGORIES) return rows;
  const sorted = [...rows].sort((a, b) => parseNumeric(b[yKey]) - parseNumeric(a[yKey]));
  const head = sorted.slice(0, MAX_CATEGORIES - 1);
  const tail = sorted.slice(MAX_CATEGORIES - 1);
  const otherTotal = tail.reduce((sum, r) => sum + parseNumeric(r[yKey]), 0);
  return [
    ...head,
    { [xKey]: `Other (${tail.length})`, [yKey]: otherTotal },
  ];
}

/**
 * Resolve a field's value from a row even if the row's actual key differs
 * from the configured field name by case or surrounding whitespace. A chart
 * config's x/y names come from one LLM call, the row data from a separate
 * table-extraction step — a mismatch between them (e.g. 'Country' vs
 * 'country ') means every row silently reads as undefined, every value
 * parses to 0, and the chart collapses to nothing. Falling back to a
 * case-insensitive, trimmed match catches that instead of failing silently.
 */
function resolveFieldValue(row, field) {
  if (row == null || field == null) return undefined;
  if (Object.prototype.hasOwnProperty.call(row, field)) return row[field];
  const target = String(field).trim().toLowerCase();
  const matchKey = Object.keys(row).find((k) => k.trim().toLowerCase() === target);
  return matchKey !== undefined ? row[matchKey] : undefined;
}

// Same lookup as resolveFieldValue, but boolean: does this field name
// resolve to ANY key on this row at all (case/whitespace-insensitive)?
// Used to detect a genuine config/data mismatch (not just "the value at
// this key happens to be null"), e.g. config.x = "usertype" (LLM typo,
// underscore dropped) against a real column "user_type" — that's not a
// case/whitespace difference resolveFieldValue can bridge, so lookups
// silently return undefined for every row and the chart renders empty
// axes with zero bars, even though the table view (which just prints
// whatever keys the row actually has) shows the data fine.
function fieldResolves(row, field) {
  if (row == null || field == null) return false;
  if (Object.prototype.hasOwnProperty.call(row, field)) return true;
  const target = String(field).trim().toLowerCase();
  return Object.keys(row).some((k) => k.trim().toLowerCase() === target);
}

// Best-effort lookup of the first column whose name matches any of the
// given candidate names (case/whitespace-insensitive). Used by chart types
// that expect specific semantic columns (open/high/low/close, start/end,
// min/max, etc.) rather than a generic x/y pair.
function findField(row, candidates) {
  if (!row) return undefined;
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const target = cand.trim().toLowerCase();
    const hit = keys.find((k) => k.trim().toLowerCase() === target);
    if (hit) return hit;
  }
  return undefined;
}

// If the configured x/y don't resolve against the actual data at all,
// pick real ones straight from the row shape: first column whose values
// aren't cleanly numeric becomes x (a category/label), first *other*
// column whose values ARE numeric becomes y. This only kicks in when the
// configured field is a genuine miss — a real but temporarily-empty/zero
// column is left alone rather than silently swapped for something else.
function pickAxisFields(data, configX, configYFields) {
  const row0 = data && data[0];
  if (!row0) return { x: configX, yFields: configYFields };

  let x = configX;
  if (!fieldResolves(row0, configX)) {
    const keys = Object.keys(row0);
    const candidate = keys.find((k) => parseNumeric(row0[k]) === 0 && Number.isNaN(Number(String(row0[k]).trim())));
    x = candidate ?? keys[0];
  }

  // Track which real columns are already claimed (either because the config
  // named them directly, or because an earlier y-field's fallback grabbed
  // them) so that when MULTIPLE configured y fields fail to resolve, each
  // one falls back to a DIFFERENT real column instead of every unresolved
  // field grabbing the same first numeric key it finds.
  const usedKeys = new Set(
    configYFields.filter((field) => fieldResolves(row0, field))
  );
  const yFields = configYFields.map((field, i) => {
    if (fieldResolves(row0, field)) return field;
    const keys = Object.keys(row0).filter((k) => k !== x && !usedKeys.has(k));
    const candidate = keys.find((k) => !Number.isNaN(Number(String(row0[k]).trim())) && String(row0[k]).trim() !== "");
    const resolved = candidate ?? keys[i] ?? field;
    usedKeys.add(resolved);
    return resolved;
  });

  return { x, yFields };
}

// Chart types that render through the generic bar/line/area/scatter-style
// switch below rather than through one of the bespoke top-level branches
// (pie/donut, heatmap, gauge, boxplot, violin, sankey, gantt, sunburst).
const SWITCH_TYPES = new Set([
  "bar", "grouped_bar", "stacked_bar", "horizontal_bar",
  "line", "area", "streamgraph",
  "scatter", "bubble",
  "histogram",
  "treemap", "funnel", "radar", "polar_area",
  "waterfall", "candlestick",
]);

// Types whose primary axis is NOT displayData.length categories (so the
// horizontal-scroll min-width logic and the "many categories" tick-rotation
// heuristic used by bar/line/area don't apply the same way).
const NO_CATEGORY_SCALING = new Set([
  "pie", "donut", "scatter", "bubble", "heatmap", "gauge",
  "boxplot", "violin", "sankey", "gantt", "sunburst", "polar_area", "candlestick",
]);

/**
 * Group raw rows by a category key and compute five-number-summary stats
 * (min, q1, median, q3, max) per group from a numeric value field. Used by
 * both the box plot and the violin plot approximation. If the rows are
 * already pre-aggregated (i.e. they already carry min/q1/median/q3/max-like
 * columns), those are used directly instead of being recomputed from raw
 * samples.
 */
function computeBoxStats(rows, categoryKey, valueKey) {
  const row0 = rows[0] || {};
  const hasPrecomputed = ["min", "q1", "median", "q3", "max"].every((k) => fieldResolves(row0, k));
  if (hasPrecomputed) {
    return rows.map((r) => ({
      category: String(resolveFieldValue(r, categoryKey)),
      min: parseNumeric(resolveFieldValue(r, "min")),
      q1: parseNumeric(resolveFieldValue(r, "q1")),
      median: parseNumeric(resolveFieldValue(r, "median")),
      q3: parseNumeric(resolveFieldValue(r, "q3")),
      max: parseNumeric(resolveFieldValue(r, "max")),
      raw: [],
    }));
  }
  const groups = new Map();
  rows.forEach((r) => {
    const cat = String(resolveFieldValue(r, categoryKey));
    const val = parseNumeric(resolveFieldValue(r, valueKey));
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(val);
  });
  const quantile = (sorted, q) => {
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sorted[base + 1] !== undefined
      ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
      : sorted[base];
  };
  return Array.from(groups.entries()).map(([category, values]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return {
      category,
      min: sorted[0],
      q1: quantile(sorted, 0.25),
      median: quantile(sorted, 0.5),
      q3: quantile(sorted, 0.75),
      max: sorted[sorted.length - 1],
      raw: sorted,
    };
  });
}

/**
 * Props
 *  - data:  array of objects (the rows returned from the backend)
 *  - config: { type, x, y, series?, title?, options?, unit_system?, unit_label? }
 *
 * Supports 25 chart types. Visual language is a faithful match to
 * matplotlib's own default look: white plot background, DejaVu Sans, tab10
 * color cycle, solid black axis spines, outward ticks, and bar-label value
 * annotations, extended with bespoke rendering for chart types Recharts
 * doesn't ship natively (heatmap, gauge, waterfall, candlestick, box plot,
 * violin plot, gantt, sunburst).
 */
export default function ChartRenderer({ data, config }) {
  const [hiddenKeys, setHiddenKeys] = useState(new Set());
  const chartRef = useRef(null);

  const toggleKey = useCallback((key) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  // No longer wired to Recharts' <Legend onClick>, since the legend now
  // renders standalone (see renderSeriesLegend) with its own onClick per
  // item that calls toggleKey directly.

  const {
    type: rawType,
    title,
    options = {},
    unit_system: unitSystem = "western_count",
    unit_label: unitLabel = null,
  } = config || {};
  // Normalize aliases so the LLM-produced config and any legacy callers
  // ("donut" vs "doughnut", "grouped" vs "grouped_bar", etc.) all land on
  // one canonical type string.
  const ALIASES = {
    doughnut: "donut",
    grouped: "grouped_bar",
    groupedbar: "grouped_bar",
    stacked: "stacked_bar",
    stackedbar: "stacked_bar",
    hbar: "horizontal_bar",
    horizontalbar: "horizontal_bar",
    bar_horizontal: "horizontal_bar",
    box: "boxplot",
    box_plot: "boxplot",
    violinplot: "violin",
    stream: "streamgraph",
    stream_graph: "streamgraph",
    polar: "polar_area",
    polararea: "polar_area",
    candle: "candlestick",
    ohlc: "candlestick",
  };
  const type = ALIASES[String(rawType).toLowerCase().replace(/\s+/g, "_")] || rawType;

  // Dedupe here as a last line of defense — the backend (generate_chart_config)
  // should already guarantee unique y columns, but if a duplicate ever slips
  // through, two <Bar>/<Line> elements sharing the same dataKey render on top
  // of each other and React logs a duplicate-key warning. Collapsing to
  // unique values keeps every remaining series distinct and visible.
  const configYFields = [...new Set(Array.isArray(config?.y) ? config.y : [config?.y])];
  const formatAxisNumber = useMemo(
    () => makeAxisFormatter(unitSystem, unitLabel),
    [unitSystem, unitLabel]
  );

  // Resolve the actual axis fields to use, falling back to auto-detection
  // from the data itself when the LLM's configured x/y don't match
  // anything real — see pickAxisFields above.
  const { x, yFields } = useMemo(
    () => pickAxisFields(data, config?.x, configYFields),
    [data, config?.x, configYFields.join(",")]
  );

  // Coerce every y-field to a real number up front, and normalize the x
  // field onto its exact configured key too — this is what actually fixes
  // both bars silently rendering at zero height (e.g. '26.85T') and charts
  // going fully blank when the row's key doesn't exactly match config.x/y.
  const numericData = useMemo(() => {
    if (!data) return [];
    return data.map((row) => {
      const next = { ...row };
      if (x !== undefined) {
        const resolvedX = resolveFieldValue(row, x);
        if (resolvedX !== undefined) next[x] = resolvedX;
      }
      yFields.forEach((field) => {
        next[field] = parseNumeric(resolveFieldValue(row, field));
      });
      return next;
    });
  }, [data, x, yFields.join(",")]);

  const usesRawCategories = NO_CATEGORY_SCALING.has(type);
  const displayData = useMemo(() => {
    if (usesRawCategories) return numericData;
    if (!x || !yFields[0]) return numericData;
    return limitCategories(numericData, x, yFields[0]);
  }, [numericData, usesRawCategories, x, yFields]);

  if (!config || !data?.length) {
    return null;
  }

  // Give the plot area a real minimum width so it can actually overflow
  // .mpl-plot-area (which scrolls horizontally) instead of Recharts'
  // ResponsiveContainer just squeezing every bar/line thinner to fit —
  // that's what made dense multi-series charts unreadable before. Scales
  // with both category count and series count, since either can crowd
  // the axis.
  const categoryCount = usesRawCategories ? 0 : displayData.length;
  const perCategoryWidth = 28 + yFields.length * 16;
  const computedMinWidth = Math.max(600, categoryCount * perCategoryWidth);

  const axisStyle = { fontFamily: MPL_FONT, fontSize: 11, fill: "#262626" };
  const axisLine = { stroke: "#000000", strokeWidth: 1 };
  const tickLine = { stroke: "#000000", strokeWidth: 1 };
  const tooltipStyle = { fontFamily: MPL_FONT, fontSize: 12, border: "1px solid #000", borderRadius: 2 };

  // Built directly from yFields/palette rather than from Recharts' <Legend>
  // payload, and rendered as a sibling OUTSIDE the horizontally-scrollable
  // plot area — the old approach put <Legend> inside the chart's own SVG,
  // which lives inside the scrollable min-width wrapper, so the legend
  // itself scrolled left/right along with the bars instead of staying
  // fixed in place underneath the chart.
  const renderSeriesLegend = (fields = yFields) => (
    <div className="mpl-legend">
      {fields.map((field, i) => {
        const isHidden = hiddenKeys.has(field);
        return (
          <span
            key={field}
            className={`mpl-legend-item ${isHidden ? "legend-hidden" : ""}`}
            onClick={() => toggleKey(field)}
          >
            <span className="mpl-legend-swatch" style={{ background: isHidden ? "#ccc" : palette[i % palette.length] }} />
            <span className="mpl-legend-label" style={{ textDecoration: isHidden ? "line-through" : "none", opacity: isHidden ? 0.5 : 1 }}>
              {field}
            </span>
          </span>
        );
      })}
    </div>
  );

  // Shared name/value legend, used by pie/donut/treemap/funnel/sunburst —
  // anything keyed by category name rather than by series field.
  const renderNameLegend = (entries) => (
    <div className="mpl-legend">
      {entries.map((entry, i) => {
        const isHidden = hiddenKeys.has(entry.name);
        return (
          <span
            key={i}
            className={`mpl-legend-item ${isHidden ? "legend-hidden" : ""}`}
            onClick={() => toggleKey(entry.name)}
          >
            <span className="mpl-legend-swatch" style={{ background: isHidden ? "#ccc" : palette[i % palette.length] }} />
            <span
              className="mpl-legend-label"
              title={entry.name}
              style={{ textDecoration: isHidden ? "line-through" : "none", opacity: isHidden ? 0.5 : 1 }}
            >
              {entry.name && entry.name.length > 30 ? entry.name.slice(0, 30) + "…" : entry.name}
            </span>
          </span>
        );
      })}
    </div>
  );

  const wrap = (body, extra) => (
    <div className="mpl-chart-wrapper" ref={chartRef}>
      {title && <h3 className="mpl-title">{title}</h3>}
      {body}
      {extra}
    </div>
  );

  const emptyState = (message) =>
    wrap(
      <div className="mpl-chart-empty">{message}</div>
    );

  // ── PIE / DONUT ───────────────────────────────────────────────────────
  if (type === "pie" || type === "donut") {
    const total = displayData.reduce((sum, d) => sum + parseNumeric(d[yFields[0]]), 0);

    const rawSlices = displayData.map((d) => ({
      name: String(d[x]),
      value: parseNumeric(d[yFields[0]]),
    }));

    // Same count-based cap as bar/line charts (see limitCategories/
    // MAX_CATEGORIES above), not a percentage-of-total threshold. The old
    // 1%-of-total rule swept a lot of real, individually-meaningful slices
    // (e.g. smaller districts) into "Other" purely because one or two
    // large districts dominated the total — unrelated to whether there
    // was actually room to show them. This keeps every slice up to
    // MAX_CATEGORIES and only aggregates the tail beyond that, matching
    // how bar/line charts behave.
    const allPieData = total > 0
      ? limitCategories(rawSlices, "name", "value")
      : rawSlices;

    if (total <= 0) {
      return emptyState("Couldn't read numeric values for this chart. The data may not match the expected columns.");
    }

    const visiblePieData = allPieData.filter((d) => !hiddenKeys.has(d.name));
    const isDonut = type === "donut";

    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", height: 380 }}>
        <ResponsiveContainer>
          <PieChart>
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            <Pie
              data={visiblePieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={isDonut ? 70 : 0}
              outerRadius={120}
              stroke="#ffffff"
              strokeWidth={1}
              isAnimationActive={true}
              animationBegin={0}
              animationDuration={500}
              animationEasing="ease-out"
              label={({ name, percent, x: lx, y: ly, textAnchor, index }) => {
                // Hide labels on tiny slices — with many categories, labels
                // collide no matter the font size, so below a threshold we
                // rely on the legend + tooltip instead of cramming text
                // around the circle.
                if (percent < 0.02) return null;
                const short = name && name.length > 16 ? name.slice(0, 16) + "…" : name;
                const origIdx = allPieData.findIndex((d) => d.name === visiblePieData[index].name);
                const color = palette[origIdx % palette.length];
                return (
                  <text x={lx} y={ly} textAnchor={textAnchor} fontSize={10} fill={color} fontFamily={MPL_FONT}>
                    {`${short} (${(percent * 100).toFixed(1)}%)`}
                  </text>
                );
              }}
              labelLine={({ percent, ...rest }) =>
                percent < 0.02 ? null : <path {...rest} stroke="#666" strokeWidth={1} fill="none" />
              }
            >
              {visiblePieData.map((entry, i) => {
                const origIdx = allPieData.findIndex((d) => d.name === entry.name);
                return (
                  <Cell
                    key={`cell-${i}`}
                    fill={palette[origIdx % palette.length]}
                    style={{ cursor: "pointer", transition: "opacity 0.3s ease" }}
                  />
                );
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>,
      renderNameLegend(allPieData)
    );
  }

  // ── HEATMAP ───────────────────────────────────────────────────────────
  // Expects displayData rows keyed by a row-category (x) with one numeric
  // column per column-category (yFields). Renders as a plain colored grid
  // rather than through Recharts, which has no heatmap primitive.
  if (type === "heatmap") {
    let max = -Infinity;
    let min = Infinity;
    displayData.forEach((row) => {
      yFields.forEach((f) => {
        const v = parseNumeric(row[f]);
        if (v > max) max = v;
        if (v < min) min = v;
      });
    });
    if (!Number.isFinite(max) || !Number.isFinite(min)) {
      return emptyState("Couldn't read numeric values for this chart. The data may not match the expected columns.");
    }
    const range = max - min || 1;
    const colorFor = (v) => {
      const t = (v - min) / range; // 0..1
      // Blue (low) -> Red (high), matplotlib-ish "coolwarm" feel.
      const r = Math.round(30 + t * 195);
      const g = Math.round(60 + (1 - Math.abs(t - 0.5) * 2) * 100);
      const b = Math.round(200 - t * 170);
      return `rgb(${r},${g},${b})`;
    };
    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", fontFamily: MPL_FONT, fontSize: 11 }}>
          <thead>
            <tr>
              <th style={{ padding: 6, textAlign: "left", border: "1px solid #000" }}></th>
              {yFields.map((f) => (
                <th key={f} style={{ padding: 6, border: "1px solid #000", fontWeight: 600 }}>{f}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayData.map((row, ri) => (
              <tr key={ri}>
                <td style={{ padding: 6, border: "1px solid #000", fontWeight: 600 }}>{String(row[x])}</td>
                {yFields.map((f) => {
                  const v = parseNumeric(row[f]);
                  return (
                    <td
                      key={f}
                      title={`${row[x]} / ${f}: ${formatAxisNumber(v)}`}
                      style={{
                        padding: 8,
                        minWidth: 56,
                        textAlign: "center",
                        border: "1px solid #000",
                        background: colorFor(v),
                        color: (v - min) / range > 0.55 ? "#fff" : "#111",
                      }}
                    >
                      {formatAxisNumber(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ── GAUGE ─────────────────────────────────────────────────────────────
  // Single-value semi-circular gauge. Value = first row's first y field;
  // max defaults to options.max or 2x the value if not provided.
  if (type === "gauge") {
    const value = parseNumeric(displayData[0]?.[yFields[0]]);
    const max = parseNumeric(options.max) > 0 ? parseNumeric(options.max) : Math.max(value * 1.5, 1);
    const clamped = Math.max(0, Math.min(value, max));
    const gaugeData = [
      { name: yFields[0] || "value", value: clamped },
      { name: "remainder", value: Math.max(max - clamped, 0) },
    ];
    const pct = Math.round((clamped / max) * 100);
    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", height: 260, position: "relative" }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={gaugeData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="80%"
              startAngle={180}
              endAngle={0}
              innerRadius={90}
              outerRadius={140}
              stroke="#ffffff"
              strokeWidth={1}
              isAnimationActive={true}
              animationDuration={500}
            >
              <Cell fill={palette[0]} />
              <Cell fill="#e5e5e5" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div
          style={{
            position: "absolute", left: "50%", bottom: 8, transform: "translateX(-50%)",
            textAlign: "center", fontFamily: MPL_FONT,
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, color: "#262626" }}>{formatAxisNumber(clamped)}</div>
          <div style={{ fontSize: 12, color: "#666" }}>{pct}% of {formatAxisNumber(max)}</div>
        </div>
      </div>
    );
  }

  // ── BOX PLOT / VIOLIN ────────────────────────────────────────────────
  if (type === "boxplot" || type === "violin") {
    const stats = computeBoxStats(displayData, x, yFields[0]);
    if (!stats.length) {
      return emptyState("Couldn't read numeric values for this chart. The data may not match the expected columns.");
    }
    let globalMin = Infinity, globalMax = -Infinity;
    stats.forEach((s) => {
      if (s.min < globalMin) globalMin = s.min;
      if (s.max > globalMax) globalMax = s.max;
    });
    const pad = (globalMax - globalMin) * 0.1 || 1;
    const lo = globalMin - pad, hi = globalMax + pad;
    const plotH = 320, plotTop = 20, plotBottom = 40;
    const usableH = plotH - plotTop - plotBottom;
    const yPos = (v) => plotTop + (1 - (v - lo) / (hi - lo)) * usableH;
    const colW = Math.max(70, 700 / stats.length);
    const svgW = Math.max(600, stats.length * colW + 80);

    // Violin: approximate a density silhouette from the five-number summary
    // via a simple piecewise-linear "fatness" curve (widest near the
    // median, narrowing toward min/max) — a real KDE needs raw samples,
    // which pre-aggregated data may not have, so this is a readable
    // stand-in rather than a statistically exact violin.
    const violinWidth = colW * 0.35;

    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", overflowX: "auto" }}>
        <svg width={svgW} height={plotH} fontFamily={MPL_FONT}>
          <line x1={60} y1={plotTop} x2={60} y2={plotH - plotBottom} stroke="#000" strokeWidth={1} />
          <line x1={60} y1={plotH - plotBottom} x2={svgW - 20} y2={plotH - plotBottom} stroke="#000" strokeWidth={1} />
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const v = lo + t * (hi - lo);
            const yy = yPos(v);
            return (
              <g key={t}>
                <line x1={55} y1={yy} x2={60} y2={yy} stroke="#000" strokeWidth={1} />
                <text x={50} y={yy + 4} fontSize={10} fill="#262626" textAnchor="end">{formatAxisNumber(v)}</text>
              </g>
            );
          })}
          {stats.map((s, i) => {
            const cx = 100 + i * colW;
            const color = palette[i % palette.length];
            const boxTop = yPos(s.q3), boxBottom = yPos(s.q1), medianY = yPos(s.median);
            return (
              <g key={s.category}>
                <line x1={cx} y1={yPos(s.min)} x2={cx} y2={yPos(s.max)} stroke="#000" strokeWidth={1} />
                {type === "violin" ? (
                  <path
                    d={`M ${cx} ${yPos(s.min)}
                        C ${cx - violinWidth * 0.3} ${yPos(s.min) - (yPos(s.min) - yPos(s.q1)) * 0.6}, ${cx - violinWidth} ${boxBottom}, ${cx - violinWidth} ${medianY}
                        C ${cx - violinWidth} ${boxTop}, ${cx - violinWidth * 0.3} ${yPos(s.max) + (boxTop - yPos(s.max)) * 0.6}, ${cx} ${yPos(s.max)}
                        C ${cx + violinWidth * 0.3} ${yPos(s.max) + (boxTop - yPos(s.max)) * 0.6}, ${cx + violinWidth} ${boxTop}, ${cx + violinWidth} ${medianY}
                        C ${cx + violinWidth} ${boxBottom}, ${cx + violinWidth * 0.3} ${yPos(s.min) - (yPos(s.min) - yPos(s.q1)) * 0.6}, ${cx} ${yPos(s.min)} Z`}
                    fill={color}
                    fillOpacity={0.35}
                    stroke={color}
                    strokeWidth={1.5}
                  />
                ) : (
                  <>
                    <line x1={cx - 12} y1={yPos(s.max)} x2={cx + 12} y2={yPos(s.max)} stroke="#000" strokeWidth={1} />
                    <line x1={cx - 12} y1={yPos(s.min)} x2={cx + 12} y2={yPos(s.min)} stroke="#000" strokeWidth={1} />
                    <rect x={cx - 20} y={boxTop} width={40} height={Math.max(1, boxBottom - boxTop)} fill={color} fillOpacity={0.5} stroke="#000" strokeWidth={1} />
                  </>
                )}
                <line x1={cx - (type === "violin" ? violinWidth : 20)} y1={medianY} x2={cx + (type === "violin" ? violinWidth : 20)} y2={medianY} stroke="#000" strokeWidth={1.5} />
                <text x={cx} y={plotH - plotBottom + 16} fontSize={10} fill="#262626" textAnchor="middle">
                  {s.category.length > 12 ? s.category.slice(0, 12) + "…" : s.category}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // ── GANTT ─────────────────────────────────────────────────────────────
  // Expects rows with a task/category name (x) plus start+end or
  // start+duration columns (auto-detected by common naming).
  if (type === "gantt") {
    const row0 = displayData[0] || {};
    const startField = findField(row0, ["start", "start_date", "startdate", "begin"]);
    const endField = findField(row0, ["end", "end_date", "enddate", "finish"]);
    const durationField = findField(row0, ["duration", "days", "length"]);
    if (!startField) {
      return emptyState("Couldn't find start/end (or start/duration) columns for the Gantt chart.");
    }
    const toTime = (v) => {
      const t = new Date(v).getTime();
      return Number.isFinite(t) ? t : parseNumeric(v);
    };
    const rows = displayData.map((r) => {
      const start = toTime(resolveFieldValue(r, startField));
      let end;
      if (endField) end = toTime(resolveFieldValue(r, endField));
      else if (durationField) end = start + parseNumeric(resolveFieldValue(r, durationField)) * 86400000;
      else end = start;
      return { name: String(r[x]), start, end: Math.max(end, start) };
    });
    const minStart = Math.min(...rows.map((r) => r.start));
    const ganttData = rows.map((r, i) => ({
      name: r.name,
      offset: r.start - minStart,
      duration: Math.max(r.end - r.start, 1),
      fill: palette[i % palette.length],
    }));
    const isDateAxis = ganttData.some((d) => d.offset > 1e8);
    const dayMs = 86400000;
    const fmtOffset = (v) => (isDateAxis ? `${Math.round(v / dayMs)}d` : formatAxisNumber(v));

    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", height: Math.max(300, ganttData.length * 36) }}>
        <ResponsiveContainer>
          <BarChart data={ganttData} layout="vertical" margin={{ top: 24, right: 24, left: 8, bottom: 24 }}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" horizontal={false} />
            <XAxis type="number" tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={fmtOffset} />
            <YAxis type="category" dataKey="name" tick={axisStyle} axisLine={axisLine} tickLine={tickLine} width={120} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, name) => (name === "duration" ? [fmtOffset(value), "duration"] : [fmtOffset(value), "start offset"])}
            />
            <Bar dataKey="offset" stackId="gantt" fill="transparent" isAnimationActive={false} />
            <Bar dataKey="duration" stackId="gantt" isAnimationActive={true} animationDuration={500}>
              {ganttData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} stroke="#000" strokeWidth={0.5} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ── SANKEY ────────────────────────────────────────────────────────────
  // Expects either data already shaped as { nodes, links }, or flat rows
  // with source/target/value columns which get auto-converted.
  if (type === "sankey") {
    let sankeyData;
    if (data && !Array.isArray(data) && data.nodes && data.links) {
      sankeyData = data;
    } else {
      const row0 = displayData[0] || {};
      const sourceField = findField(row0, ["source", "from"]) || x;
      const targetField = findField(row0, ["target", "to"]) || yFields[0];
      const valueField = findField(row0, ["value", "weight", "count"]) || yFields[1] || yFields[0];
      const nameSet = [];
      const nameIndex = (name) => {
        let i = nameSet.indexOf(name);
        if (i === -1) { nameSet.push(name); i = nameSet.length - 1; }
        return i;
      };
      const links = displayData.map((r) => ({
        source: nameIndex(String(resolveFieldValue(r, sourceField))),
        target: nameIndex(String(resolveFieldValue(r, targetField))),
        value: parseNumeric(resolveFieldValue(r, valueField)) || 1,
      }));
      sankeyData = { nodes: nameSet.map((name) => ({ name })), links };
    }
    if (!sankeyData.nodes?.length) {
      return emptyState("Couldn't build a source/target/value flow from this data.");
    }
    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", height: 420 }}>
        <ResponsiveContainer>
          <Sankey
            data={sankeyData}
            nodePadding={20}
            margin={{ top: 24, right: 80, left: 8, bottom: 24 }}
            link={{ stroke: "#bbb" }}
            node={({ x: nx, y: ny, width, height, index, payload }) => (
              <g>
                <rect x={nx} y={ny} width={width} height={height} fill={palette[index % palette.length]} stroke="#000" strokeWidth={0.5} />
                <text x={nx + width + 6} y={ny + height / 2} fontSize={11} fontFamily={MPL_FONT} fill="#262626" dominantBaseline="middle">
                  {payload.name}
                </text>
              </g>
            )}
          >
            <Tooltip contentStyle={tooltipStyle} />
          </Sankey>
        </ResponsiveContainer>
      </div>
    );
  }

  // ── SUNBURST (2-level approximation via concentric pies) ────────────
  // Expects rows with parent/name/value, or falls back to a single ring
  // using x/yFields[0] when no parent column exists.
  if (type === "sunburst") {
    const row0 = displayData[0] || {};
    const parentField = findField(row0, ["parent", "category", "group"]);
    const nameField = findField(row0, ["name", "label"]) || x;
    const valueField = yFields[0];

    const outer = displayData.map((r) => ({
      name: String(resolveFieldValue(r, nameField)),
      parent: parentField ? String(resolveFieldValue(r, parentField)) : String(resolveFieldValue(r, nameField)),
      value: parseNumeric(resolveFieldValue(r, valueField)),
    })).filter((d) => d.value > 0);

    if (!outer.length) {
      return emptyState("Couldn't read numeric values for this chart. The data may not match the expected columns.");
    }

    const parentTotals = new Map();
    outer.forEach((d) => parentTotals.set(d.parent, (parentTotals.get(d.parent) || 0) + d.value));
    const inner = Array.from(parentTotals.entries()).map(([name, value]) => ({ name, value }));
    const innerColorFor = (name) => palette[inner.findIndex((d) => d.name === name) % palette.length];

    return wrap(
      <div className="mpl-plot-area" style={{ width: "100%", height: 420 }}>
        <ResponsiveContainer>
          <PieChart>
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            <Pie data={inner} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={0} outerRadius={80} stroke="#fff" strokeWidth={1}>
              {inner.map((d, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
            </Pie>
            <Pie
              data={outer}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={85}
              outerRadius={140}
              stroke="#fff"
              strokeWidth={1}
              label={({ name, percent }) => (percent < 0.02 ? "" : `${name.length > 12 ? name.slice(0, 12) + "…" : name}`)}
              labelLine={false}
            >
              {outer.map((d, i) => (
                <Cell key={i} fill={innerColorFor(d.parent)} fillOpacity={0.55 + 0.4 * ((i % 3) / 3)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>,
      renderNameLegend(inner)
    );
  }

  // ── NON-SPECIAL-CASE CHARTS (bar family, line, area, scatter, etc.) ──
  const manyCategories = !usesRawCategories && displayData.length > 8;
  const xAxisProps = manyCategories
    ? { angle: -40, textAnchor: "end", height: 90, interval: 0 }
    : {};

  const renderChart = () => {
    switch (type) {
      case "bar":
      case "grouped_bar":
        return (
          <BarChart data={displayData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey={x} tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Bar
                key={field}
                dataKey={field}
                fill={palette[i % palette.length]}
                stroke="#000000"
                strokeWidth={0.75}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
                animationEasing="ease-out"
              >
                {yFields.length === 1 && displayData.length <= 20 && (
                  <LabelList dataKey={field} position="top" formatter={formatAxisNumber} style={{ fontFamily: MPL_FONT, fontSize: 10, fill: "#262626" }} />
                )}
              </Bar>
            ))}
          </BarChart>
        );

      case "stacked_bar":
        return (
          <BarChart data={displayData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey={x} tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Bar
                key={field}
                dataKey={field}
                stackId="stack"
                fill={palette[i % palette.length]}
                stroke="#000000"
                strokeWidth={0.75}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
                animationEasing="ease-out"
              />
            ))}
          </BarChart>
        );

      case "horizontal_bar":
        return (
          <BarChart data={displayData} layout="vertical" margin={{ top: 24, right: 24, left: 8, bottom: 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" horizontal={false} />
            <XAxis type="number" tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <YAxis type="category" dataKey={x} tick={axisStyle} axisLine={axisLine} tickLine={tickLine} width={120} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Bar
                key={field}
                dataKey={field}
                fill={palette[i % palette.length]}
                stroke="#000000"
                strokeWidth={0.75}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
                animationEasing="ease-out"
              >
                {yFields.length === 1 && displayData.length <= 20 && (
                  <LabelList dataKey={field} position="right" formatter={formatAxisNumber} style={{ fontFamily: MPL_FONT, fontSize: 10, fill: "#262626" }} />
                )}
              </Bar>
            ))}
          </BarChart>
        );

      case "line":
        return (
          <LineChart data={displayData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey={x} tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Line
                key={field}
                type="linear"
                dataKey={field}
                stroke={palette[i % palette.length]}
                strokeWidth={1.5}
                dot={{ r: 3, strokeWidth: 1, fill: palette[i % palette.length] }}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
                animationEasing="ease-out"
              />
            ))}
          </LineChart>
        );

      case "area":
        return (
          <AreaChart data={displayData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey={x} tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Area
                key={field}
                type="linear"
                dataKey={field}
                stroke={palette[i % palette.length]}
                strokeWidth={1.5}
                fill={palette[i % palette.length]}
                fillOpacity={hiddenKeys.has(field) ? 0 : 0.35}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
                animationEasing="ease-out"
              />
            ))}
          </AreaChart>
        );

      case "streamgraph":
        // Recharts' stackOffset="wiggle" produces the classic ThemeRiver /
        // streamgraph silhouette centered on zero instead of stacking from
        // the baseline.
        return (
          <AreaChart data={displayData} stackOffset="wiggle" margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey={x} tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Area
                key={field}
                type="basis"
                dataKey={field}
                stackId="stream"
                stroke={palette[i % palette.length]}
                strokeWidth={1}
                fill={palette[i % palette.length]}
                fillOpacity={hiddenKeys.has(field) ? 0 : 0.85}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
              />
            ))}
          </AreaChart>
        );

      case "scatter": {
        // Give each series its own normalized {x, value} dataset. A shared
        // YAxis with a single dataKey would otherwise position every
        // series at the SAME point (the first y field's value), so later
        // series silently draw on top of earlier ones.
        const seriesData = yFields.map((field) =>
          displayData.map((d) => ({ x: d[x], value: parseNumeric(d[field]) }))
        );
        return (
          <ScatterChart margin={{ top: 24, right: 24, left: 8, bottom: 60 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" />
            <XAxis
              dataKey="x"
              name={x}
              type="category"
              allowDuplicatedCategory={false}
              tick={{ ...axisStyle, fontSize: 10 }}
              axisLine={axisLine}
              tickLine={tickLine}
              angle={-40}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis dataKey="value" name="value" tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={tooltipStyle} />
            {yFields.map((field, i) => (
              <Scatter
                key={field}
                name={field}
                data={hiddenKeys.has(field) ? [] : seriesData[i]}
                fill={palette[i % palette.length]}
                stroke="#000000"
                strokeWidth={0.5}
                shape="circle"
                xAxisId={0}
                yAxisId={0}
                dataKey="value"
                isAnimationActive={true}
                animationDuration={500}
              />
            ))}
          </ScatterChart>
        );
      }

      case "bubble": {
        // Same per-series normalization as scatter, plus a z (size) field —
        // the third y field if given, else the same field used for y so
        // bubbles at least scale with magnitude.
        const zField = yFields[2] || yFields[1] || yFields[0];
        const seriesData = yFields.map((field) =>
          displayData.map((d) => ({ x: d[x], value: parseNumeric(d[field]), z: parseNumeric(d[zField]) }))
        );
        return (
          <ScatterChart margin={{ top: 24, right: 24, left: 8, bottom: 60 }} {...options}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" />
            <XAxis
              dataKey="x"
              name={x}
              type="category"
              allowDuplicatedCategory={false}
              tick={{ ...axisStyle, fontSize: 10 }}
              axisLine={axisLine}
              tickLine={tickLine}
              angle={-40}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis dataKey="value" name="value" tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <ZAxis dataKey="z" range={[60, 800]} name={zField} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={tooltipStyle} />
            {yFields.map((field, i) => (
              <Scatter
                key={field}
                name={field}
                data={hiddenKeys.has(field) ? [] : seriesData[i]}
                fill={palette[i % palette.length]}
                fillOpacity={0.6}
                stroke="#000000"
                strokeWidth={0.5}
                shape="circle"
                xAxisId={0}
                yAxisId={0}
                dataKey="value"
                isAnimationActive={true}
                animationDuration={500}
              />
            ))}
          </ScatterChart>
        );
      }

      case "histogram": {
        // Bin the first y field's numeric values into ~12 equal-width
        // buckets and render as a bar chart of counts per bucket.
        const values = displayData.map((d) => parseNumeric(d[yFields[0]])).filter((v) => Number.isFinite(v));
        const binCount = Math.min(12, Math.max(5, Math.round(Math.sqrt(values.length))));
        const min = Math.min(...values), max = Math.max(...values);
        const width = (max - min) / binCount || 1;
        const bins = Array.from({ length: binCount }, (_, i) => {
          const lo = min + i * width, hi = lo + width;
          return { label: `${formatAxisNumber(lo)}–${formatAxisNumber(hi)}`, count: 0 };
        });
        values.forEach((v) => {
          const idx = Math.min(binCount - 1, Math.floor((v - min) / width));
          if (bins[idx]) bins[idx].count += 1;
        });
        return (
          <BarChart data={bins} margin={{ top: 24, right: 24, left: 8, bottom: 70 }}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="label" tick={{ ...axisStyle, fontSize: 10 }} axisLine={axisLine} tickLine={tickLine} angle={-40} textAnchor="end" height={80} interval={0} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="count" fill={palette[0]} stroke="#000000" strokeWidth={0.75} isAnimationActive={true} animationDuration={500}>
              <LabelList dataKey="count" position="top" style={{ fontFamily: MPL_FONT, fontSize: 10, fill: "#262626" }} />
            </Bar>
          </BarChart>
        );
      }

      case "treemap": {
        const treeData = displayData.map((d, i) => ({
          name: String(d[x]),
          size: Math.max(parseNumeric(d[yFields[0]]), 0),
          fill: palette[i % palette.length],
        })).filter((d) => d.size > 0);
        return (
          <Treemap
            data={treeData}
            dataKey="size"
            nameKey="name"
            stroke="#fff"
            isAnimationActive={true}
            animationDuration={500}
            content={({ x: tx, y: ty, width, height, name, fill }) =>
              width > 0 && height > 0 ? (
                <g>
                  <rect x={tx} y={ty} width={width} height={height} fill={fill} stroke="#fff" strokeWidth={2} />
                  {width > 40 && height > 20 && (
                    <text x={tx + 6} y={ty + 16} fontSize={11} fontFamily={MPL_FONT} fill="#fff">
                      {name && name.length > Math.floor(width / 7) ? name.slice(0, Math.floor(width / 7)) + "…" : name}
                    </text>
                  )}
                </g>
              ) : null
            }
          >
            {treeData.map((d, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
          </Treemap>
        );
      }

      case "funnel": {
        const funnelData = displayData
          .map((d, i) => ({ name: String(d[x]), value: parseNumeric(d[yFields[0]]), fill: palette[i % palette.length] }))
          .filter((d) => d.value >= 0)
          .sort((a, b) => b.value - a.value);
        return (
          <FunnelChart margin={{ top: 24, right: 60, left: 60, bottom: 24 }}>
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            <Funnel data={funnelData} dataKey="value" nameKey="name" isAnimationActive={true} animationDuration={500}>
              <LabelList position="right" dataKey="name" fill="#262626" stroke="none" fontFamily={MPL_FONT} fontSize={11} />
              {funnelData.map((d, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
            </Funnel>
          </FunnelChart>
        );
      }

      case "radar": {
        // One axis per category (x), one polygon per y field.
        return (
          <RadarChart data={displayData} outerRadius={130}>
            <PolarGrid stroke="#d0d0d0" />
            <PolarAngleAxis dataKey={x} tick={{ ...axisStyle, fontSize: 10 }} />
            <PolarRadiusAxis tick={axisStyle} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
            {yFields.map((field, i) => (
              <Radar
                key={field}
                name={field}
                dataKey={field}
                stroke={palette[i % palette.length]}
                fill={palette[i % palette.length]}
                fillOpacity={hiddenKeys.has(field) ? 0 : 0.3}
                hide={hiddenKeys.has(field)}
                isAnimationActive={true}
                animationDuration={500}
              />
            ))}
          </RadarChart>
        );
      }

      case "polar_area": {
        // Recharts has no dedicated polar-area/rose-chart primitive; a
        // RadialBarChart with one bar per category is the closest faithful
        // equivalent (each category gets its own ring sized by value).
        const polarData = displayData.map((d, i) => ({
          name: String(d[x]),
          value: parseNumeric(d[yFields[0]]),
          fill: palette[i % palette.length],
        }));
        return (
          <RadialBarChart data={polarData} innerRadius="15%" outerRadius="100%" startAngle={90} endAngle={-270}>
            <RadialBar dataKey="value" background isAnimationActive={true} animationDuration={500}>
              {polarData.map((d, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
            </RadialBar>
            <Legend
              iconSize={10}
              layout="vertical"
              verticalAlign="middle"
              align="right"
              wrapperStyle={{ fontFamily: MPL_FONT, fontSize: 11 }}
              payload={polarData.map((d, i) => ({ value: d.name, type: "square", color: palette[i % palette.length] }))}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatAxisNumber(value)} />
          </RadialBarChart>
        );
      }

      case "waterfall": {
        // Running total across categories: each bar's base is the prior
        // cumulative total (rendered transparent), and the visible delta
        // is colored green for increases, red for decreases.
        let cumulative = 0;
        const wfData = displayData.map((d) => {
          const delta = parseNumeric(d[yFields[0]]);
          const start = cumulative;
          cumulative += delta;
          return {
            name: String(d[x]),
            base: Math.min(start, cumulative),
            delta: Math.abs(delta),
            isIncrease: delta >= 0,
            end: cumulative,
          };
        });
        return (
          <ComposedChart data={wfData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="name" tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => (name === "delta" ? [formatAxisNumber(value), "change"] : [formatAxisNumber(value), name])} />
            <Bar dataKey="base" stackId="wf" fill="transparent" isAnimationActive={false} />
            <Bar dataKey="delta" stackId="wf" isAnimationActive={true} animationDuration={500}>
              {wfData.map((d, i) => (
                <Cell key={i} fill={d.isIncrease ? "#2CA02C" : "#D62728"} stroke="#000" strokeWidth={0.75} />
              ))}
              <LabelList dataKey="end" position="top" formatter={formatAxisNumber} style={{ fontFamily: MPL_FONT, fontSize: 10, fill: "#262626" }} />
            </Bar>
          </ComposedChart>
        );
      }

      case "candlestick": {
        // Expects open/high/low/close columns (auto-detected by common
        // naming); x is the date/period column. Rendered via a custom Bar
        // shape that draws the high-low wick and open-close body.
        const row0 = displayData[0] || {};
        const openF = findField(row0, ["open", "o"]);
        const highF = findField(row0, ["high", "h"]);
        const lowF = findField(row0, ["low", "l"]);
        const closeF = findField(row0, ["close", "c"]);
        if (!openF || !highF || !lowF || !closeF) {
          return null; // handled by outer empty-state check below
        }
        const cData = displayData.map((d) => ({
          name: String(d[x]),
          open: parseNumeric(resolveFieldValue(d, openF)),
          high: parseNumeric(resolveFieldValue(d, highF)),
          low: parseNumeric(resolveFieldValue(d, lowF)),
          close: parseNumeric(resolveFieldValue(d, closeF)),
        }));
        const allVals = cData.flatMap((d) => [d.open, d.high, d.low, d.close]);
        const domainMin = Math.min(...allVals), domainMax = Math.max(...allVals);
        const CandleShape = (props) => {
          const { x: cx, width, y, height, payload, yAxis } = props;
          if (!yAxis || typeof yAxis.scale !== "function") return null;
          const scale = yAxis.scale;
          const isUp = payload.close >= payload.open;
          const color = isUp ? "#2CA02C" : "#D62728";
          const bodyTop = scale(Math.max(payload.open, payload.close));
          const bodyBottom = scale(Math.min(payload.open, payload.close));
          const wickTop = scale(payload.high);
          const wickBottom = scale(payload.low);
          const cx2 = cx + width / 2;
          return (
            <g>
              <line x1={cx2} y1={wickTop} x2={cx2} y2={wickBottom} stroke={color} strokeWidth={1} />
              <rect x={cx} y={bodyTop} width={width} height={Math.max(1, bodyBottom - bodyTop)} fill={color} stroke={color} />
            </g>
          );
        };
        return (
          <ComposedChart data={cData} margin={{ top: 24, right: 24, left: 8, bottom: manyCategories ? 60 : 24 }}>
            <CartesianGrid stroke="#d0d0d0" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="name" tick={{ ...axisStyle, ...xAxisProps }} axisLine={axisLine} tickLine={tickLine} {...xAxisProps} />
            <YAxis domain={[domainMin * 0.98, domainMax * 1.02]} tick={axisStyle} axisLine={axisLine} tickLine={tickLine} tickFormatter={formatAxisNumber} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, name) => [formatAxisNumber(value), name]}
            />
            <Bar dataKey="high" shape={CandleShape} isAnimationActive={false} />
          </ComposedChart>
        );
      }

      default:
        return <div>Unsupported chart type: {type}</div>;
    }
  };

  if (type === "candlestick") {
    const row0 = displayData[0] || {};
    const hasOHLC = ["open", "high", "low", "close"].every((k) => findField(row0, [k]));
    if (!hasOHLC) {
      return emptyState("Couldn't find open/high/low/close columns for the candlestick chart.");
    }
  }

  return wrap(
    <div className="mpl-plot-area" style={{ width: "100%", height: 420 }}>
      <div style={{ minWidth: computedMinWidth, height: "100%" }}>
        <ResponsiveContainer>{renderChart()}</ResponsiveContainer>
      </div>
    </div>,
    ["bar", "grouped_bar", "stacked_bar", "horizontal_bar", "line", "area", "streamgraph", "waterfall"].includes(type)
      ? renderSeriesLegend()
      : ["scatter", "bubble", "radar"].includes(type)
        ? renderSeriesLegend()
        : null
  );
}