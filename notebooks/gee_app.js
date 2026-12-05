// ===== Deforestation Monitor =====
var district = ee.FeatureCollection('WM/geoLab/geoBoundaries/600/ADM2')
  .filter(ee.Filter.eq('shapeGroup', 'UZB'))
  .filterBounds(ee.Geometry.Point([70.03, 41.56]));
var roi = district.geometry();
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');

// ---------- Data ----------
// L1C collection, because it covers summer 2018
function composite(year) {
  return ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterBounds(roi)
    .filterDate(year + '-07-01', year + '-09-01')
    .linkCollection(csPlus, ['cs_cdf'])
    .map(function(img) {
      return img.updateMask(img.select('cs_cdf').gte(0.6));
    })
    .median().clip(roi);
}
function getNDVI(year) {
  return composite(year).normalizedDifference(['B8', 'B4']).rename('NDVI');
}

// Any place that was ever water, plus a 60 m shoreline buffer
var water = ee.Image('JRC/GSW1_4/GlobalSurfaceWater')
  .select('max_extent').unmask(0)
  .focalMax(60, 'circle', 'meters');

function dw(year) {
  return ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
    .filterBounds(roi)
    .filterDate(year + '-06-01', year + '-09-01')
    .select('label').mode();
}

// ---------- Loss detection ----------
function getLoss(y1, y2) {
  var a = getNDVI(y1), b = getNDVI(y2);
  var trees = dw('2018').eq(1);                    // 1 = trees
  var notWater = dw(y1).neq(0).and(dw(y2).neq(0)); // 0 = water
  return a.gt(0.4).and(b.subtract(a).lt(-0.2))
    .updateMask(water.not())
    .updateMask(trees)
    .updateMask(notWater)
    .selfMask().rename('loss');
}
// Same filtered result for map, table and export (at least 10 pixels at 30 m)
function getCleanLoss(y1, y2) {
  var loss = getLoss(y1, y2).reproject({crs: 'EPSG:32642', scale: 30});
  return loss.updateMask(loss.connectedPixelCount(20, true).gte(10));
}
function getPolygons(y1, y2) {
  return getCleanLoss(y1, y2).reduceToVectors({geometry: roi, crs: 'EPSG:32642',
      scale: 30, geometryType: 'polygon', maxPixels: 1e10, tileScale: 8})
    .map(function(f) {
      return f.set({year_from: y1, year_to: y2,
                    area_ha: f.geometry().area(1).divide(10000)});
    });
}

// ---------- Layout: swipe comparison ----------
var leftMap = ui.Map(), rightMap = ui.Map();
ui.Map.Linker([leftMap, rightMap]);
leftMap.setControlVisibility({all: false, zoomControl: true});
rightMap.setControlVisibility({all: false, layerList: true, scaleControl: true});
var split = ui.SplitPanel({firstPanel: leftMap, secondPanel: rightMap,
                           wipe: true, style: {stretch: 'both'}});
var panel = ui.Panel({style: {width: '340px'}});
ui.root.setLayout(ui.Panel.Layout.flow('horizontal'));
ui.root.widgets().reset([panel, split]);

// ---------- Widgets ----------
var years = ['2018','2019','2020','2021','2022','2023','2024','2025','2026'];
var ndviVis = {min: 0, max: 0.8, palette: ['brown', 'yellow', 'green']};
var rgbVis = {bands: ['B4', 'B3', 'B2'], min: 0, max: 3000, gamma: 1.2};
var startSelect = ui.Select({items: years, value: '2018', onChange: show});
var endSelect = ui.Select({items: years, value: '2025', onChange: show});
var message = ui.Label('', {color: 'red'});
var links = ui.Panel(), table = ui.Panel(), patches = ui.Panel(), info = ui.Panel();
var request = 0; // ignores results that arrive after the years change

function valid() {
  var ok = Number(startSelect.getValue()) < Number(endSelect.getValue());
  message.setValue(ok ? '' : 'Start year must be earlier than end year');
  return ok;
}

function show() {
  request++;
  leftMap.layers().reset([]);
  rightMap.layers().reset([]);
  links.clear(); patches.clear(); info.clear();
  if (!valid()) return;
  var y1 = startSelect.getValue(), y2 = endSelect.getValue();
  var loss = getLoss(y1, y2); // fast preview; table and export use the filtered result
  var outline = ee.Image().paint(district, 1, 2);
  [[leftMap, y1, 'BEFORE ', 'bottom-left'],
   [rightMap, y2, 'AFTER ', 'bottom-right']].forEach(function(s) {
    var m = s[0], y = s[1];
    m.addLayer(composite(y), rgbVis, 'RGB ' + y);
    m.addLayer(getNDVI(y),
ndviVis, 'NDVI ' + y, false);
    m.addLayer(loss, {palette: ['ff0000']}, 'Possible loss (preview)');
    m.addLayer(outline, {palette: ['0000ff']}, 'District');
    m.widgets().reset([ui.Label(s[2] + y, {position: s[3], fontWeight: 'bold'})]);
  });
  rightMap.add(legend());
}

// ---------- Legend ----------
function legend() {
  var box = ui.Panel({style: {position: 'top-left', padding: '6px'}});
  [['ff0000', 'Possible loss'], ['0000ff', 'District boundary'],
   ['008000', 'NDVI high (vegetation)'], ['ffff00', 'NDVI medium'],
   ['a52a2a', 'NDVI low']].forEach(function(i) {
    box.add(ui.Panel([
      ui.Label('', {backgroundColor: '#' + i[0], padding: '7px', margin: '2px 6px 2px 0'}),
      ui.Label(i[1], {margin: '2px 0', fontSize: '12px'})
    ], ui.Panel.Layout.flow('horizontal')));
  });
  return box;
}

