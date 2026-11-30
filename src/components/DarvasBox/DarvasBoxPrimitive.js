/**
 * DarvasBoxPrimitive
 *
 * lightweight-charts v5 ISeriesPrimitive 구현체.
 * 기울어진 평행 채널을 평행사변형(상단 시작 → 상단 끝 → 하단 끝 → 하단 시작)으로 그리고,
 * 중심선을 점선으로 덧그린다. 시간·가격 좌표는 호출측이 넘긴 값을 캔버스 좌표로 변환한다.
 *
 * 사용법:
 *   const channels = new DarvasBoxPrimitive();
 *   candleSeries.attachPrimitive(channels);
 *   channels.setChannels([{ from, to, upperStart, upperEnd, lowerStart, lowerEnd,
 *                           midStart, midEnd, fill, stroke }]);
 */

const CENTER_DASH = [2, 3];
const EDGE_WIDTH = 1.5;
const CENTER_WIDTH = 1;
const PRICE_KEYS = ["upperStart", "upperEnd", "lowerStart", "lowerEnd", "midStart", "midEnd"];

/** 채널 한 개의 시간·가격 좌표를 캔버스 픽셀로 변환. 화면 밖이면 null. */
const toPixelPoints = (timeScale, series, channel) => {
  const x1 = timeScale.timeToCoordinate(channel.from);
  const x2 = timeScale.timeToCoordinate(channel.to);
  const prices = PRICE_KEYS.map((key) => series.priceToCoordinate(channel[key]));
  if (x1 === null || x2 === null || prices.includes(null)) return null;
  const [upperStart, upperEnd, lowerStart, lowerEnd, midStart, midEnd] = prices;
  return { x1, x2, upperStart, upperEnd, lowerStart, lowerEnd, midStart, midEnd };
};

class DarvasBoxRenderer {
  constructor(primitive) {
    this._p = primitive;
  }

  draw(target) {
    const { _chart: chart, _series: series, _channels: channels } = this._p;
    if (!chart || !series || channels.length === 0) return;

    target.useMediaCoordinateSpace((scope) => {
      const ctx = scope.context;
      const timeScale = chart.timeScale();

      ctx.save();
      channels.forEach((channel) => this._drawChannel(ctx, timeScale, series, channel));
      ctx.restore();
    });
  }

  _drawChannel(ctx, timeScale, series, channel) {
    const points = toPixelPoints(timeScale, series, channel);
    if (!points) return;
    const { x1, x2, upperStart, upperEnd, lowerStart, lowerEnd, midStart, midEnd } = points;

    ctx.beginPath();
    ctx.moveTo(x1, upperStart);
    ctx.lineTo(x2, upperEnd);
    ctx.lineTo(x2, lowerEnd);
    ctx.lineTo(x1, lowerStart);
    ctx.closePath();
    ctx.fillStyle = channel.fill;
    ctx.fill();
    ctx.strokeStyle = channel.stroke;
    ctx.lineWidth = EDGE_WIDTH;
    ctx.setLineDash([]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, midStart);
    ctx.lineTo(x2, midEnd);
    ctx.lineWidth = CENTER_WIDTH;
    ctx.setLineDash(CENTER_DASH);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

class DarvasBoxPrimitive {
  constructor() {
    this._channels = [];
    this._chart = null;
    this._series = null;
    this._requestUpdate = null;
    this._renderer = new DarvasBoxRenderer(this);
    // 캔들 뒤에 깔아야 봉을 가리지 않는다
    this._view = { renderer: () => this._renderer, zOrder: () => "bottom" };
  }

  attached({ chart, series, requestUpdate }) {
    this._chart = chart;
    this._series = series;
    this._requestUpdate = requestUpdate;
  }

  detached() {
    this._chart = null;
    this._series = null;
    this._requestUpdate = null;
  }

  updateAllViews() {}

  paneViews() {
    return [this._view];
  }

  /**
   * @param {Array<{from:string,to:string,upperStart:number,upperEnd:number,lowerStart:number,lowerEnd:number,midStart:number,midEnd:number,fill:string,stroke:string}>} channels
   */
  setChannels(channels = []) {
    this._channels = channels;
    if (this._requestUpdate) this._requestUpdate();
  }
}

export default DarvasBoxPrimitive;
