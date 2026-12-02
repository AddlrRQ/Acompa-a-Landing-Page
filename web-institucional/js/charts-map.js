window.ChartsMap = (function () {
  const C = { primary: "#B8A4F8", danger: "#F4A6A6", success: "#6EE7B7", muted: "#9CA3AF", border: "#36364A", text: "#F3F4F6" };
  const TYPE_COLORS = { "Verbal": C.primary, "Seguimiento": C.success, "Físico": C.danger };
  const TILES = {
    esriBase: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    esriRef: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    osm: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attrEsri: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    attrOsm: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  };
  const charts = {};
  let map = null, circles = {}, onZoneClick = null, tileErrorNotified = false;

  Chart.defaults.color = C.muted;
  Chart.defaults.borderColor = C.border;
  Chart.defaults.font.family = '"Inter","Segoe UI",system-ui,sans-serif';

  const valueLabels = {
    id: "valueLabels",
    afterDatasetsDraw(chart, _a, opts) {
      if (!opts || opts.display === false) return;
      const { ctx } = chart;
      ctx.save();
      ctx.fillStyle = opts.color || C.text;
      ctx.font = "600 13px Inter, sans-serif";
      ctx.textAlign = "center";
      chart.getDatasetMeta(0).data.forEach((bar, i) => {
        ctx.fillText(chart.data.datasets[0].data[i], bar.x, bar.y - 6);
      });
      ctx.restore();
    }
  };

  function destroy(key) { if (charts[key]) { charts[key].destroy(); delete charts[key]; } }

  function barConfig(labels, values, colors, labelColor, gridColor, tickColor, yMax) {
    return {
      type: "bar",
      data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 8, maxBarThickness: 70 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: true }, valueLabels: { color: labelColor } },
        scales: {
          y: { beginAtZero: true, max: yMax, grid: { color: gridColor }, ticks: { color: tickColor } },
          x: { grid: { display: false }, ticks: { color: tickColor } }
        }
      },
      plugins: [valueLabels]
    };
  }

  function initTypeChart(id, typeCounts) {
    destroy("types");
    const src = typeCounts || AC.TYPE_COUNTS;
    const vals = AC.TYPES.map(t => src[t] || 0);
    const yMax = Math.max(10, Math.ceil(Math.max(...vals) * 1.2));
    charts.types = new Chart(
      document.getElementById(id),
      barConfig(AC.TYPES, vals, AC.TYPES.map(t => TYPE_COLORS[t]), C.text, C.border, C.muted, yMax)
    );
  }

  function initHourChart(id, hourlySlots) {
    destroy("hours");
    const vals = hourlySlots.values;
    const maxVal = Math.max(...vals);
    const colors = vals.map(v => (v === maxVal && v > 0 ? C.danger : C.primary));
    const yMax = Math.max(10, Math.ceil(maxVal * 1.2));
    charts.hours = new Chart(
      document.getElementById(id),
      barConfig(hourlySlots.labels, vals, colors, C.text, C.border, C.muted, yMax)
    );
  }

  function lineConfig(labels, data, color, fill, yMax) {
    return {
      type: "line",
      data: { labels, datasets: [{ data, borderColor: color, backgroundColor: fill, fill: true, tension: .35, pointRadius: 4, pointBackgroundColor: color, borderWidth: 2.5 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.parsed.y} reportes` } } },
        scales: {
          y: { beginAtZero: true, max: yMax, grid: { color: C.border } },
          x: { grid: { display: false }, title: { display: true, text: "Intervalos de 3 días", color: C.muted, font: { size: 11 } } }
        }
      }
    };
  }
  function initCompare(idA, idB, valsA, valsB, labelsA, labelsB) {
    destroy("a"); destroy("b");
    const peak = Math.max(...valsA, ...valsB, 5);
    const yMax = Math.ceil(peak * 1.2);
    charts.a = new Chart(document.getElementById(idA), lineConfig(labelsA, valsA, C.primary, "rgba(184,164,248,.15)", yMax));
    charts.b = new Chart(document.getElementById(idB), lineConfig(labelsB, valsB, C.success, "rgba(110,231,183,.13)", yMax));
  }

  function initPdfChart(id, tipos) {
    destroy("pdf");
    const cfg = barConfig(AC.TYPES, AC.TYPES.map(t => tipos[t] || 0), ["#7C5CE0", "#34B58A", "#E07A7A"], "#1f2937", "#e5e7eb", "#4b5563", undefined);
    cfg.options.animation = false;
    charts.pdf = new Chart(document.getElementById(id), cfg);
  }
  function updatePdfChart(tipos) {
    if (!charts.pdf) return;
    charts.pdf.data.datasets[0].data = AC.TYPES.map(t => tipos[t] || 0);
    charts.pdf.update();
  }

  function hoursShare(from, to) {
    let s = 0;
    for (let h = from; h < to; h++) s += AC.HOURLY[h] || 0;
    return s / AC.TOTAL;
  }
  function computeCounts(types, from, to, selectedZone = "ALL") {
    const share = hoursShare(from, to);
    const activeZones = selectedZone === "ALL" ? AC.ZONES : AC.ZONES.filter(z => z.name === selectedZone);
    const rows = activeZones.map(z => {
      const base = types.reduce((acc, t) => acc + (z.byType[t] || 0), 0);
      return { name: z.name, count: Math.round(base * share), peakHour: z.peakHour };
    });
    const perType = {};
    AC.TYPES.forEach(t => {
      perType[t] = Math.round(activeZones.reduce((a, z) => a + (z.byType[t] || 0), 0) * share);
    });
    return { rows, total: rows.reduce((a, r) => a + r.count, 0), perType, share };
  }

  const radiusFor = n => (n <= 0 ? 0 : Math.max(70, 110 + n * 11));
  const colorFor = n => (n >= AC.CRITICAL_THRESHOLD ? C.danger : C.primary);
  const labelForZone = (name, count) => {
    if (count > 0 && count < AC.PRIVACY_MIN_THRESHOLD) return `${name} · Privado`;
    return `${name} · ${count}`;
  };

  function initMap(containerId, zoneClickCb, tileErrorCb) {
    onZoneClick = zoneClickCb;
    if (map) { map.invalidateSize(); return; }
    map = L.map(containerId, { zoomControl: true, attributionControl: true }).setView(AC.MAP_CENTER, 14);

    let fellBackToOsm = false;
    let tileErrors = 0;

    const baseLayer = L.tileLayer(TILES.esriBase, {
      maxNativeZoom: 16,
      maxZoom: 19,
      attribution: TILES.attrEsri
    }).addTo(map);

    const refLayer = L.tileLayer(TILES.esriRef, {
      maxNativeZoom: 16,
      maxZoom: 19
    }).addTo(map);

    baseLayer.on("tileload", () => { tileErrors = 0; });
    baseLayer.on("tileerror", () => {
      tileErrors++;
      if (!fellBackToOsm && tileErrors >= 4) {
        fellBackToOsm = true;
        tileErrors = 0;
        map.removeLayer(refLayer);
        baseLayer.options.maxNativeZoom = 19;
        baseLayer.setUrl(TILES.osm);
        map.getContainer().classList.add("is-osm-fallback");
        if (map.attributionControl) map.attributionControl.addAttribution(TILES.attrOsm);
      } else if (fellBackToOsm && tileErrors >= 6 && !tileErrorNotified) {
        tileErrorNotified = true;
        if (tileErrorCb) tileErrorCb();
      }
    });

    AC.ZONES.forEach(z => {
      const total = Object.values(z.byType).reduce((a, b) => a + b, 0);
      const circle = L.circle([z.lat, z.lng], {
        radius: radiusFor(total), color: colorFor(total), fillColor: colorFor(total), fillOpacity: .35, weight: 2
      }).addTo(map);
      circle.bindTooltip(labelForZone(z.name, total), { permanent: true, direction: "center", className: "zone-label" });
      circle.on("click", () => onZoneClick && onZoneClick(z.name));
      circle.on("mouseover", () => circle.setStyle({ fillOpacity: .55 }));
      circle.on("mouseout", () => circle.setStyle({ fillOpacity: .35 }));
      circles[z.name] = circle;
    });
    setTimeout(() => map.invalidateSize(), 150);
  }

  function updateMap(rows, selectedZone = "ALL") {
    const byName = Object.fromEntries(rows.map(r => [r.name, r.count]));
    AC.ZONES.forEach(z => {
      const c = circles[z.name];
      if (!c) return;
      const visible = selectedZone === "ALL" || selectedZone === z.name;
      const count = visible ? (byName[z.name] ?? 0) : 0;
      if (!visible || count <= 0) {
        c.setStyle({ opacity: 0, fillOpacity: 0 });
        if (c.getTooltip()) c.closeTooltip();
      } else {
        c.setRadius(radiusFor(count));
        c.setStyle({ color: colorFor(count), fillColor: colorFor(count), opacity: 1, fillOpacity: .35 });
        c.setTooltipContent(labelForZone(z.name, count));
        c.openTooltip();
      }
    });

    if (map) {
      if (selectedZone !== "ALL") {
        const target = AC.ZONES.find(z => z.name === selectedZone);
        if (target) map.setView([target.lat, target.lng], 15);
      } else {
        map.setView(AC.MAP_CENTER, 14);
      }
    }
  }

  function resizeMap() { if (map) setTimeout(() => map.invalidateSize(), 120); }

  return { initTypeChart, initHourChart, initCompare, initPdfChart, updatePdfChart, computeCounts, initMap, updateMap, resizeMap };
})();