// ---------- Click inspector ----------
function inspect(c) {
  if (!valid()) return;
  var y1 = startSelect.getValue(), y2 = endSelect.getValue(), id = request;
  info.clear();
  info.add(ui.Label('Reading point...'));
  getNDVI(y1).rename('before')
    .addBands(getNDVI(y2).rename('after'))
    .addBands(getCleanLoss(y1, y2).unmask(0))
    .reduceRegion({reducer: ee.Reducer.first(),
                   geometry: ee.Geometry.Point([c.lon, c.lat]),
                   crs: 'EPSG:32642', scale: 30})
    .evaluate(function(v, error) {
      if (id !== request) return;
      info.clear();
      if (error) { info.add(ui.Label('Error: ' + error)); return; }
      function fmt(x) { return (x === null || x === undefined) ? 'no data' : x.toFixed(2); }
      info.add(ui.Label('Lat ' + c.lat.toFixed(5) + ', Lon ' + c.lon.toFixed(5)));
      info.add(ui.Label('NDVI ' + y1 + ': ' + fmt(v.before) + ' | NDVI ' + y2 + ': ' + fmt(v.after)));
      info.add(ui.Label(v.loss === 1 ? 'Possible loss: YES' : 'Possible loss: NO'));
    });
}
leftMap.onClick(inspect);
rightMap.onClick(inspect);

// ---------- Largest patches ----------
var patchButton = ui.Button('Find 5 largest patches', function() {
  if (!valid()) return;
  var id = request;
  patches.clear();
  patches.add(ui.Label('Searching...'));
  getPolygons(startSelect.getValue(), endSelect.getValue())
    .sort('area_ha', false).limit(5)
    .map(function(f) {
      var p = f.geometry().centroid(1).coordinates();
      return ee.Feature(null, {ha: f.get('area_ha'), lon: p.get(0), lat: p.get(1)});
    })
    .evaluate(function(fc, error) {
      if (id !== request) return;
      patches.clear();
      if (error) { patches.add(ui.Label('Error: ' + error)); return; }
      if (!fc.features.length) { patches.add(ui.Label('No patches found')); return; }
      fc.features.forEach(function(f, i) {
        var p = f.properties;
                var pt = ee.Geometry.Point([p.lon, p.lat]);
        [leftMap, rightMap].forEach(function(m) {
          m.addLayer(pt, {color: 'ff00ff'}, 'Patch #' + (i + 1));
        });
        patches.add(ui.Button('#' + (i + 1) + ': ' + p.ha.toFixed(1) + ' ha', function() {
          rightMap.setCenter(p.lon, p.lat, 15);
        }));
      });
    });
});

// ---------- Export ----------
var exportButton = ui.Button('Prepare download', function() {
  if (!valid()) return;
  var y1 = startSelect.getValue(), y2 = endSelect.getValue(), id = request;
  var name = 'loss_' + y1 + '_' + y2;
  var fc = getPolygons(y1, y2);
  links.clear();
  var status = ui.Label('Preparing...');
  links.add(status);
  var pending = 2;
  [['geojson', 'GeoJSON'], ['shp', 'Shapefile (zip)']].forEach(function(f) {
    fc.getDownloadURL(f[0], null, name, function(url, error) {
      if (id !== request) return;
      links.add(url ? ui.Label('Download ' + f[1], {}, url)
                    : ui.Label(f[1] + ' failed. Try a shorter period: ' + error));
      pending--;
      if (pending === 0) status.setValue('');
    });
  });
});

// ---------- Summary table ----------
var tableButton = ui.Button('Show summary table', function() {
  table.clear();
  table.add(ui.Label('District | Years | Possible loss (ha)', {fontWeight: 'bold'}));
district.first().get('shapeName').evaluate(function(name) {
    for (var y = 2018; y < 2026; y++) addRow(name, String(y), String(y + 1));
    addRow(name, '2018', '2025');
    addRow(name, '2018', '2026');
  });
});

function addRow(name, y1, y2) {
  var prefix = name + ' | ' + y1 + '-' + y2 + ' | ';
  var row = ui.Label(prefix + '...');
  table.add(row);
  getCleanLoss(y1, y2).multiply(ee.Image.pixelArea()).divide(10000)
    .reduceRegion({reducer: ee.Reducer.sum(), geometry: roi, crs: 'EPSG:32642',
                   scale: 30, maxPixels: 1e10, tileScale: 8})
    .get('loss').evaluate(function(ha, error) {
      row.setValue(prefix + (error ? 'error: ' + error : Math.round(ha)));
    });
}

// ---------- Panel ----------
[ui.Label('Deforestation Monitor', {fontSize: '20px', fontWeight: 'bold'}),
 ui.Label('Start year:'), startSelect, ui.Label('End year:'), endSelect, message,
 ui.Label('Drag the slider to compare. Click the map to inspect a point.'),
 info, patchButton, patches, exportButton, links, tableButton, table,
 ui.Label('Results show possible loss and need validation.', {fontSize: '11px', color: 'gray'})
].forEach(function(w) { panel.add(w); });

rightMap.centerObject(roi, 10);
show();

Export.table.toDrive({
  collection: getPolygons('2018', '2025'),
  description: 'loss_2018_2025_geojson',
  fileFormat: 'GeoJSON'
});

Export.table.toDrive({
  collection: getPolygons('2018', '2025'),
  description: 'loss_2018_2025_shp',
  fileFormat: 'SHP'
});  
