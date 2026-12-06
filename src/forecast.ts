import { formatValue } from './utils';

/**
 * Holt's linear trend method (double exponential smoothing).
 * The level and trend are updated point by point, and the two smoothing factors are
 * chosen by a small grid search that minimises the one-step-ahead squared error.
 * A second, robust pass then clips each observation to the prediction +/- 3 sigma before
 * updating, so a single spike is flagged once instead of dragging the model with it.
 */
export interface HoltModel {
  alpha: number;
  beta: number;
  level: number;
  trend: number;
  /** Robust spread of the one-step-ahead errors (scaled MAD). */
  sigma: number;
  /** One-step-ahead prediction for every point; index 0 has no prediction. */
  predictions: Array<number | null>;
  residuals: Array<number | null>;
}

export interface ForecastPoint {
  step: number;
  value: number;
  lower: number;
  upper: number;
}

export interface Anomaly {
  index: number;
  value: number;
  expected: number;
  score: number;
}

export const MIN_POINTS_FOR_MODEL = 5;
const ALPHAS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const BETAS = [0.01, 0.05, 0.1, 0.2, 0.3, 0.5];
/** z value of a two-sided 95% interval. */
export const INTERVAL_Z = 1.96;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Robust standard deviation: 1.4826 x median absolute deviation, with the ordinary one as fallback. */
export function robustSigma(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const m = median(values);
  const mad = median(values.map((v) => Math.abs(v - m)));
  if (mad > 0) {
    return 1.4826 * mad;
  }
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
}

const CLIP_SIGMAS = 3;

function run(values: number[], alpha: number, beta: number, clip = Infinity) {
  let level = values[0];
  const k = Math.min(3, values.length - 1);
  let trend = (values[k] - values[0]) / k;
  const predictions: Array<number | null> = [null];
  let sse = 0;
  for (let t = 1; t < values.length; t++) {
    const predicted = level + trend;
    predictions.push(predicted);
    const error = values[t] - predicted;
    sse += error * error;
    const prevLevel = level;
    const observed = Math.min(Math.max(values[t], predicted - clip), predicted + clip);
    level = alpha * observed + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }
  return { level, trend, predictions, sse };
}

export function fitHolt(values: number[]): HoltModel | null {
  if (values.length < MIN_POINTS_FOR_MODEL) {
    return null;
  }
  let best: (ReturnType<typeof run> & { alpha: number; beta: number }) | null = null;
  for (const alpha of ALPHAS) {
    for (const beta of BETAS) {
      const result = run(values, alpha, beta);
      if (!best || result.sse < best.sse) {
        best = { ...result, alpha, beta };
      }
    }
  }
  if (!best) {
    return null;
  }
  const residualsOf = (predictions: Array<number | null>) =>
    predictions.map((p, i) => (p === null ? null : values[i] - p));
  const firstSigma = robustSigma(residualsOf(best.predictions).filter((r): r is number => r !== null));

  const robust = firstSigma > 0 ? run(values, best.alpha, best.beta, CLIP_SIGMAS * firstSigma) : best;
  const residuals = residualsOf(robust.predictions);
  const sigma = robustSigma(residuals.filter((r): r is number => r !== null)) || firstSigma;
  return {
    alpha: best.alpha,
    beta: best.beta,
    level: robust.level,
    trend: robust.trend,
    sigma,
    predictions: robust.predictions,
    residuals,
  };
}

/** Forecast the next `horizon` points with an interval that widens with the square root of the step. */
export function forecast(model: HoltModel, horizon: number, z = INTERVAL_Z): ForecastPoint[] {
  const points: ForecastPoint[] = [];
  for (let h = 1; h <= Math.max(0, Math.round(horizon)); h++) {
    const value = model.level + h * model.trend;
    const width = z * model.sigma * Math.sqrt(h);
    points.push({ step: h, value, lower: value - width, upper: value + width });
  }
  return points;
}

/** A point is an anomaly when its one-step-ahead error is larger than `sensitivity` robust standard deviations. */
export function detectAnomalies(values: number[], model: HoltModel, sensitivity: number): Anomaly[] {
  if (model.sigma <= 0) {
    return [];
  }
  const anomalies: Anomaly[] = [];
  model.residuals.forEach((r, index) => {
    const expected = model.predictions[index];
    if (r === null || expected === null) {
      return;
    }
    const score = Math.abs(r) / model.sigma;
    if (score > sensitivity) {
      anomalies.push({ index, value: values[index], expected, score });
    }
  });
  return anomalies;
}

export function describeTrend(model: HoltModel): 'rising' | 'falling' | 'flat' {
  if (Math.abs(model.trend) < 0.1 * Math.max(model.sigma, 1e-9)) {
    return 'flat';
  }
  return model.trend > 0 ? 'rising' : 'falling';
}

/** One short plain-English summary of the trend, the anomalies and the forecast. */
export function buildInsight(model: HoltModel, anomalies: Anomaly[], fc: ForecastPoint[]): string {
  const direction = describeTrend(model);
  const slope = `${model.trend >= 0 ? '+' : ''}${formatValue(model.trend)}`;
  const parts: string[] = [direction === 'flat' ? 'Trend: flat.' : `Trend: ${direction} (${slope} per point).`];
  if (anomalies.length === 0) {
    parts.push('No anomalies.');
  } else {
    const last = anomalies[anomalies.length - 1];
    const label = anomalies.length === 1 ? '1 anomaly' : `${anomalies.length} anomalies`;
    parts.push(
      `${label}, latest #${last.index + 1}: ${formatValue(last.value)} vs expected ${formatValue(last.expected)}.`
    );
  }
  if (fc.length > 0) {
    const end = fc[fc.length - 1];
    parts.push(
      `Next ${fc.length}: about ${formatValue(end.value)} (95% range ${formatValue(end.lower)} to ${formatValue(end.upper)}).`
    );
  }
  return parts.join(' ');
}

export interface Analysis {
  model: HoltModel;
  forecast: ForecastPoint[];
  anomalies: Anomaly[];
  insight: string;
}

export function analyzeSeries(values: number[], horizon: number, sensitivity: number): Analysis | null {
  const model = fitHolt(values);
  if (!model) {
    return null;
  }
  const fc = forecast(model, horizon);
  const anomalies = detectAnomalies(values, model, sensitivity);
  return { model, forecast: fc, anomalies, insight: buildInsight(model, anomalies, fc) };
}
