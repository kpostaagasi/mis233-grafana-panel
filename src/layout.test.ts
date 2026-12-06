import { computeLayout, sizeClassOf } from './layout';

const input = { fontSize: 13, hasSubtitle: true, showStats: true, showInsight: true, hasData: true };

describe('sizeClassOf', () => {
  it('classifies panel sizes', () => {
    expect(sizeClassOf(800, 400)).toBe('regular');
    expect(sizeClassOf(400, 400)).toBe('compact');
    expect(sizeClassOf(800, 200)).toBe('compact');
    expect(sizeClassOf(200, 400)).toBe('tiny');
    expect(sizeClassOf(800, 120)).toBe('tiny');
  });
});

describe('computeLayout', () => {
  it('shows every row on a large panel', () => {
    const layout = computeLayout({ ...input, width: 800, height: 400 });
    expect(layout.statsMode).toBe('full');
    expect(layout.fontSize).toBe(13);
    expect(layout.bannerFontSize).toBe(16);
    expect(layout.subtitleHeight).toBeGreaterThan(0);
    expect(layout.insightHeight).toBeGreaterThan(0);
    expect(layout.detailsHeight).toBeGreaterThan(0);
    expect(layout.showAxisLabels).toBe(true);
  });

  it('uses compact stats and smaller fonts on a medium panel', () => {
    const layout = computeLayout({ ...input, width: 400, height: 300 });
    expect(layout.statsMode).toBe('compact');
    expect(layout.fontSize).toBe(11);
  });

  it('keeps only the banner and the chart on a tiny panel', () => {
    const layout = computeLayout({ ...input, width: 200, height: 150 });
    expect(layout.sizeClass).toBe('tiny');
    expect(layout.statsMode).toBe('hidden');
    expect(layout.subtitleHeight + layout.toolbarHeight + layout.insightHeight + layout.detailsHeight).toBe(0);
    expect(layout.bannerHeight).toBeGreaterThan(0);
    expect(layout.bannerFontSize).toBeGreaterThanOrEqual(8);
    expect(layout.showAxisLabels).toBe(false);
  });

  it('drops optional rows until the chart has room', () => {
    const layout = computeLayout({ ...input, width: 800, height: 165 });
    expect(layout.bodyHeight).toBeGreaterThanOrEqual(40);
    expect(layout.bannerHeight).toBeGreaterThan(0);
    expect(layout.insightHeight).toBe(0);
  });

  it('never returns a negative body height', () => {
    expect(computeLayout({ ...input, width: 30, height: 10 }).bodyHeight).toBe(0);
  });

  it('fits all heights inside the panel', () => {
    for (const [w, h] of [
      [800, 400],
      [400, 300],
      [300, 180],
      [800, 165],
    ]) {
      const l = computeLayout({ ...input, width: w, height: h });
      const total =
        l.bannerHeight +
        l.subtitleHeight +
        l.statsHeight +
        l.toolbarHeight +
        l.insightHeight +
        l.detailsHeight +
        l.bodyHeight;
      expect(total).toBeLessThanOrEqual(h);
    }
  });
});
