import { DataFrame, FieldType } from '@grafana/data';

export interface DataPoint {
  index: number;
  value: number;
  time?: number;
}

export interface SeriesData {
  name: string;
  points: DataPoint[];
}

export interface Stats {
  count: number;
  last: number;
  min: number;
  max: number;
  avg: number;
}

/**
 * Picks the series at the given 1-based position and returns its first numeric field
 * (with the first time field, if any) as a list of plain points. Null and NaN values are skipped.
 */
export function extractSeries(series: DataFrame[], seriesNumber = 1): SeriesData | null {
  if (series.length === 0) {
    return null;
  }
  const position = Math.min(Math.max(Math.round(seriesNumber) || 1, 1), series.length) - 1;
  const frame = series[position];
  const valueField = frame.fields.find((f) => f.type === FieldType.number);
  if (!valueField) {
    return null;
  }
  const timeField = frame.fields.find((f) => f.type === FieldType.time);

  const points: DataPoint[] = [];
  for (let i = 0; i < valueField.values.length; i++) {
    const raw = valueField.values[i];
    if (raw === null || raw === undefined || Number.isNaN(Number(raw))) {
      continue;
    }
    const time = timeField ? Number(timeField.values[i]) : undefined;
    points.push({ index: points.length, value: Number(raw), time });
  }

  return { name: valueField.config.displayNameFromDS ?? valueField.name, points };
}

export function computeStats(values: number[]): Stats | null {
  if (values.length === 0) {
    return null;
  }
  let min = values[0];
  let max = values[0];
  let sum = 0;
  for (const v of values) {
    min = Math.min(min, v);
    max = Math.max(max, v);
    sum += v;
  }
  return { count: values.length, last: values[values.length - 1], min, max, avg: sum / values.length };
}

export function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
