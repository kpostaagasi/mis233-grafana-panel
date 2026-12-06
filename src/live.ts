import { useEffect, useState } from 'react';
import { DataPoint } from './utils';

export type LiveStatus = 'off' | 'connecting' | 'open' | 'reconnecting' | 'error';

export interface LivePoint {
  time: number;
  value: number;
}

/**
 * Accepts a JSON text message such as {"time": 1733400000000, "value": 42.1}
 * ("timestamp" is accepted instead of "time"; a missing time means "now") or a bare number.
 */
export function parseLiveMessage(raw: unknown, now: () => number = Date.now): LivePoint | null {
  if (typeof raw !== 'string') {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed === 'number') {
    return Number.isFinite(parsed) ? { time: now(), value: parsed } : null;
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const value = Number(record.value);
  if (record.value === null || record.value === undefined || !Number.isFinite(value)) {
    return null;
  }
  const rawTime = record.time ?? record.timestamp;
  const time = rawTime === undefined ? now() : Number(rawTime);
  return { time: Number.isFinite(time) ? time : now(), value };
}

export function appendPoint(buffer: LivePoint[], point: LivePoint, max: number): LivePoint[] {
  const next = [...buffer, point];
  const limit = Math.max(1, Math.round(max));
  return next.length > limit ? next.slice(next.length - limit) : next;
}

export function toDataPoints(buffer: LivePoint[]): DataPoint[] {
  return buffer.map((p, index) => ({ index, value: p.value, time: p.time }));
}

/** Reconnect delay: 1s, 2s, 4s, 8s, then 10s at most. */
export function reconnectDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 10000);
}

export interface LiveState {
  points: LivePoint[];
  status: LiveStatus;
  error?: string;
}

export function useLiveData(enabled: boolean, url: string, maxPoints: number): LiveState {
  const [points, setPoints] = useState<LivePoint[]>([]);
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let socket: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let stopped = false;

    const scheduleReconnect = () => {
      if (stopped) {
        return;
      }
      setStatus('reconnecting');
      timer = setTimeout(connect, reconnectDelay(attempt));
      attempt += 1;
    };

    function connect() {
      if (stopped) {
        return;
      }
      setStatus('connecting');
      try {
        socket = new WebSocket(url);
      } catch (e) {
        setStatus('error');
        setError(e instanceof Error ? e.message : 'Invalid WebSocket URL');
        scheduleReconnect();
        return;
      }
      socket.onopen = () => {
        attempt = 0;
        setError(undefined);
        setStatus('open');
      };
      socket.onmessage = (event: MessageEvent) => {
        const point = parseLiveMessage(event.data);
        if (point) {
          setPoints((prev) => appendPoint(prev, point, maxPoints));
        }
      };
      socket.onerror = () => {
        setError(`Cannot reach ${url}`);
      };
      socket.onclose = () => {
        socket = null;
        scheduleReconnect();
      };
    }

    connect();

    return () => {
      stopped = true;
      if (timer) {
        clearTimeout(timer);
      }
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [enabled, url, maxPoints]);

  return enabled ? { points, status, error } : { points, status: 'off' };
}
