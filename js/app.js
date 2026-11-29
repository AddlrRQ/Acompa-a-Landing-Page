/* =====================================================
   app.js · Lógica del Portal Institucional Acompaña
   ===================================================== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LS_REC = "ac_web_records", LS_BIT = "ac_web_bitacora", LS_SHARED = "ac_shared_incidents";

  const escapeHtml = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const pad2 = n => String(n).padStart(2, "0");
  const nowFormatted = () => {
    const d = new Date();
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };

  let records = load(LS_REC, AC.RECORDS_SEED);
  let bitacora = load(LS_BIT, {});
  let channelFilter = "Todos";
  let onlyIncomplete = false;
  let currentBitZone = "";
  let dirSortedByGeo = false;

  function load(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : structuredClone(fallback); }
    catch { return structuredClone(fallback); }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

  function toast(msg, isError = false) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.toggle("is-error", isError);
    el.classList.add("is-show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("is-show"), 3200);
  }

  /* ---------- 1. SPLASH & 2. LOGIN ---------- */
  function showLogin() {
    $("#splash").hidden = true;
    const savedTerms = sessionStorage.getItem("ac_auth");
    if (savedTerms) {
      $("#login").hidden = true;
      $("#app").hidden = false;
      $("#session-terms-time").textContent = `Términos aceptados: ${savedTerms}`;
      bootApp();
    } else {
      $("#login").hidden = false;
    }
  }
  const splashTimer = setTimeout(showLogin, 1600);
  $("#btn-skip").addEventListener("click", () => { clearTimeout(splashTimer); showLogin(); });

  const termsChk = $("#login-terms"), loginBtn = $("#login-btn"), termsHint = $("#terms-hint");
  termsChk.addEventListener("change", () => {
    loginBtn.disabled = !termsChk.checked;
    termsHint.textContent = termsChk.checked ? "Casilla marcada · Listo para ingresar" : "Obligatorio para ingresar · Casilla sin marcar";
  });

  $("#forgot").addEventListener("click", e => {
    e.preventDefault();
    toast("Contacta al administrador institucional de tu entidad para restablecer la clave.");
  });

  $("#login-form").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#login-email").value.trim(), pass = $("#login-pass").value;
    $("#err-email").textContent = ""; $("#err-pass").textContent = "";
    let ok = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $("#err-email").textContent = "Ingresa un correo institucional válido."; ok = false; }
    if (pass.length < 4) { $("#err-pass").textContent = "Ingresa tu contraseña (mínimo 4 caracteres)."; ok = false; }
    if (!termsChk.checked || !ok) return;

    const acceptedAt = nowFormatted();
    sessionStorage.setItem("ac_auth", acceptedAt);
    $("#session-terms-time").textContent = `Términos aceptados: ${acceptedAt}`;
    $("#login").hidden = true;
    $("#app").hidden = false;
    bootApp();
  });

  $("#btn-logout").addEventListener("click", () => {
    sessionStorage.removeItem("ac_auth");
    location.reload();
  });

  /* ---------- NAVEGACIÓN ---------- */
  const VIEWS = ["resumen", "comparativa", "mapa", "reportes", "directorio"];
  function navigate(view) {
    VIEWS.forEach(v => { $(`#view-${v}`).hidden = v !== view; });
    $$("[data-nav]").forEach(b => b.classList.toggle("is-active", b.dataset.nav === view));
    if (view === "comparativa") {
      renderComparativa();
    }
    if (view === "mapa") {
      ChartsMap.initMap("map", openBitacora, () => {
        showMapFallback(true);
        toast("No se pudo cargar el mapa base. Mostrando vista en lista.", true);
      });
      ChartsMap.resizeMap();
    }
  }
  $$("[data-nav]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.nav)));
  $("#btn-go-compare").addEventListener("click", () => navigate("comparativa"));
  $("#btn-back-resumen").addEventListener("click", () => navigate("resumen"));

  /* ---------- 3. RESUMEN ---------- */
  function renderResumen(periodKey = "mes") {
    const d = AC.PERIOD_SUMMARY[periodKey] || AC.PERIOD_SUMMARY.mes;
    $("#resumen-period-pill").textContent = d.pill;
    $("#kpi-total").textContent = d.total;
    $("#kpi-peak").textContent = d.peak;
    $("#kpi-peak-sub").textContent = d.peakSub;
    $("#kpi-crit").textContent = d.critCount;
    $("#types-sub").textContent = d.typesSub;
    $("#prio-sub").textContent = d.prioSub;

    ChartsMap.initTypeChart("chart-types", d.types);
    ChartsMap.initHourChart("chart-hours", d.hourlySlots);

    $("#priority-grid").innerHTML = d.priority.map((p, i) => `
      <article class="card prio">
        <span class="prio__rank">PRIORIDAD #${i + 1}</span>
        <h3>${escapeHtml(p.zona)}</h3>
        <strong>${p.reportes}</strong> <span class="muted small">reportes en el periodo</span>
      </article>`).join("");
  }

  function renderLatestTable() {
    $("#latest-body").innerHTML = AC.LATEST.map((r, idx) => `
      <tr class="is-clickable" data-latest-idx="${idx}">
        <td><strong>${r.id}</strong></td>
        <td>${r.fecha}</td>
        <td>${r.hora}</td>
        <td>${r.zona}</td>
        <td><span class="tag tag--${r.tipo}">${r.tipo}</span></td>
        <td class="td-act"><button type="button" class="btn btn--ghost btn--sm">Ver</button></td>
      </tr>`).join("");
  }

  $("#latest-body").addEventListener("click", e => {
    const row = e.target.closest("tr[data-latest-idx]");
    if (!row) return;
    const item = AC.LATEST[+row.dataset.latestIdx];
    if (!item) return;
    $("#det-title").textContent = `Detalle del Reporte ${item.id}`;
    $("#det-body").innerHTML = `
      <div><b>Fecha y hora:</b> ${escapeHtml(item.fecha)} 2026 · ${escapeHtml(item.hora)}</div>
      <div><b>Zona referencial:</b> ${escapeHtml(item.zona)}</div>
      <div><b>Tipo de incidente:</b> ${escapeHtml(item.tipo)}</div>
      <div><b>Canal de ingreso:</b> ${escapeHtml(item.canal)} · <b>Estado:</b> ${escapeHtml(item.estado)}</div>
      <div><b>Observación anonimizada:</b> ${escapeHtml(item.detalle)}</div>
      <div class="tiny muted">Protección de privacidad: no se almacenan ni muestran nombres o domicilios.</div>`;
    $("#modal-detail").hidden = false;
  });

  $("#resumen-period").addEventListener("change", e => renderResumen(e.target.value));

  /* ---------- 5. COMPARATIVA DINÁMICA ---------- */
  function initComparativaSelectors() {
    $("#cmp-zone").innerHTML =
      `<option value="ALL">Todas las zonas (Distrito Central)</option>` +
      AC.ZONES.map(z => `<option value="${escapeHtml(z.name)}">${escapeHtml(z.name)}</option>`).join("");
  }

  function renderComparativa() {
    const zone = $("#cmp-zone").value || "ALL";
    const pA = $("#cmp-period-a").value || "sep30";
    const pB = $("#cmp-period-b").value || "oct30";
    const type = $("#cmp-type").value || "ALL";

    const perA = AC.COMPARE_PERIODS[pA];
    const perB = AC.COMPARE_PERIODS[pB];

    let factor = 1;
    if (zone !== "ALL") {
      const zObj = AC.ZONES.find(z => z.name === zone);
      const zTotal = zObj ? Object.values(zObj.byType).reduce((a, b) => a + b, 0) : 0;
      factor *= zTotal / AC.TOTAL;
      if (type !== "ALL" && zObj && zTotal > 0) {
        factor *= (zObj.byType[type] || 0) / zTotal;
      }
    } else if (type !== "ALL") {
      factor *= (AC.TYPE_COUNTS[type] || 0) / AC.TOTAL;
    }

    const valsA = perA.values.map(v => Math.max(0, Math.round(v * factor)));
    const valsB = perB.values.map(v => Math.max(0, Math.round(v * factor)));
    const sumA = valsA.reduce((a, b) => a + b, 0);
    const sumB = valsB.reduce((a, b) => a + b, 0);

    $("#cmp-duration-warn").hidden = perA.days === perB.days;

    const scopeLabel = `${zone === "ALL" ? "Todas las zonas" : zone}${type !== "ALL" ? ` · ${type}` : ""}`;
    $("#cmp-a-title").textContent = perA.title;
    $("#cmp-a-sub").textContent = `${perA.sub} · ${scopeLabel}`;
    $("#cmp-a-total").innerHTML = `${sumA} <small>reportes</small>`;
    $("#cmp-a-foot").textContent = perA.foot;

    $("#cmp-b-title").textContent = perB.title;
    $("#cmp-b-sub").textContent = `${perB.sub} · ${scopeLabel}`;
    $("#cmp-b-total").innerHTML = `${sumB} <small>reportes</small>`;
    $("#cmp-b-foot").textContent = perB.foot;

    const diff = sumB - sumA;
    const pct = sumA > 0 ? ((diff / sumA) * 100).toFixed(1) : "0.0";
    const sign = diff > 0 ? "+" : "";
    $("#cmp-diff").textContent = `Variación: ${sign}${diff} reportes (${sign}${pct}%)`;

    ChartsMap.initCompare("chart-a", "chart-b", valsA, valsB, perA.labels, perB.labels);
  }

  ["#cmp-zone", "#cmp-period-a", "#cmp-period-b", "#cmp-type"].forEach(sel => {
    $(sel).addEventListener("change", renderComparativa);
  });

  /* ---------- 4. MAPA + 7. BITÁCORA ---------- */
  const hFrom = $("#hour-from"), hTo = $("#hour-to");
  function syncHours(changed) {
    let a = +hFrom.value, b = +hTo.value;
    if (a >= b) { if (changed === hFrom) { b = Math.min(24, a + 1); hTo.value = b; } else { a = Math.max(0, b - 1); hFrom.value = a; } }
    $("#out-from").textContent = `${pad2(a)} h`;
    $("#out-to").textContent = `${pad2(b)} h`;
    $("#hour-label").textContent = `${pad2(a)}:00 – ${pad2(b)}:00`;
  }
  hFrom.addEventListener("input", () => syncHours(hFrom));
  hTo.addEventListener("input", () => syncHours(hTo));

  function showMapFallback(show) {
    $("#map-fallback").hidden = !show;
    $("#map").hidden = show;
    $("#map-legend").hidden = show || !$("#map-empty").hidden;
    $("#btn-toggle-map-list").textContent = show ? "Ver mapa" : "Ver en lista";
    if (!show) ChartsMap.resizeMap();
  }

  $("#btn-toggle-map-list").addEventListener("click", () => showMapFallback($("#map-fallback").hidden));
  $("#btn-back-map").addEventListener("click", () => showMapFallback(false));

  function formatZoneCount(count) {
    if (count > 0 && count < AC.PRIVACY_MIN_THRESHOLD) {
      return `<span class="privacy-mask">Cantidad no publicada por protección de privacidad</span>`;
    }
    return `<b>${count} rep.</b>`;
  }

  function applyMapFilters() {
    const types = $$(".f-type:checked").map(c => c.value);
    const from = +hFrom.value, to = +hTo.value;
    const selectedZone = $("#filter-zone").value || "ALL";
    const res = ChartsMap.computeCounts(types, from, to, selectedZone);
    ChartsMap.updateMap(res.rows, selectedZone);

    AC.TYPES.forEach(t => {
      const v = res.perType[t];
      $(`#cnt-${t}`).textContent = (v > 0 && v < AC.PRIVACY_MIN_THRESHOLD) ? "Privado (<5)" : v;
    });

    const isEmpty = res.total === 0 || types.length === 0;
    $("#map-empty").hidden = !isEmpty;
    $("#map-legend").hidden = isEmpty || !$("#map-fallback").hidden;

    const sorted = [...res.rows].sort((a, b) => b.count - a.count);
    $("#zone-list").innerHTML = sorted.map(r => `
      <li class="${r.count >= AC.CRITICAL_THRESHOLD ? "is-crit" : ""}">
        <button type="button" data-zone="${escapeHtml(r.name)}">
          <span>${escapeHtml(r.name)}</span>
          ${formatZoneCount(r.count)}
        </button>
      </li>`).join("");

    $("#map-fallback-body").innerHTML = sorted.map(r => `
      <tr>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${formatZoneCount(r.count)}</td>
        <td>${escapeHtml(r.peakHour)}</td>
        <td>${r.count >= AC.CRITICAL_THRESHOLD ? '<span class="badge badge--warn">Zona crítica</span>' : '<span class="badge badge--ok">Moderada</span>'}</td>
      </tr>`).join("");

    const activeGroups = sorted.filter(r => r.count > 0).length;
    const tLabel = types.length === 3 ? "Todos los tipos" : (types.length ? types.join(", ") : "Ningún tipo");
    const hLabel = (from === 0 && to === 24) ? "Todo el día" : `${pad2(from)}:00–${pad2(to)}:00`;
    const zLabel = selectedZone === "ALL" ? "Todas las zonas" : selectedZone;
    $("#map-summary").textContent = `${res.total} reportes en la vista · ${zLabel} · ${tLabel} · ${hLabel} · Septiembre 2026`;
    $("#map-count-pill").textContent = `${res.total} reportes · ${activeGroups} agrupaciones`;
  }

  $("#btn-apply").addEventListener("click", applyMapFilters);
  $("#btn-export").addEventListener("click", () => { navigate("reportes"); openTab("pdf"); });
  $("#zone-list").addEventListener("click", e => {
    const btn = e.target.closest("[data-zone]");
    if (btn) openBitacora(btn.dataset.zone);
  });

  $("#btn-clear-filters").addEventListener("click", () => {
    $("#filter-zone").value = "ALL";
    $$(".f-type").forEach(c => { c.checked = true; });
    hFrom.value = 0; hTo.value = 24;
    syncHours(hFrom);
    applyMapFilters();
  });

  /* Modal Bitácora */
  function openBitacora(zoneName) {
    currentBitZone = zoneName;
    const zObj = AC.ZONES.find(z => z.name === zoneName);
    const totalZone = zObj ? Object.values(zObj.byType).reduce((a, b) => a + b, 0) : 0;
    const countLabel = (totalZone > 0 && totalZone < AC.PRIVACY_MIN_THRESHOLD)
      ? "Cantidad reservada por privacidad"
      : `${totalZone} reportes`;
    const peakLabel = zObj ? zObj.peakHour : "18:00 – 22:00";

    $("#bit-title").textContent = `Añadir Información Complementaria - Zona ${zoneName}`;
    $("#bit-sub").textContent = `${zoneName} · Septiembre 2026 · ${countLabel} · Franja pico: ${peakLabel}`;
    $("#bit-origin").value = "";
    $("#bit-action-type").value = "Patrullaje";
    $("#bit-text").value = "";
    $("#bit-counter").textContent = "0/1.000 caracteres";
    $("#bit-error").textContent = "";
    renderBitacoraList();
    $("#modal-bitacora").hidden = false;
  }

  function renderBitacoraList() {
    const list = bitacora[currentBitZone] || [];
    $("#bit-empty-msg").hidden = list.length > 0;
    $("#bit-list").innerHTML = list.map(item =>
      `<li><b>[${escapeHtml(item.actionType || "Patrullaje")}] ${escapeHtml(item.origin)} · ${item.date}:</b> ${escapeHtml(item.text)}</li>`
    ).join("");
  }

  $("#bit-text").addEventListener("input", e => {
    $("#bit-counter").textContent = `${e.target.value.length.toLocaleString("es-PE")}/1.000 caracteres`;
  });

  const PII_RULES = [
    { re: /\b\d{8}\b/, msg: "No incluyas números de DNI u otros documentos." },
    { re: /[^\s@]+@[^\s@]+\.[^\s@]+/, msg: "No incluyas correos electrónicos." },
    { re: /https?:\/\/|www\./i, msg: "No incluyas enlaces externos." },
    { re: /\b(av\.?|avenida|jr\.?|jir[oó]n|calle|psj\.?|pasaje)\s+[a-záéíóúñ\s]{2,}\s+\d{1,5}\b/i, msg: "Evita direcciones domiciliarias exactas; usa referencias de zona." }
  ];

  $("#bit-form").addEventListener("submit", e => {
    e.preventDefault();
    const origin = $("#bit-origin").value;
    const actionType = $("#bit-action-type").value;
    const text = $("#bit-text").value.trim();
    const err = $("#bit-error"); err.textContent = "";
    if (!origin) { err.textContent = "Selecciona el origen de la información."; return; }
    if (text.length < 10) { err.textContent = "Escribe al menos 10 caracteres respaldados por la fuente."; return; }
    const hit = PII_RULES.find(r => r.re.test(text));
    if (hit) { err.textContent = hit.msg; return; }

    bitacora[currentBitZone] = bitacora[currentBitZone] || [];
    bitacora[currentBitZone].unshift({ origin, actionType, text, date: nowFormatted() });
    save(LS_BIT, bitacora);
    renderBitacoraList();
    $("#bit-text").value = ""; $("#bit-counter").textContent = "0/1.000 caracteres";
    toast(`Información guardada en la bitácora de ${currentBitZone}.`);
  });

  /* ---------- TABS DE REPORTES ---------- */
  function openTab(tab) {
    $$(".tab").forEach(b => b.classList.toggle("is-active", b.dataset.tab === tab));
    $$(".tabpane").forEach(p => { p.hidden = p.id !== `tab-${tab}`; });
    if (tab === "pdf") renderPdf();
  }
  $$(".tab").forEach(b => b.addEventListener("click", () => openTab(b.dataset.tab)));

  /* ---------- 6. GESTIÓN + 9. MODAL REGISTRO ---------- */
  const cell = v => v ? escapeHtml(v) : `<span class="missing">Sin información</span>`;
  const isRecordIncomplete = r => !r.fecha || !r.hora || !r.zona || !r.tipo;

  function renderRecords() {
    let rows = channelFilter === "Todos" ? records : records.filter(r => r.canal === channelFilter);
    if (onlyIncomplete) rows = rows.filter(isRecordIncomplete);

    const missing = records.reduce((acc, r) => acc + ["fecha", "hora", "zona", "tipo"].filter(k => !r[k]).length, 0);
    const badge = $("#missing-badge");
    badge.textContent = missing ? `${missing} celdas por completar` : "Todos los campos completos";
    badge.className = `badge ${missing ? "badge--warn" : "badge--ok"}`;

    const filterNote = `${channelFilter === "Todos" ? "Todos los canales" : `Canal: ${channelFilter}`}${onlyIncomplete ? " · Solo incompletos" : ""}`;
    $("#rec-count").textContent = `${rows.length} registros mostrados · ${filterNote}`;

    if (!rows.length) {
      $("#records-body").innerHTML = `<tr><td colspan="8" class="muted">No hay registros que coincidan con el filtro seleccionado.</td></tr>`;
      return;
    }

    $("#records-body").innerHTML = rows.map(r => `
      <tr>
        <td><strong>${escapeHtml(r.id)}</strong></td>
        <td>${escapeHtml(r.canal)}</td>
        <td>${cell(r.fecha)}</td>
        <td>${cell(r.hora)}</td>
        <td>${cell(r.zona)}</td>
        <td>${r.tipo ? `<span class="tag tag--${r.tipo}">${r.tipo}</span>` : cell(null)}</td>
        <td class="tiny muted">${r.updatedAt ? `${escapeHtml(r.updatedBy || "Analista")} · ${escapeHtml(r.updatedAt)}` : "Sin ediciones"}</td>
        <td class="td-act"><button class="btn btn--ghost btn--sm" data-edit="${r.id}">Editar / Completar</button></td>
      </tr>`).join("");
  }

  $("#channel-filter").addEventListener("click", e => {
    const btn = e.target.closest("button[data-ch]");
    if (!btn) return;
    channelFilter = btn.dataset.ch;
    $$("#channel-filter button").forEach(b => b.classList.toggle("is-active", b === btn));
    renderRecords();
  });

  $("#filter-incomplete").addEventListener("change", e => {
    onlyIncomplete = e.target.checked;
    renderRecords();
  });

  function populateSelects() {
    $("#filter-zone").innerHTML = `<option value="ALL">Todas las zonas</option>` +
      AC.ZONES.map(z => `<option value="${escapeHtml(z.name)}">${escapeHtml(z.name)}</option>`).join("");
    $("#pdf-zone").innerHTML = `<option value="ALL">Distrito Central (Todas las zonas)</option>` +
      AC.FORM_ZONES.map(z => `<option value="${escapeHtml(z)}">${escapeHtml(z)}</option>`).join("");
    $("#rec-zone").innerHTML = `<option value="">Sin información (desconocido)</option>` +
      AC.FORM_ZONES.map(z => `<option>${z}</option>`).join("");
    $("#rec-type").innerHTML = `<option value="">Sin información (desconocido)</option>` +
      AC.TYPES.map(t => `<option>${t}</option>`).join("");
  }

  const dInput = $("#rec-date"), dUnk = $("#rec-date-unk"), tInput = $("#rec-time"), tUnk = $("#rec-time-unk");
  dUnk.addEventListener("change", () => { dInput.disabled = dUnk.checked; if (dUnk.checked) dInput.value = ""; });
  tUnk.addEventListener("change", () => { tInput.disabled = tUnk.checked; if (tUnk.checked) tInput.value = ""; });

  function openRecordModal(rec) {
    $("#rec-error").textContent = "";
    $("#rec-id").value = rec ? rec.id : "";
    $("#rec-title").textContent = rec ? `Editar Incidente ${rec.id}` : "Registrar Nuevo Incidente Centralizado";
    $("#rec-channel").value = rec ? rec.canal : "";
    dUnk.checked = !!(rec && !rec.fecha); dInput.disabled = dUnk.checked; dInput.value = (rec && rec.fecha) || "";
    tUnk.checked = !!(rec && !rec.hora);  tInput.disabled = tUnk.checked; tInput.value = (rec && rec.hora) || "";
    $("#rec-zone").value = (rec && rec.zona) || "";
    $("#rec-type").value = (rec && rec.tipo) || "";
    $("#modal-record").hidden = false;
  }
  $("#btn-new").addEventListener("click", () => openRecordModal(null));
  $("#records-body").addEventListener("click", e => {
    const btn = e.target.closest("[data-edit]");
    if (btn) openRecordModal(records.find(r => r.id === btn.dataset.edit));
  });

  $("#rec-form").addEventListener("submit", e => {
    e.preventDefault();
    const canal = $("#rec-channel").value;
    if (!canal) { $("#rec-error").textContent = "Selecciona el canal de origen."; return; }
    const payload = {
      canal,
      fecha: dUnk.checked ? null : (dInput.value || null),
      hora: tUnk.checked ? null : (tInput.value || null),
      zona: $("#rec-zone").value || null,
      tipo: $("#rec-type").value || null,
      updatedBy: "Analista Distrito Central",
      updatedAt: nowFormatted()
    };
    const id = $("#rec-id").value;
    if (id) {
      const idx = records.findIndex(r => r.id === id);
      records[idx] = { id, ...payload };
      toast(`Registro ${id} actualizado por Analista Distrito Central.`);
    } else {
      const next = `R-${String(records.length + 1).padStart(3, "0")}`;
      records.unshift({ id: next, ...payload });
      toast(`Incidente ${next} registrado.`);
    }
    save(LS_REC, records);
    renderRecords();
    $("#modal-record").hidden = true;
  });

  /* ---------- 10. INCIDENTE COMPARTIDO ---------- */
  $("#code-form").addEventListener("submit", e => {
    e.preventDefault();
    const code = $("#code-input").value.trim().toUpperCase();
    const err = $("#code-error"); err.textContent = "";
    if (!code) { err.textContent = "Ingresa un código de acceso."; return; }
    const mobileStore = load(LS_SHARED, {});
    const item = mobileStore[code] || AC.SHARED_DEMO[code];
    if (!item) {
      err.textContent = "Código no encontrado o no autorizado. En esta demostración prueba con AC-8921.";
      $("#sh-fecha").textContent = "—"; $("#sh-hora").textContent = "—"; $("#sh-zona").textContent = "—";
      $("#sh-shared-at").hidden = true;
      $("#sh-desc").textContent = "[Aquí se mostrará la descripción compartida por la usuaria.]";
      $("#btn-acta").disabled = true;
      return;
    }
    $("#sh-fecha").textContent = item.fecha;
    $("#sh-hora").textContent = item.hora;
    $("#sh-zona").textContent = item.zona;
    $("#sh-shared-at").textContent = `Autorizado: ${item.compartidoEn || "Registrado por usuaria"}`;
    $("#sh-shared-at").hidden = false;
    $("#sh-desc").textContent = item.descripcion;
    $("#btn-acta").disabled = false;
    toast(`Incidente ${code} cargado con autorización de la usuaria.`);
  });

  /* ---------- 11. GENERADOR PDF + IMPRESIÓN ---------- */
  function renderPdf() {
    const zone = $("#pdf-zone").value || "ALL";
    const month = $("#pdf-month").value || "Septiembre";
    const year = $("#pdf-year").value || "2026";
    const m = AC.MONTHS[month];

    let ratio = 1;
    if (zone !== "ALL") {
      const zObj = AC.ZONES.find(z => z.name === zone);
      const zTotal = zObj ? Object.values(zObj.byType).reduce((a, b) => a + b, 0) : 5;
      ratio = zTotal / AC.TOTAL;
    }

    const tipos = {};
    AC.TYPES.forEach(t => {
      tipos[t] = Math.round((m.tipos[t] || 0) * ratio);
    });
    const total = AC.TYPES.reduce((a, t) => a + tipos[t], 0);
    const sinInfo = zone === "ALL" ? (m.sinInfo || 0) : 0;

    $("#sheet-sub").textContent = `${zone === "ALL" ? "Distrito Central" : zone} · ${month} ${year}`;
    $("#sheet-empty-msg").hidden = total > 0;

    if (total > 0 && total < AC.PRIVACY_MIN_THRESHOLD) {
      $("#sheet-total").textContent = "< 5";
      $("#sheet-meta-extra").textContent = "Cantidad exacta reservada por protección de privacidad";
    } else {
      $("#sheet-total").textContent = total;
      $("#sheet-meta-extra").textContent = `Franja crítica: ${m.peakHour} · Sin información de tipo: ${sinInfo}`;
    }

    $("#sheet-body").innerHTML =
      AC.TYPES.map(t => `<tr><td>${t}</td><td>${tipos[t]}</td></tr>`).join("") +
      `<tr><td>Sin información</td><td>${sinInfo}</td></tr>`;

    const zoneWrap = $("#sheet-zone-wrap");
    if (zone === "ALL") {
      zoneWrap.hidden = false;
      const monthScale = m.total / AC.TOTAL;
      $("#sheet-zone-body").innerHTML = AC.ZONES.map(z => {
        const zBase = Object.values(z.byType).reduce((a, b) => a + b, 0);
        const zVal = Math.round(zBase * monthScale);
        const valText = (zVal > 0 && zVal < AC.PRIVACY_MIN_THRESHOLD) ? "Reservado (<5)" : zVal;
        return `<tr><td>${escapeHtml(z.name)}</td><td>${valText}</td></tr>`;
      }).join("");
    } else {
      zoneWrap.hidden = true;
    }

    $("#sheet-note").textContent = `Datos agregados: ${total} reportes. Sin testimonios ni identificadores personales.`;
    $("#sheet-gen-date").textContent = `Generado: ${nowFormatted()}`;
    ChartsMap.updatePdfChart(tipos);
  }
  $("#pdf-zone").addEventListener("change", renderPdf);
  $("#pdf-month").addEventListener("change", renderPdf);
  $("#pdf-year").addEventListener("change", renderPdf);

  function printElement(targetEl) {
    const keep = new Set([targetEl]);
    for (let el = targetEl.parentElement; el && el !== document.body; el = el.parentElement) keep.add(el);
    const hidden = [];
    $$("body *").forEach(el => {
      if (keep.has(el) || targetEl.contains(el)) return;
      el.classList.add("print-hidden");
      hidden.push(el);
    });
    targetEl.classList.add("print-target");
    const cleanup = () => {
      targetEl.classList.remove("print-target");
      hidden.forEach(el => el.classList.remove("print-hidden"));
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }
  $("#btn-pdf").addEventListener("click", () => { renderPdf(); printElement($("#pdf-sheet")); });
  $("#btn-acta").addEventListener("click", () => printElement($("#shared-card")));

  /* ---------- 8. DIRECTORIO ---------- */
  function renderDirectory(q = "") {
    const term = q.trim().toLowerCase();
    let list = AC.DIRECTORY.filter(d => !term || `${d.nombre} ${d.desc} ${d.kw}`.toLowerCase().includes(term));

    if (dirSortedByGeo) {
      list = [...list].sort((a, b) => {
        if (a.distKm === null) return 1;
        if (b.distKm === null) return -1;
        return a.distKm - b.distKm;
      });
    }

    $("#dir-empty").hidden = list.length > 0;
    $("#dir-grid").innerHTML = list.map(s => `
      <article class="card dir-card">
        <div class="card__head">
          <h3>${escapeHtml(s.nombre)}</h3>
          ${dirSortedByGeo && s.distKm !== null ? `<span class="badge badge--ok">A ${s.distKm} km</span>` : ""}
        </div>
        <p class="muted small">${escapeHtml(s.desc)}</p>
        <p class="strong">Teléfono: ${escapeHtml(s.tel)}</p>
        <div class="dir-actions">
          <a class="btn btn--primary btn--sm" href="tel:${escapeHtml(s.telHref)}">Llamar</a>
          <button type="button" class="btn btn--outline btn--sm" data-toggle="${s.id}">Ver dirección y horario</button>
        </div>
        <div class="dir-details" id="det-${s.id}" hidden>
          <div><b>Dirección:</b> ${escapeHtml(s.dir)}</div>
          <div><b>Horario:</b> ${escapeHtml(s.horario)}</div>
        </div>
      </article>`).join("");
  }

  $("#dir-search").addEventListener("input", e => renderDirectory(e.target.value));
  $("#dir-grid").addEventListener("click", e => {
    const btn = e.target.closest("[data-toggle]");
    if (!btn) return;
    const box = $(`#det-${btn.dataset.toggle}`);
    box.hidden = !box.hidden;
    btn.textContent = box.hidden ? "Ver dirección y horario" : "Ocultar dirección y horario";
  });

  $("#btn-dir-geo").addEventListener("click", () => {
    const applyGeoSort = label => {
      dirSortedByGeo = true;
      $("#dir-geo-msg").textContent = label;
      $("#btn-dir-geo").textContent = "Ordenado por cercanía";
      renderDirectory($("#dir-search").value);
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => applyGeoSort("Ubicación activada: mostrando CEM y comisarías más cercanos primero."),
        () => applyGeoSort("Ubicación aproximada del Distrito Central aplicada: ordenado por cercanía."),
        { timeout: 4000 }
      );
    } else {
      applyGeoSort("Ubicación aproximada del Distrito Central aplicada: ordenado por cercanía.");
    }
  });

  /* ---------- CIERRE DE MODALES ---------- */
  $$("[data-close]").forEach(b => b.addEventListener("click", () => { b.closest(".modal").hidden = true; }));
  $$(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) m.hidden = true; }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") $$(".modal").forEach(m => { m.hidden = true; }); });

  /* ---------- ARRANQUE ---------- */
  let booted = false;
  function bootApp() {
    if (booted) return; booted = true;
    populateSelects();
    initComparativaSelectors();
    renderResumen("mes");
    renderLatestTable();
    ChartsMap.initPdfChart("chart-pdf", AC.MONTHS["Septiembre"].tipos);
    renderRecords();
    renderDirectory();
    openTab("gestion");
    navigate("resumen");
    applyMapFilters();
  }
})();
