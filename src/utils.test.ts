import { FieldType, toDataFrame } from '@grafana/data';
import { computeStats, extractSeries, formatValue } from './utils';

const frame = (values: Array<number | null>, withTime = true) =>
  toDataFrame({
    fields: [
      ...(withTime ? [{ name: 'time', type: FieldType.time, values: values.map((_, i) => 1000 * (i + 1)) }] : []),
      { name: 'value', type: FieldType.number, values },
    ],
  });

describe('computeStats', () => {
  it('returns null for an empty list', () => {
    expect(computeStats([])).toBeNull();
  });

  it('calculates last, min, max, avg and count', () => {
    expect(computeStats([4, 10, 1, 5])).toEqual({ count: 4, last: 5, min: 1, max: 10, avg: 5 });
  });

  it('handles negative values and a single value', () => {
    expect(computeStats([-3, -1])).toEqual({ count: 2, last: -1, min: -3, max: -1, avg: -2 });
    expect(computeStats([7])).toEqual({ count: 1, last: 7, min: 7, max: 7, avg: 7 });
  });
});

describe('extractSeries', () => {
  it('returns null when there are no series', () => {
    expect(extractSeries([])).toBeNull();
  });

  it('returns null when the series has no numeric field', () => {
    const textOnly = toDataFrame({ fields: [{ name: 'label', type: FieldType.string, values: ['a', 'b'] }] });
    expect(extractSeries([textOnly])).toBeNull();
  });

  it('reads the numeric field together with its timestamps', () => {
    const result = extractSeries([frame([10, 20, 30])]);
    expect(result?.name).toBe('value');
    expect(result?.points).toEqual([
      { index: 0, value: 10, time: 1000 },
      { index: 1, value: 20, time: 2000 },
      { index: 2, value: 30, time: 3000 },
    ]);
  });

  it('skips null values and re-indexes the points', () => {
    const result = extractSeries([frame([1, null, 3])]);
    expect(result?.points.map((p) => p.value)).toEqual([1, 3]);
    expect(result?.points.map((p) => p.index)).toEqual([0, 1]);
  });

  it('works without a time field', () => {
    const result = extractSeries([frame([5, 6], false)]);
    expect(result?.points[0].time).toBeUndefined();
  });

  it('selects the series by 1-based number and clamps out-of-range numbers', () => {
    const series = [frame([1, 2]), frame([100, 200])];
    expect(extractSeries(series, 2)?.points[0].value).toBe(100);
    expect(extractSeries(series, 99)?.points[0].value).toBe(100);
    expect(extractSeries(series, 0)?.points[0].value).toBe(1);
  });
});

describe('formatValue', () => {
  it('keeps integers and rounds decimals to two places', () => {
    expect(formatValue(12)).toBe('12');
    expect(formatValue(3.14159)).toBe('3.14');
  });
});
