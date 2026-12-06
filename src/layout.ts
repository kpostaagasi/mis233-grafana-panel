export type SizeClass = 'tiny' | 'compact' | 'regular';
export type StatsMode = 'full' | 'compact' | 'hidden';

export interface LayoutInput {
  width: number;
  height: number;
  fontSize: number;
  hasSubtitle: boolean;
  showStats: boolean;
  showInsight: boolean;
  hasData: boolean;
}

export interface Layout {
  sizeClass: SizeClass;
  fontSize: number;
  bannerFontSize: number;
  bannerHeight: number;
  subtitleHeight: number;
  statsMode: StatsMode;
  statsHeight: number;
  toolbarHeight: number;
  insightHeight: number;
  detailsHeight: number;
  bodyHeight: number;
  showAxisLabels: boolean;
}

const MIN_BODY = 40;

export function sizeClassOf(width: number, height: number): SizeClass {
  if (width < 260 || height < 160) {
    return 'tiny';
  }
  if (width < 450 || height < 260) {
    return 'compact';
  }
  return 'regular';
}

/**
 * Decides which rows the panel shows for its size. The author banner is always kept; the other rows
 * are dropped one by one (insight, details, subtitle, stats, toolbar) until the chart has room.
 */
export function computeLayout(input: LayoutInput): Layout {
  const sizeClass = sizeClassOf(input.width, input.height);
  const scale = sizeClass === 'regular' ? 1 : sizeClass === 'compact' ? 0.85 : 0.75;
  const fontSize = Math.max(9, Math.round(input.fontSize * scale));
  // The banner text is about 23 font-size units wide, so shrink it to fit narrow panels.
  const bannerFontSize = Math.max(8, Math.min(16, Math.floor((input.width - 12) / 23)));
  const bannerHeight = sizeClass === 'tiny' ? Math.max(bannerFontSize + 6, 16) : sizeClass === 'compact' ? 26 : 34;

  const rowHeight = fontSize + 10;
  let subtitleHeight = input.hasSubtitle && sizeClass !== 'tiny' ? rowHeight : 0;
  let statsMode: StatsMode =
    !input.showStats || !input.hasData || sizeClass === 'tiny'
      ? 'hidden'
      : sizeClass === 'compact'
        ? 'compact'
        : 'full';
  let statsHeight = statsMode === 'hidden' ? 0 : fontSize + 14;
  let toolbarHeight = input.hasData && sizeClass !== 'tiny' ? 26 : 0;
  let insightHeight = input.hasData && input.showInsight && sizeClass !== 'tiny' ? rowHeight : 0;
  let detailsHeight = input.hasData && sizeClass !== 'tiny' ? rowHeight : 0;

  const body = () =>
    input.height - bannerHeight - subtitleHeight - statsHeight - toolbarHeight - insightHeight - detailsHeight;

  if (body() < MIN_BODY) {
    insightHeight = 0;
  }
  if (body() < MIN_BODY) {
    detailsHeight = 0;
  }
  if (body() < MIN_BODY) {
    subtitleHeight = 0;
  }
  if (body() < MIN_BODY) {
    statsHeight = 0;
    statsMode = 'hidden';
  }
  if (body() < MIN_BODY) {
    toolbarHeight = 0;
  }

  return {
    sizeClass,
    fontSize,
    bannerFontSize,
    bannerHeight,
    subtitleHeight,
    statsMode,
    statsHeight,
    toolbarHeight,
    insightHeight,
    detailsHeight,
    bodyHeight: Math.max(body(), 0),
    showAxisLabels: input.width >= 260,
  };
}
