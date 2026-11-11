import type { Brand, ChartSpec } from "../types";

/** "primary" and "accent" name the brand's colours; anything else is used as given. */
export function seriesColor(color: string | undefined, brand: Brand, index: number): string {
  if (color === "primary" || (!color && index === 0)) return brand.primary;
  if (color === "accent" || (!color && index === 1)) return brand.accent;
  return color ?? brand.muted;
}

function niceMax(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * magnitude >= value) ?? 10;
  return step * magnitude;
}

export function compact(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

type Point = [number, number];

/** A smooth curve through the points (Catmull-Rom as cubic Béziers). */
function smooth(points: Point[]): string {
  return points
    .map((point, index) => {
      if (index === 0) return `M${point[0].toFixed(1)},${point[1].toFixed(1)}`;
      const p0 = points[index - 2] ?? points[index - 1] ?? point;
      const p1 = points[index - 1] ?? point;
      const p3 = points[index + 1] ?? point;
      const c1: Point = [p1[0] + (point[0] - p0[0]) / 6, p1[1] + (point[1] - p0[1]) / 6];
      const c2: Point = [point[0] - (p3[0] - p1[0]) / 6, point[1] - (p3[1] - p1[1]) / 6];
      return `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${point[0].toFixed(1)},${point[1].toFixed(1)}`;
    })
    .join(" ");
}

interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
  max: number;
}

function axes(chart: ChartSpec, frame: Frame, brand: Brand, xAt: (index: number) => number): string {
  const ticks = [0, 1, 2, 3, 4].map((step) => {
    const y = frame.top + frame.height - (step / 4) * frame.height;
    return `<line x1="${frame.left}" x2="${frame.left + frame.width}" y1="${y}" y2="${y}" stroke="${brand.line}" ${step === 0 ? "" : 'stroke-dasharray="3 4"'}/><text x="${frame.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="${brand.muted}">${compact((frame.max * step) / 4)}</text>`;
  });
  const every = chart.labels.length > 9 ? 2 : 1;
  const labels = chart.labels.map((label, index) =>
    index % every === 0 ? `<text x="${xAt(index)}" y="${frame.top + frame.height + 20}" text-anchor="middle" font-size="11" fill="${brand.muted}">${label}</text>` : "",
  );
  return ticks.join("") + labels.join("");
}

export function areaChart(chart: ChartSpec, brand: Brand, width: number, height: number): string {
  const frame: Frame = { left: 44, top: 12, width: width - 56, height: height - 40, max: 0 };
  frame.max = niceMax(Math.max(...chart.series.flatMap((series) => series.values)) * 1.08);
  const xAt = (index: number) => frame.left + (index / Math.max(chart.labels.length - 1, 1)) * frame.width;
  const yAt = (value: number) => frame.top + frame.height - (value / frame.max) * frame.height;
  const lines = chart.series.map((series, index) => {
    const color = seriesColor(series.color, brand, index);
    const points = series.values.map((value, i): Point => [xAt(i), yAt(value)]);
    const path = smooth(points);
    const last = points[points.length - 1] ?? [0, 0];
    if (index > 0) return `<path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/>`;
    const base = frame.top + frame.height;
    return `<defs><linearGradient id="ag${index}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      <path d="${path} L${last[0]},${base} L${frame.left},${base} Z" fill="url(#ag${index})"/>
      <path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="9" fill="${color}" opacity=".15"/><circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${brand.surface}" stroke="${color}" stroke-width="2.5"/>`;
  });
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="inherit">${axes(chart, frame, brand, xAt)}${lines.reverse().join("")}</svg>`;
}

export function barChart(chart: ChartSpec, brand: Brand, width: number, height: number): string {
  const stacked = chart.kind === "stacked";
  const totals = chart.labels.map((_, i) => chart.series.reduce((sum, series) => sum + (series.values[i] ?? 0), 0));
  const peak = stacked ? Math.max(...totals) : Math.max(...chart.series.flatMap((series) => series.values));
  const frame: Frame = { left: 44, top: 12, width: width - 56, height: height - 40, max: niceMax(peak * 1.08) };
  const group = frame.width / chart.labels.length;
  const xAt = (index: number) => frame.left + group * index + group / 2;
  const scale = (value: number) => (value / frame.max) * frame.height;
  const base = frame.top + frame.height;
  const bars = chart.labels.map((_, i) => {
    if (stacked) {
      const barWidth = Math.min(28, group * 0.5);
      let top = base;
      return chart.series
        .map((series, s) => {
          const h = scale(series.values[i] ?? 0);
          top -= h;
          const rounded = s === chart.series.length - 1 ? 'rx="5"' : "";
          return `<rect x="${xAt(i) - barWidth / 2}" y="${top}" width="${barWidth}" height="${Math.max(h - 2, 0)}" ${rounded} fill="${seriesColor(series.color, brand, s)}"/>`;
        })
        .join("");
    }
    const barWidth = Math.min(20, (group * 0.62) / chart.series.length);
    return chart.series
      .map((series, s) => {
        const h = scale(series.values[i] ?? 0);
        const x = xAt(i) - (barWidth * chart.series.length) / 2 + s * (barWidth + 3);
        return `<rect x="${x}" y="${base - h}" width="${barWidth}" height="${h}" rx="5" fill="${seriesColor(series.color, brand, s)}"/>`;
      })
      .join("");
  });
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="inherit">${axes(chart, frame, brand, xAt)}${bars.join("")}</svg>`;
}

export function donut(segments: { value: number; color: string }[], size: number, thickness: number, track: string): string {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  let offset = 0;
  const arcs = segments.map((segment) => {
    const length = (segment.value / total) * circumference;
    const arc = `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${segment.color}" stroke-width="${thickness}" stroke-dasharray="${Math.max(length - 3, 0)} ${circumference}" stroke-dashoffset="${-offset}" stroke-linecap="round"/>`;
    offset += length;
    return arc;
  });
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${track}" stroke-width="${thickness}"/>${arcs.join("")}</svg>`;
}

export function sparkline(values: number[], color: string, width = 96, height = 32): string {
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, i): Point => [(i / Math.max(values.length - 1, 1)) * (width - 4) + 2, height - 3 - ((value - min) / range) * (height - 6)]);
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path d="${smooth(points)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`;
}

/** A ring showing one share, for progress and compliance figures. */
export function ring(percent: number, size: number, thickness: number, color: string, track: string): string {
  return donut(
    [
      { value: percent, color },
      { value: 100 - percent, color: "transparent" },
    ],
    size,
    thickness,
    track,
  );
}
