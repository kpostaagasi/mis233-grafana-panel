import {
  INTERVAL_Z,
  analyzeSeries,
  buildInsight,
  describeTrend,
  detectAnomalies,
  fitHolt,
  forecast,
  robustSigma,
} from './forecast';

const line = (n: number, start: number, slope: number) => Array.from({ length: n }, (_, i) => start + slope * i);
// Deterministic small noise so the tests do not depend on Math.random.
const noisy = (values: number[]) => values.map((v, i) => v + ((i * 7) % 5) * 0.2 - 0.4);

describe('robustSigma', () => {
  it('is 0 for an empty list and for constant values', () => {
    expect(robustSigma([])).toBe(0);
    expect(robustSigma([3, 3, 3])).toBe(0);
  });

  it('ignores a single huge outlier', () => {
    const base = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    // The ordinary standard deviation of this list would be above 300.
    expect(robustSigma([...base, 1000])).toBeLessThan(5);
    expect(robustSigma(base)).toBeCloseTo(1.4826 * 2, 6);
  });
});

describe('fitHolt', () => {
  it('needs at least 5 points', () => {
    expect(fitHolt([1, 2, 3, 4])).toBeNull();
    expect(fitHolt([1, 2, 3, 4, 5])).not.toBeNull();
  });

  it('learns the slope of a straight line', () => {
    const model = fitHolt(line(30, 10, 2))!;
    expect(model.trend).toBeCloseTo(2, 5);
    expect(model.level).toBeCloseTo(10 + 2 * 29, 5);
    expect(model.predictions[0]).toBeNull();
    expect(model.residuals.length).toBe(30);
  });

  it('picks smoothing factors from the grid', () => {
    const model = fitHolt(noisy(line(40, 0, 1)))!;
    expect(model.alpha).toBeGreaterThan(0);
    expect(model.alpha).toBeLessThan(1);
    expect(model.beta).toBeGreaterThan(0);
    expect(model.beta).toBeLessThanOrEqual(0.5);
  });
});

describe('forecast', () => {
  it('extends the trend and widens the interval with the horizon', () => {
    const model = fitHolt(noisy(line(40, 0, 1)))!;
    const fc = forecast(model, 5);
    expect(fc).toHaveLength(5);
    expect(fc[4].value).toBeGreaterThan(fc[0].value);
    const width = (i: number) => fc[i].upper - fc[i].lower;
    expect(width(4)).toBeGreaterThan(width(0));
    expect(width(0)).toBeCloseTo(2 * INTERVAL_Z * model.sigma, 6);
    expect(width(3)).toBeCloseTo(2 * INTERVAL_Z * model.sigma * 2, 6);
  });

  it('returns nothing for a zero horizon', () => {
    expect(forecast(fitHolt(line(10, 0, 1))!, 0)).toEqual([]);
  });
});

describe('detectAnomalies', () => {
  const values = noisy(line(40, 20, 0.5));
  values[25] += 30;

  it('flags a spike and reports the expected value', () => {
    const model = fitHolt(values)!;
    const anomalies = detectAnomalies(values, model, 3);
    expect(anomalies.map((a) => a.index)).toContain(25);
    const spike = anomalies.find((a) => a.index === 25)!;
    expect(spike.value).toBeCloseTo(values[25], 6);
    expect(spike.expected).toBeLessThan(spike.value - 15);
    expect(spike.score).toBeGreaterThan(3);
  });

  it('flags the spike only once instead of the points after it', () => {
    const model = fitHolt(values)!;
    expect(detectAnomalies(values, model, 3).map((a) => a.index)).toEqual([25]);
  });

  it('flags fewer points when the threshold is higher', () => {
    const model = fitHolt(values)!;
    expect(detectAnomalies(values, model, 5).length).toBeLessThanOrEqual(detectAnomalies(values, model, 1.5).length);
  });

  it('finds nothing in a perfectly regular series', () => {
    const regular = line(20, 0, 1);
    expect(detectAnomalies(regular, fitHolt(regular)!, 3)).toEqual([]);
  });
});

describe('insight text', () => {
  it('describes a rising series with its forecast', () => {
    const values = noisy(line(30, 0, 2));
    const result = analyzeSeries(values, 5, 3)!;
    expect(describeTrend(result.model)).toBe('rising');
    expect(result.insight).toMatch(/^Trend: rising \(\+/);
    expect(result.insight).toContain('Next 5: about');
    expect(result.insight).toContain('95% range');
  });

  it('describes a falling series', () => {
    expect(describeTrend(fitHolt(noisy(line(30, 100, -3)))!)).toBe('falling');
  });

  it('mentions the latest anomaly', () => {
    const model = fitHolt(line(10, 0, 1))!;
    const text = buildInsight(model, [{ index: 6, value: 40, expected: 6, score: 9 }], []);
    expect(text).toContain('1 anomaly, latest #7: 40 vs expected 6.');
  });

  it('returns null when there are too few points', () => {
    expect(analyzeSeries([1, 2], 5, 3)).toBeNull();
  });
});
