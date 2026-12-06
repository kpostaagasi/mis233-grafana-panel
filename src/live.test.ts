import { appendPoint, parseLiveMessage, reconnectDelay, toDataPoints } from './live';

const now = () => 1234;

describe('parseLiveMessage', () => {
  it('reads a JSON object with time and value', () => {
    expect(parseLiveMessage('{"time": 1000, "value": 42.5, "metric": "x"}', now)).toEqual({ time: 1000, value: 42.5 });
  });

  it('accepts "timestamp" and uses now when the time is missing', () => {
    expect(parseLiveMessage('{"timestamp": 5, "value": 1}', now)).toEqual({ time: 5, value: 1 });
    expect(parseLiveMessage('{"value": 7}', now)).toEqual({ time: 1234, value: 7 });
  });

  it('accepts a bare number', () => {
    expect(parseLiveMessage('3.5', now)).toEqual({ time: 1234, value: 3.5 });
  });

  it('rejects broken or non-numeric messages', () => {
    expect(parseLiveMessage('not json', now)).toBeNull();
    expect(parseLiveMessage('{"value": "abc"}', now)).toBeNull();
    expect(parseLiveMessage('{"value": null}', now)).toBeNull();
    expect(parseLiveMessage('{"time": 1}', now)).toBeNull();
    expect(parseLiveMessage('"text"', now)).toBeNull();
    expect(parseLiveMessage(new ArrayBuffer(4), now)).toBeNull();
  });
});

describe('appendPoint', () => {
  it('keeps only the newest points', () => {
    let buffer = [{ time: 1, value: 1 }];
    buffer = appendPoint(buffer, { time: 2, value: 2 }, 2);
    buffer = appendPoint(buffer, { time: 3, value: 3 }, 2);
    expect(buffer).toEqual([
      { time: 2, value: 2 },
      { time: 3, value: 3 },
    ]);
  });

  it('turns the buffer into indexed chart points', () => {
    expect(toDataPoints([{ time: 9, value: 4 }])).toEqual([{ index: 0, time: 9, value: 4 }]);
  });
});

describe('reconnectDelay', () => {
  it('backs off exponentially up to 10 seconds', () => {
    expect([0, 1, 2, 3, 4, 10].map(reconnectDelay)).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
  });
});
