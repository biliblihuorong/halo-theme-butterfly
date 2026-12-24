const test = require('node:test');
const assert = require('node:assert/strict');
const {load} = require('../test-support/load.cjs');

test('actual tag chart registers all components and renders bar data', async () => {
  const echarts = await import('echarts/core.js');
  const {SVGRenderer} = await import('echarts/renderers.js');
  echarts.use(SVGRenderer);
  let rendered;
  const {Tags} = load('src/js/page/tags.js', ['Tags'], {
    document: {querySelector: () => ({})}, MainApp: {},
    loadChartModule: (specifier) => import(`${specifier}.js`),
    useChart(_, register) {
      rendered = (async () => {
        const options = await register(echarts);
        const chart = echarts.init(null, null, {renderer: 'svg', ssr: true, width: 800, height: 400});
        try {
          chart.setOption(options);
          assert.equal(chart.getModel().getSeriesByIndex(0).getData().count(), 2);
          const svg = chart.renderToSVGString();
          assert.match(svg, /Linux/);
          assert.match(svg, /Halo/);
        } finally {chart.dispose();}
      })();
    },
  });
  new Tags().chart([['Halo', 2], ['Linux', 3]]);
  await rendered;
});

async function archiveSeries(data) {
  let options;
  const {Archives} = load('src/js/page/archives.js', ['Archives'], {
    document: {querySelector: () => ({})}, MainApp: {data},
    loadChartModule: (specifier) => import(`${specifier}.js`),
    useChart(_, register) {options = register({use() {}});},
  });
  new Archives().run_chart();
  return JSON.parse(JSON.stringify((await options).series[0]));
}

test('archive chart runs from oldest to newest and shows months without posts as zero', async () => {
  // Halo 按新到旧返回归档，且只包含有文章的月份
  const series = await archiveSeries([
    {year: '2026', months: [{month: '02', count: 3}]},
    {year: '2025', months: [{month: '12', count: 1}, {month: '11', count: 2}]},
  ]);
  assert.deepEqual(series.data, [['2025-11', 2], ['2025-12', 1], ['2026-01', 0], ['2026-02', 3]]);
  assert.equal(series.symbol, 'none');
});

test('archive pages with a single month draw a visible point', async () => {
  const series = await archiveSeries([{year: '2019', months: [{month: '03', count: 1}]}]);
  assert.deepEqual(series.data, [['2019-03', 1]]);
  assert.equal(series.symbol, 'circle');
});
