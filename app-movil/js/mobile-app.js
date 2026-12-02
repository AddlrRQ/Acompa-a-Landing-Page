(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const K = ACM.KEYS;
  const store = {
    get(k, fb) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } },
    del(k) { try { localStorage.removeItem(k); } catch {  } }
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const pad = n => String(n).padStart(2, "0");
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const localISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const fmtDT = ts => { const d = new Date(ts); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fmtDateLong = ts => { const d = new Date(ts); return `${d.getDate()} de ${MES_L[d.getMonth()]} de ${d.getFullYear()}`; };
  const fmtHour = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fmtDur = ms => { const s = Math.max(1, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const fmtSec = ms => String(ms / 1000).replace(".", ",");
  const vibrate = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch {  } };
  const phone = $("#phone");
  const listUrls = [], detailUrls = [];
  const revokeUrls = arr => { arr.splice(0).forEach(u => { try { URL.revokeObjectURL(u); } catch {  } }); };

  function dist(a, b) {
    const R = 6371000, rad = x => x * Math.PI / 180;
    const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const fmtDist = m => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)} km`);
  const walkMin = m => Math.max(1, Math.round(m / 80));
  function nearestZone(lat, lng, max = 700) {
    let best = null, bd = Infinity;
    Object.entries(ACM.ZONE_COORDS).forEach(([n, c]) => { const d = dist([lat, lng], c); if (d < bd) { bd = d; best = n; } });
    return bd <= max ? best : null;
  }

  let toastTimer;
  function toast(msg, isError = false) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("is-error", isError);
    t.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-show"), 3000);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {  }
      ta.remove(); return ok;
    }
  }
  function getPos(o = {}) {
    return new Promise(res => {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }),
        () => res(null),
        { enableHighAccuracy: !!o.high, timeout: o.timeout || 5000, maximumAge: o.maxAge ?? 30000 });
    });
  }
  const matchZone = lugar => ACM.PORTAL_ZONES.find(z => z.toLowerCase() === String(lugar || "").toLowerCase()) || null;
  const recZone = r => matchZone(r.lugar) || (r.lat != null ? nearestZone(r.lat, r.lng) : null);
  const placeLabel = pos => { const z = nearestZone(pos.lat, pos.lng); return z ? `Cerca de ${z}` : `GPS ${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`; };

  const idb = {
    db: null,
    open() {
      return new Promise((res, rej) => {
        if (this.db) return res(this.db);
        if (!window.indexedDB) return rej(new Error("IndexedDB no disponible"));
        const rq = indexedDB.open("ac_m_audio", 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore("clips");
        rq.onsuccess = () => { this.db = rq.result; res(this.db); };
        rq.onerror = () => rej(rq.error);
      });
    },
    async put(id, blob) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction("clips", "readwrite");
        tx.objectStore("clips").put(blob, id);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    },
    async get(id) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const rq = db.transaction("clips").objectStore("clips").get(id);
        rq.onsuccess = () => res(rq.result || null);
        rq.onerror = () => rej(rq.error);
      });
    },
    async del(id) {
      try { const db = await this.open(); db.transaction("clips", "readwrite").objectStore("clips").delete(id); }
      catch {  }
    }
  };

  const defaults = { emergencyBtn: true, reminders: true, contact: null, theme: "dark", holdMs: 2000, camo: false };
  const scDefaults = { combo: true, hold: false, audio: false, meta: false, help: false };
  let settings = Object.assign({}, defaults, store.get(K.settings, {}));
  let shortcut = Object.assign({}, scDefaults, store.get(K.shortcut, {}));
  const saveSettings = () => store.set(K.settings, settings);

  function normRec(r) {
    const z = ACM.ZONE_COORDS[r.lugar];
    const base = { lat: null, lng: null, acc: null, approx: false, audio: null, audioStatus: null, shareCode: null, source: "manual" };
    const zoneFill = (z && r.lat == null) ? { lat: z[0], lng: z[1], approx: true } : {};
    return Object.assign(base, zoneFill, r);
  }
  function loadHistory() {
    let h = store.get(K.history, null);
    if (!Array.isArray(h)) { h = clone(ACM.HISTORY_SEED); store.set(K.history, h); }
    return h.map(normRec);
  }
  const saveHistory = h => store.set(K.history, h);
  function patchHistory(id, patch) {
    const h = loadHistory(), r = h.find(x => x.id === id);
    if (!r) return;
    Object.assign(r, patch); saveHistory(h);
    if (current === "historial") renderHistory();
  }

  const tileSets = [];
  function addTiles(map, onDead) {
    const cfg = ACM.TILES[settings.theme];
    const set = { fell: false, errors: 0 };
    set.base = L.tileLayer(cfg.base, { maxNativeZoom: cfg.maxNative, maxZoom: 19, attribution: ACM.TILES.attrEsri }).addTo(map);
    set.ref = L.tileLayer(cfg.ref, { maxNativeZoom: cfg.maxNative, maxZoom: 19 }).addTo(map);
    set.base.on("tileload", () => { set.errors = 0; });
    set.base.on("tileerror", () => {
      set.errors++;
      if (!set.fell && set.errors >= 4) {
        set.fell = true; set.errors = 0;
        map.removeLayer(set.ref);
        set.base.options.maxNativeZoom = ACM.TILES.osm.maxNative;
        set.base.setUrl(ACM.TILES.osm.base);
        if (map.attributionControl) map.attributionControl.addAttribution(ACM.TILES.attrOsm);
      } else if (set.fell && set.errors >= 6 && onDead) { onDead(); }
    });
    tileSets.push(set);
    return set;
  }
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $("#meta-theme").setAttribute("content", theme === "light" ? "#F6F5FB" : "#1A1A24");
    const cfg = ACM.TILES[theme];
    tileSets.forEach(s => { if (!s.fell) { s.base.setUrl(cfg.base); s.ref.setUrl(cfg.ref); } });
  }
  function applyFab() { phone.classList.toggle("no-fab", !settings.emergencyBtn); }
  function applyCamo() {
    $("#brand-title").textContent = settings.camo ? "Movilidad Urbana" : "Acompaña";
    $("#brand-sub").textContent = settings.camo ? "Transporte y rutas" : "Movilidad";
    $("#splash-title").textContent = settings.camo ? "Movilidad Urbana" : "Acompaña";
    document.title = settings.camo ? "Movilidad Urbana" : "Acompaña · Movilidad";
  }

  let current = "splash", backTo = "inicio";
  const TAB_OF = { inicio: "inicio", consulta: "inicio", ruta: "inicio", mapa: "mapa", historial: "historial", ajustes: "ajustes" };

  function go(view) {
    if (current === "ruta" && view !== "ruta") stopTracking();
    if (current === "mapa" && view !== "mapa") { stopWatch(); $("#map-info").hidden = true; }
    if (view === "atajo" && current !== "atajo") backTo = TAB_OF[current] ? current : "inicio";
    $$(".view").forEach(v => (v.hidden = v.dataset.view !== view));
    current = view;
    phone.dataset.view = view;
    const tab = view === "atajo" ? TAB_OF[backTo] : TAB_OF[view];
    $$(".nav__item").forEach(b => b.classList.toggle("is-active", b.dataset.go === tab));
    const el = $(`.view[data-view="${view}"]`); if (el) el.scrollTop = 0;
    applyFabPos();

    if (view === "inicio") renderPlates();
    if (view === "mapa") openMainMap();
    if (view === "historial") renderHistory();
    if (view === "ajustes") renderSettings();
    if (view === "atajo") renderShortcut();
    if (view === "ruta") startTracking();
  }
  $$("[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go)));
  $$("[data-back]").forEach(b => b.addEventListener("click", () => go(backTo)));
  $$("[data-back-home]").forEach(b => b.addEventListener("click", () => go("inicio")));

  let confirmResolve = null;
  function resolveConfirm(val) {
    if (!confirmResolve) return;
    const fn = confirmResolve;
    confirmResolve = null;
    $("#modal-confirm").hidden = true;
    fn(val);
  }
  function askConfirm({ title = "Confirmar acción", text, okLabel = "Confirmar", danger = false }) {
    if (confirmResolve) resolveConfirm(false);
    $("#cfm-title").textContent = title;
    $("#cfm-text").textContent = text;
    const okBtn = $("#cfm-ok");
    okBtn.textContent = okLabel;
    okBtn.className = danger ? "btn btn--outline-danger btn--block" : "btn btn--primary btn--block";
    $("#modal-confirm").hidden = false;
    return new Promise(res => { confirmResolve = res; });
  }
  $("#cfm-ok").addEventListener("click", () => resolveConfirm(true));
  $("#cfm-cancel").addEventListener("click", () => resolveConfirm(false));
  $("#modal-confirm").addEventListener("click", e => {
    if (e.target === $("#modal-confirm")) { e.stopPropagation(); resolveConfirm(false); }
  });

  const openModal = id => { $("#" + id).hidden = false; };
  function closeModals() {
    resolveConfirm(false);
    $$(".modal").forEach(m => (m.hidden = true));
    revokeUrls(detailUrls);
  }
  document.addEventListener("click", e => {
    if (e.target.closest("[data-close]") || e.target.classList.contains("modal")) { closeModals(); onContactCancel(); }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (confirmResolve) { resolveConfirm(false); return; }
      closeModals(); onContactCancel();
    }
  });

  const fab = $("#fab");
  const FAB = 58, EDGE = 12;
  let drag = null, holdTimer = null, rec = null;

  function fabBounds() {
    const h = phone.clientHeight;
    const navH = $(".nav").offsetHeight || 66;
    const min = (parseFloat(getComputedStyle(phone).paddingTop) || 0) + EDGE;
    return { min, max: Math.max(min, h - navH - FAB - EDGE) };
  }
  function applyFabPos() {
    const pos = store.get(K.fab, null);
    if (!pos || !["left", "right"].includes(pos.side)) {
      fab.style.left = fab.style.right = fab.style.top = fab.style.bottom = "";
      return;
    }
    const b = fabBounds();
    fab.style.top = (b.min + clamp(+pos.y || 0, 0, 1) * (b.max - b.min)) + "px";
    fab.style.bottom = "auto";
    if (pos.side === "left") { fab.style.left = EDGE + "px"; fab.style.right = "auto"; }
    else { fab.style.right = EDGE + "px"; fab.style.left = "auto"; }
  }
  function startHold() {
    fab.style.setProperty("--hold", settings.holdMs + "ms");
    fab.classList.add("is-holding");
    holdTimer = setTimeout(() => {
      fab.classList.remove("is-holding");
      if (drag) drag.fired = true;
      quickAlert();
    }, settings.holdMs);
  }
  function cancelHold() { clearTimeout(holdTimer); holdTimer = null; fab.classList.remove("is-holding"); }
  function finishDrag() {
    const w = phone.clientWidth, b = fabBounds();
    const left = parseFloat(fab.style.left) || 0, top = parseFloat(fab.style.top) || b.min;
    const side = left + FAB / 2 < w / 2 ? "left" : "right";
    const y = b.max > b.min ? clamp((top - b.min) / (b.max - b.min), 0, 1) : 1;
    store.set(K.fab, { side, y });
    fab.classList.add("is-snap");
    fab.style.left = (side === "left" ? EDGE : w - FAB - EDGE) + "px";
    setTimeout(() => { fab.classList.remove("is-snap"); applyFabPos(); }, 230);
  }
  function fabTap() {
    if (rec) { stopRecording(); toast("Grabación detenida. Quedó guardada en tu historial."); }
    else go("atajo");
  }

  fab.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try { fab.setPointerCapture(e.pointerId); } catch {  }
    const r = fab.getBoundingClientRect(), pr = phone.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left - pr.left, oy: r.top - pr.top, moved: false, fired: false };
    if (!rec) startHold();
  });
  fab.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 8) { drag.moved = true; cancelHold(); fab.classList.add("is-drag"); }
    if (!drag.moved) return;
    const b = fabBounds(), w = phone.clientWidth;
    fab.style.left = clamp(drag.ox + dx, 0, w - FAB) + "px";
    fab.style.top = clamp(drag.oy + dy, b.min, b.max) + "px";
    fab.style.right = "auto"; fab.style.bottom = "auto";
  });
  function endPointer(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    cancelHold();
    const d = drag; drag = null;
    fab.classList.remove("is-drag");
    if (d.moved) finishDrag();
    else if (!d.fired && !cancelled) fabTap();
  }
  fab.addEventListener("pointerup", e => endPointer(e, false));
  fab.addEventListener("pointercancel", e => endPointer(e, true));
  fab.addEventListener("contextmenu", e => e.preventDefault());
  fab.addEventListener("click", e => { if (e.detail === 0) fabTap(); });
  window.addEventListener("resize", applyFabPos);

  async function quickAlert() {
    if (rec) return;
    vibrate([70, 50, 70]);
    toast("Alerta discreta activada. Guardando tu ubicación…");
    const id = "h-" + Date.now();
    const pos = await getPos({ high: true, timeout: 6000, maxAge: 0 });
    const h = loadHistory();
    h.push({
      id, tipo: "Alerta discreta", lugar: pos ? placeLabel(pos) : "Ubicación no disponible",
      ts: localISO(), published: false, auto: true, source: "pulsacion",
      lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, acc: pos ? pos.acc : null, approx: false,
      audio: null, audioStatus: "pendiente", shareCode: null
    });
    saveHistory(h);
    if (current === "historial") renderHistory();
    if (!pos) toast("Alerta guardada sin ubicación. Revisa el permiso de ubicación.", true);
    await startRecording(id);
  }

  async function startRecording(id) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      patchHistory(id, { audioStatus: "unsupported" });
      toast("Alerta guardada. Este dispositivo no permite grabar audio.", true);
      return;
    }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (err) {
      const denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
      patchHistory(id, { audioStatus: denied ? "denied" : "error" });
      toast(denied ? "Alerta guardada sin audio: falta el permiso del micrófono." : "Alerta guardada, pero no se pudo iniciar el micrófono.", true);
      return;
    }
    try {
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks = [], start = Date.now();
      mr.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const cur = rec; rec = null;
        if (cur) clearTimeout(cur.timer);
        fab.classList.remove("is-rec");
        const ms = Date.now() - start;
        const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" });
        if (!blob.size) { patchHistory(id, { audioStatus: "error" }); return; }
        try {
          await idb.put(id, blob);
          patchHistory(id, { audio: { id, ms, mime: blob.type, size: blob.size }, audioStatus: "guardado" });
        } catch { patchHistory(id, { audioStatus: "error" }); }
      };
      mr.start(1000);
      rec = { mr, id, timer: setTimeout(stopRecording, ACM.LIMITS.audioMs) };
      fab.classList.add("is-rec");
      patchHistory(id, { audioStatus: "grabando" });
      toast("Grabando audio. Toca el botón para detener.");
    } catch {
      stream.getTracks().forEach(t => t.stop());
      patchHistory(id, { audioStatus: "error" });
      toast("Alerta guardada, pero no se pudo grabar el audio.", true);
    }
  }
  function stopRecording() {
    if (rec && rec.mr && rec.mr.state !== "inactive") { try { rec.mr.stop(); } catch {  } }
  }

  const terms = $("#login-terms"), loginBtn = $("#login-btn"), guestBtn = $("#guest-btn");
  terms.addEventListener("change", () => {
    loginBtn.disabled = guestBtn.disabled = !terms.checked;
    const h = $("#terms-hint");
    h.textContent = terms.checked ? "Términos aceptados" : "Marca esta casilla para poder continuar";
    h.style.color = terms.checked ? "var(--success)" : "";
  });
  $("#login-form").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#login-email").value.trim(), pass = $("#login-pass").value, err = $("#login-error");
    err.textContent = "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = "Escribe un correo válido, por ejemplo nombre@correo.com."; return; }
    if (pass.length < 4) { err.textContent = "Tu contraseña debe tener al menos 4 caracteres."; return; }
    store.set(K.session, "user"); go("inicio");
  });
  guestBtn.addEventListener("click", () => { if (terms.checked) { store.set(K.session, "guest"); go("inicio"); } });

  const normPlate = raw => String(raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
  function formatPlate(raw) {
    const n = normPlate(raw);
    if (n.length === 6) return n.slice(0, 3) + "-" + n.slice(3);
    if (n.length === 5) return /^[A-Z]{2}\d{3}$/.test(n) ? n.slice(0, 2) + "-" + n.slice(2) : n.slice(0, 3) + "-" + n.slice(3);
    return n;
  }
  function fmtPlateInput(v) {
    const raw = normPlate(v).slice(0, 6);
    if (raw.length <= 2) return raw;
    if (/^[A-Z]{2}\d{1,3}$/.test(raw)) return raw.slice(0, 2) + "-" + raw.slice(2);
    return raw.length > 3 ? raw.slice(0, 3) + "-" + raw.slice(3) : raw;
  }
  $("#plate-input").addEventListener("input", e => { e.target.value = fmtPlateInput(e.target.value); });
  $("#search-input").addEventListener("input", e => {
    const t = e.target.value.trim();
    if (/^[A-Za-z]{2,3}[-\s]?\d{1,3}$/.test(t)) e.target.value = fmtPlateInput(t);
  });

  function loadDrafts() {
    const d = store.get(K.drafts, []);
    return (Array.isArray(d) ? d : []).filter(x => x && x.placa).sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  }
  function savePlate(raw) {
    const n = normPlate(raw);
    if (!/^[A-Z0-9]{5,6}$/.test(n)) return false;
    const placa = formatPlate(n);
    const rest = loadDrafts().filter(x => x.placa !== placa);
    rest.unshift({ placa, ts: localISO() });
    store.set(K.drafts, rest.slice(0, ACM.LIMITS.plates));
    return true;
  }
  function renderPlates() {
    const list = loadDrafts().slice(0, ACM.LIMITS.platesShown);
    $("#plates-wrap").hidden = !list.length;
    $("#plate-list").innerHTML = list.map(p =>
      `<li><button class="plate-chip" type="button" data-plate="${esc(p.placa)}"><b>${esc(p.placa)}</b><span>Consultar</span></button><button class="plate-del" type="button" data-del="${esc(p.placa)}" aria-label="Borrar placa ${esc(p.placa)}">✕</button></li>`).join("");
  }
  $("#plate-list").addEventListener("click", e => {
    const c = e.target.closest("[data-plate]"), d = e.target.closest("[data-del]");
    if (c) consultPlate(c.dataset.plate);
    if (d) { store.set(K.drafts, loadDrafts().filter(x => x.placa !== d.dataset.del)); renderPlates(); toast("Placa borrada"); }
  });
  $("#plate-save").addEventListener("click", () => {
    const input = $("#plate-input");
    if (!savePlate(input.value)) { toast("Revisa la placa: debe tener 5 o 6 caracteres, por ejemplo ABC-123 o AB-123.", true); return; }
    input.value = "";
    $("#plate-hint").textContent = "Placa guardada. Tócala aquí abajo para consultarla.";
    renderPlates();
    toast("Placa guardada en tu teléfono");
  });

  function consultPlate(raw) {
    const n = normPlate(raw);
    if (!/^[A-Z0-9]{5,6}$/.test(n)) {
      toast("Por ahora puedo consultar placas de 5 o 6 caracteres, como ABC-123 o AB-123.", true); return;
    }
    renderConsulta(formatPlate(n));
    go("consulta");
  }
  $("#search-form").addEventListener("submit", e => { e.preventDefault(); consultPlate($("#search-input").value); });
  $("#btn-share-route").addEventListener("click", () => go("ruta"));

  const scToggles = ["audio", "meta", "help"];
  function setState(id) { const inp = $("#" + id); $("#" + inp.dataset.state).textContent = inp.checked ? "Activado" : "Desactivado"; }
  function renderShortcut() {
    $("#sc-combo").checked = shortcut.combo;
    $("#sc-hold").checked = shortcut.hold;
    scToggles.forEach(k => { $("#sc-" + k).checked = shortcut[k]; setState("sc-" + k); });
    $("#sc-hint").textContent = `Mantén presionado el botón flotante durante ${fmtSec(settings.holdMs)} s para guardar tu ubicación y grabar audio sin abrir esta pantalla.`;
  }
  scToggles.forEach(k => $("#sc-" + k).addEventListener("change", () => setState("sc-" + k)));

  $("#sc-save").addEventListener("click", async () => {
    const cfg = {
      combo: $("#sc-combo").checked, hold: $("#sc-hold").checked,
      audio: $("#sc-audio").checked, meta: $("#sc-meta").checked, help: $("#sc-help").checked
    };
    if (!cfg.combo && !cfg.hold) { toast("Elige al menos un método de activación.", true); return; }
    shortcut = cfg; store.set(K.shortcut, shortcut);

    const btn = $("#sc-save"); btn.disabled = true;
    const pos = cfg.meta ? await getPos({ high: true, timeout: 5000 }) : null;
    btn.disabled = false;

    const lugar = !cfg.meta ? "Sin metadatos de ubicación" : pos ? placeLabel(pos) : "Ubicación no disponible";
    const h = loadHistory();
    h.push({
      id: "h-" + Date.now(), tipo: "Alerta discreta", lugar, ts: localISO(), published: false, auto: true, source: "atajo",
      lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, acc: pos ? pos.acc : null, approx: false,
      audio: null, audioStatus: null, shareCode: null
    });
    saveHistory(h);

    let msg = "Configuración guardada. Se creó un registro privado en tu historial.";
    if (cfg.help) msg = settings.contact ? `Aviso simulado a ${settings.contact.nombre}. Registro guardado.` : "Agrega un contacto de emergencia en Ajustes para pedir ayuda.";
    toast(msg, cfg.help && !settings.contact);
    go(backTo);
  });

  let currentPlate = "";
  function renderConsulta(code) {
    currentPlate = code;
    $("#cp-code").textContent = code;
    const d = ACM.PLATES[code];
    const alert = $("#cp-alert"), types = $("#cp-types");
    if (d) {
      const s = d.total === 1 ? "" : "s";
      alert.className = "card warn-card";
      alert.innerHTML = `<span class="warn-title">Atención: ${d.total} reporte${s} previo${s} comunitario${s} asociado${s} a este vehículo</span>
        <p>Son reportes comunitarios, no una declaración de culpabilidad.</p>`;
      types.innerHTML = `<h3>Tipos reportados</h3><ul class="type-list">${d.tipos.map(([t, n]) => `<li><span>${esc(t)}</span><b>${n}x</b></li>`).join("")}</ul>`;
    } else {
      alert.className = "card safe-card";
      alert.innerHTML = `<span class="ok">Sin reportes comunitarios asociados a este vehículo</span>
        <p class="small">La ausencia de reportes no garantiza seguridad. Mantén tus precauciones habituales.</p>`;
      types.innerHTML = `<h3>Tipos reportados</h3><p class="muted small">Ninguno registrado.</p>`;
    }
  }
  $("#cp-save-plate").addEventListener("click", () => {
    if (savePlate(currentPlate)) toast(`Placa ${currentPlate} anotada en tu trayecto`);
    else toast("No se pudo guardar esta placa.", true);
  });
  $("#cp-home").addEventListener("click", () => { $("#search-input").value = ""; go("inicio"); });

  let mainMap = null, hotCircle, nightLayer, sheltersLayer, commercialLayer, routeLine, gridLayer;
  let userMarker, accCircle, userGps = null, watchId = null, navigating = false, target = null;
  const layerState = { noche: false, comercial: false, refugios: true };
  const divIcon = (cls, html, size) => L.divIcon({ className: "", html: `<div class="${cls}">${html}</div>`, iconSize: size, iconAnchor: [size[0] / 2, size[1] / 2] });
  const userLatLng = () => (userGps ? [userGps.lat, userGps.lng] : ACM.MAP.userPos);
  const routePoints = () => { const u = userLatLng(), t = target.pos; return [u, [u[0], t[1]], t]; };

  function showInfo(title, text, label, fn) {
    $("#mi-title").textContent = title;
    $("#mi-text").textContent = text;
    const b = $("#mi-action");
    b.hidden = !label;
    if (label) { b.textContent = label; b.onclick = fn; }
    $("#map-info").hidden = false;
  }
  $("#map-info-x").addEventListener("click", () => { $("#map-info").hidden = true; });

  function updateNearest() {
    if (!mainMap) return;
    const M = ACM.MAP;
    if (!target) target = M.shelters[0];
    const u = userLatLng(), d = dist(u, target.pos);
    const real = userGps && d <= 5000;
    $("#mc-eyebrow").textContent = real ? `Refugio a ${fmtDist(d)}` : (target === M.shelters[0] ? "Refugio más cercano a 200m" : "Refugio elegido");
    $("#mc-name").textContent = target.name;
    const mins = real ? walkMin(d) : 3;
    $("#route-meta").innerHTML = navigating
      ? `Ruta peatonal activa · <b class="ok">${esc(target.status)}</b>`
      : `${mins} min a pie · <b class="ok">${esc(target.status)}</b>`;
    routeLine.setLatLngs(routePoints());
  }
  function chooseShelter(s) {
    target = s; updateNearest();
    $("#map-info").hidden = true;
    toast(`Destino elegido: ${s.name}`);
  }
  function setUser(pos) {
    userGps = pos;
    if (!mainMap) return;
    userMarker.setLatLng([pos.lat, pos.lng]);
    accCircle.setLatLng([pos.lat, pos.lng]).setRadius(Math.max(pos.acc || 0, 10));
    if (!mainMap.hasLayer(accCircle)) accCircle.addTo(mainMap);
    updateNearest();
  }
  function startWatch() {
    if (watchId !== null || !navigator.geolocation) return;
    try {
      watchId = navigator.geolocation.watchPosition(
        p => setUser({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }),
        () => {  },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
    } catch { watchId = null; }
  }
  function stopWatch() {
    if (watchId !== null) { try { navigator.geolocation.clearWatch(watchId); } catch {  } watchId = null; }
  }

  function openMainMap() {
    if (mainMap) { setTimeout(() => mainMap.invalidateSize(), 80); startWatch(); return; }
    const M = ACM.MAP;
    mainMap = L.map("map-main", { zoomControl: false, attributionControl: false }).setView(M.center, 16);
    L.control.attribution({ position: "topright", prefix: false }).addTo(mainMap);

    gridLayer = L.layerGroup();
    for (let lat = -12.056; lat <= -12.034; lat += 0.0018) gridLayer.addLayer(L.polyline([[lat, -77.056], [lat, -77.030]], { color: "#36364A", weight: 1, interactive: false }));
    for (let lng = -77.056; lng <= -77.030; lng += 0.0018) gridLayer.addLayer(L.polyline([[-12.056, lng], [-12.034, lng]], { color: "#36364A", weight: 1, interactive: false }));
    let gridOn = false;
    addTiles(mainMap, () => { if (!gridOn) { gridLayer.addTo(mainMap); gridLayer.eachLayer(l => l.bringToBack()); gridOn = true; } });

    hotCircle = L.circle(M.hot.pos, { radius: M.hot.radius, color: "#F4A6A6", fillColor: "#F4A6A6", fillOpacity: .22, weight: 2 }).addTo(mainMap)
      .bindTooltip(M.hot.label, { permanent: true, direction: "center", className: "zone-tip" });
    hotCircle.on("click", () => showInfo("Zona con más reportes",
      "Aquí se concentran los reportes de la comunidad. Si puedes, elige calles con luz y comercios abiertos."));

    nightLayer = L.layerGroup([
      L.circle(M.hot.pos, { radius: M.hot.radius + 70, color: "#F4A6A6", weight: 0, fillColor: "#F4A6A6", fillOpacity: .12, interactive: false }),
      ...M.shelters.map(s => L.circle(s.pos, { radius: 70, color: "#B8A4F8", weight: 0, fillColor: "#B8A4F8", fillOpacity: .18, interactive: false })),
      ...M.commercial.map(c => L.circle(c.pos, { radius: 45, color: "#FFD98A", weight: 0, fillColor: "#FFD98A", fillOpacity: .22, interactive: false }))
    ]);

    sheltersLayer = L.layerGroup(M.shelters.map(s => {
      const m = L.marker(s.pos, { icon: divIcon("pin" + (s.kind === "serenazgo" ? " pin--srz" : ""), "+", [28, 28]) });
      m.on("click", () => showInfo(s.name,
        `${ACM.SHELTER_KINDS[s.kind] || "Refugio"} · ${s.status} · a ${fmtDist(dist(userLatLng(), s.pos))} de ti.`,
        "Ir a este refugio", () => chooseShelter(s)));
      return m;
    }));
    commercialLayer = L.layerGroup(M.commercial.map(c => {
      const m = L.marker(c.pos, { icon: divIcon("pin pin--shop", "●", [20, 20]) });
      m.on("click", () => showInfo(c.name, "Comercio con gente y luz. Puedes entrar si necesitas un lugar donde esperar."));
      return m;
    }));

    target = M.shelters[0];
    routeLine = L.polyline([M.userPos, [M.userPos[0], target.pos[1]], target.pos], { color: "#B8A4F8", weight: 5, opacity: .95, dashArray: "2 10", lineCap: "round" }).addTo(mainMap);
    accCircle = L.circle(M.userPos, { radius: 20, color: "#5BA8FF", weight: 1, fillColor: "#5BA8FF", fillOpacity: .12, interactive: false });
    userMarker = L.marker(M.userPos, { icon: divIcon("me", "", [16, 16]), interactive: false, zIndexOffset: 1000 }).addTo(mainMap);

    mainMap.on("click", () => { $("#map-info").hidden = true; });
    applyLayers(); updateNearest();
    setTimeout(() => mainMap.invalidateSize(), 120);
    startWatch();
  }

  function applyLayers() {
    if (!mainMap) return;
    layerState.noche ? nightLayer.addTo(mainMap) : mainMap.removeLayer(nightLayer);
    hotCircle.setStyle({ fillOpacity: layerState.noche ? .4 : .22 });
    layerState.comercial ? commercialLayer.addTo(mainMap) : mainMap.removeLayer(commercialLayer);
    layerState.refugios ? sheltersLayer.addTo(mainMap) : mainMap.removeLayer(sheltersLayer);
    $$(".chip[data-layer]").forEach(c => { const on = layerState[c.dataset.layer]; c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", String(on)); });
  }
  $$(".chip[data-layer]").forEach(c => c.addEventListener("click", () => { layerState[c.dataset.layer] = !layerState[c.dataset.layer]; applyLayers(); }));

  $("#btn-locate").addEventListener("click", async () => {
    if (!mainMap) return;
    const b = $("#btn-locate"); b.classList.add("is-busy");
    const pos = await getPos({ high: true, timeout: 7000, maxAge: 0 });
    b.classList.remove("is-busy");
    if (pos) { setUser(pos); mainMap.setView([pos.lat, pos.lng], Math.max(mainMap.getZoom(), 16)); }
    else { mainMap.setView(ACM.MAP.userPos, 16); toast("No pudimos obtener tu ubicación. Revisa el permiso de ubicación.", true); }
  });

  $("#btn-go-now").addEventListener("click", () => {
    if (!mainMap) return;
    navigating = !navigating;
    routeLine.setStyle(navigating ? { dashArray: null, weight: 6, opacity: 1 } : { dashArray: "2 10", weight: 5, opacity: .95 });
    const el = routeLine.getElement(); if (el) el.classList.toggle("route-anim", navigating);
    if (navigating) mainMap.fitBounds(routeLine.getBounds(), { padding: [60, 60], maxZoom: 18 });
    $("#btn-go-now").textContent = navigating ? "Detener ruta" : "Ir ahora";
    updateNearest();
    toast(navigating ? `Ruta peatonal hacia ${target.name}` : "Ruta detenida");
  });

  let histFilter = "todos";
  $("#btn-filter").addEventListener("click", () => { const r = $("#filter-row"); r.hidden = !r.hidden; });
  $$("[data-hf]").forEach(b => b.addEventListener("click", () => {
    histFilter = b.dataset.hf;
    $$("[data-hf]").forEach(x => x.classList.toggle("is-on", x === b));
    renderHistory();
  }));

  function audioBlock(r) {
    if (r.audio) return `<div class="rec__audio"><button class="audio-btn" type="button" data-act="play">▶ Escuchar audio · ${fmtDur(r.audio.ms)}</button></div>`;
    if (r.audioStatus && ACM.AUDIO_STATUS[r.audioStatus]) return `<p class="tiny muted">${esc(ACM.AUDIO_STATUS[r.audioStatus])}</p>`;
    return "";
  }
  function recCard(r) {
    const badges = (r.published ? '<span class="tag tag--ok">Publicado</span>' : '<span class="tag">Privado</span>')
      + (r.auto ? ' <span class="tag tag--auto">Alerta automática</span>' : "")
      + (r.shareCode ? ` <span class="tag">${esc(r.shareCode)}</span>` : "");
    return `<article class="card rec" data-id="${esc(r.id)}">
      <div class="rec__top"><div><h4>${esc(r.tipo)}</h4><p class="muted small">${fmtDT(r.ts)}</p></div><div>${badges}</div></div>
      <p class="rec__place">${esc(r.lugar)}</p>
      ${audioBlock(r)}
      <div class="rec__actions">
        <button class="btn btn--outline btn--sm" type="button" data-act="detail">Ver detalle</button>
        <button class="btn btn--ghost btn--sm" type="button" data-act="delete" aria-label="Eliminar registro">Eliminar</button>
      </div></article>`;
  }
  function renderHistory() {
    revokeUrls(listUrls);
    let list = loadHistory().slice().sort((a, b) => b.ts.localeCompare(a.ts));
    if (histFilter === "privados") list = list.filter(r => !r.published);
    if (histFilter === "publicados") list = list.filter(r => r.published);
    const root = $("#hist-list");
    if (!list.length) {
      root.innerHTML = `<p class="empty">${histFilter === "todos"
        ? "Aún no tienes registros. Cuando guardes una alerta discreta, aparecerá aquí."
        : "No hay registros con este filtro."}</p>`;
      return;
    }
    const groups = {};
    list.forEach(r => { const d = new Date(r.ts); const k = `${MES_L[d.getMonth()]} de ${d.getFullYear()}`; (groups[k] = groups[k] || []).push(r); });
    root.innerHTML = Object.entries(groups).map(([k, items]) =>
      `<h3 class="month">${k.charAt(0).toUpperCase() + k.slice(1)}<span>${items.length} registro${items.length === 1 ? "" : "s"}</span></h3>${items.map(recCard).join("")}`).join("");
  }

  async function playInto(container, r, bucket) {
    try {
      const blob = await idb.get(r.audio.id);
      if (!blob) { toast("No encontramos este audio en tu dispositivo.", true); return; }
      const url = URL.createObjectURL(blob); bucket.push(url);
      container.innerHTML = `<audio controls autoplay src="${url}"></audio>`;
    } catch { toast("No se pudo reproducir el audio.", true); }
  }

  $("#hist-list").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const card = b.closest("[data-id]"), id = card.dataset.id;
    if (b.dataset.act === "detail") openDetail(id);
    if (b.dataset.act === "delete") deleteRecord(id);
    if (b.dataset.act === "play") {
      const r = loadHistory().find(x => x.id === id);
      if (r && r.audio) playInto(card.querySelector(".rec__audio"), r, listUrls);
    }
  });

  async function deleteRecord(id) {
    const ok = await askConfirm({
      title: "Eliminar registro privado",
      text: "¿Eliminar este registro privado? No podrás recuperarlo.",
      okLabel: "Sí, eliminar",
      danger: true
    });
    if (!ok) return;
    const r = loadHistory().find(x => x.id === id);
    if (r && r.audio) idb.del(r.audio.id);
    saveHistory(loadHistory().filter(x => x.id !== id));
    renderHistory(); toast("Registro eliminado");
  }

  async function shareRecord(id) {
    const r = loadHistory().find(x => x.id === id); if (!r) return;
    const all = store.get(K.shared, {});
    if (r.shareCode && all[r.shareCode]) {
      const copied = await copyText(r.shareCode);
      toast(copied ? `Código ${r.shareCode} copiado` : `Tu código: ${r.shareCode}`);
      return;
    }
    const accepted = await askConfirm({
      title: "Generar código institucional",
      text: "Se creará un código para que una institución vea la fecha, la hora y la zona de este registro. No incluye tu audio ni tus coordenadas exactas.",
      okLabel: "Generar código"
    });
    if (!accepted) return;
    let code; do { code = "AC-" + (1000 + Math.floor(Math.random() * 9000)); } while (all[code]);
    all[code] = {
      fecha: r.ts.slice(0, 10), hora: r.ts.slice(11, 16),
      zona: recZone(r) || "Zona no especificada",
      descripcion: `Registro compartido voluntariamente por la usuaria: ${r.tipo}.`
    };
    store.set(K.shared, all);
    patchHistory(id, { shareCode: code });
    if (!$("#modal-detail").hidden && detailId === id) openDetail(id);
    const ok = await copyText(code);
    toast(ok ? `Código ${code} copiado` : `Tu código: ${code}`);
  }

  let detailId = null;
  function openDetail(id) {
    const r = loadHistory().find(x => x.id === id); if (!r) return;
    detailId = id;
    revokeUrls(detailUrls);
    const coords = r.lat != null
      ? `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}${r.approx ? " (aprox. de la zona)" : r.acc ? ` (±${r.acc} m)` : ""}`
      : "Sin ubicación guardada";
    const rows = [
      ["Tipo", r.tipo],
      ["Fecha", fmtDateLong(r.ts)],
      ["Hora", fmtHour(r.ts)],
      ["Lugar", r.lugar],
      ["Coordenadas", coords],
      ["Zona cercana", recZone(r) || "Sin zona cercana"],
      ["Estado", r.published ? "Publicado de forma anónima" : "Privado, solo tú lo ves"]
    ];
    if (r.shareCode) rows.push(["Código institucional", r.shareCode]);
    if (r.audio) rows.push(["Audio", `${fmtDur(r.audio.ms)} · ${Math.max(1, Math.round(r.audio.size / 1024))} KB`]);
    else if (r.audioStatus && ACM.AUDIO_STATUS[r.audioStatus]) rows.push(["Audio", ACM.AUDIO_STATUS[r.audioStatus]]);
    $("#det-list").innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("#det-audio").innerHTML = r.audio ? `<div class="rec__audio" id="det-audio-box"><button class="audio-btn" type="button" id="det-play">▶ Escuchar audio</button></div>` : "";
    const play = $("#det-play");
    if (play) play.addEventListener("click", () => playInto($("#det-audio-box"), r, detailUrls));
    $("#det-publish").disabled = r.published;
    $("#det-publish").textContent = r.published ? "Ya está publicado" : "Publicar anónimamente";
    $("#det-share").textContent = r.shareCode ? `Copiar código (${r.shareCode})` : "Generar código para una institución";
    openModal("modal-detail");
  }
  $("#det-publish").addEventListener("click", () => { const id = detailId; closeModals(); openPublish(id); });
  $("#det-share").addEventListener("click", () => shareRecord(detailId));

  let publishId = null;
  $("#pub-type").innerHTML = '<option value="">Selecciona el tipo…</option>' + ACM.PUBLISH_TYPES.map(t => `<option>${t}</option>`).join("");
  function openPublish(id) {
    const r = loadHistory().find(x => x.id === id); if (!r) return;
    publishId = id;
    const d = new Date(r.ts);
    $("#pub-ref").textContent = `Registro: ${r.lugar} · ${d.getDate()} ${MES[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}. Solo se publicará cuando lo autorices.`;
    const guess = ACM.PUBLISH_TYPES.includes(r.tipo) ? r.tipo : (ACM.GUESS_TYPE[r.tipo] || "");
    $("#pub-type").value = guess;
    $("#pub-anon").checked = true; updateAnonNote();
    $("#pub-error").textContent = "";
    openModal("modal-publish");
  }
  function updateAnonNote() {
    $("#pub-note").textContent = $("#pub-anon").checked
      ? "Sin nombre ni datos personales. Tu historial privado se conserva."
      : "Tu identidad no se incluye en el reporte, pero este no se marcará como anónimo.";
  }
  $("#pub-anon").addEventListener("change", updateAnonNote);
  $("#pub-form").addEventListener("submit", e => {
    e.preventDefault();
    const tipo = $("#pub-type").value;
    if (!tipo) { $("#pub-error").textContent = "Selecciona el tipo de incidente para continuar."; return; }
    const hist = loadHistory(), r = hist.find(x => x.id === publishId); if (!r) return;

    let recs = store.get(K.records, null);
    if (!Array.isArray(recs)) recs = clone(ACM.RECORDS_SEED);
    const max = recs.reduce((m, x) => Math.max(m, parseInt(String(x.id).replace("R-", ""), 10) || 0), 0);
    const reporte = {
      id: "R-" + String(max + 1).padStart(3, "0"), canal: "App",
      fecha: r.ts.slice(0, 10), hora: r.ts.slice(11, 16),
      zona: recZone(r), tipo: ACM.TYPE_MAP[tipo] || null
    };
    if (!$("#pub-anon").checked) reporte.anonimo = false;
    recs.push(reporte);
    store.set(K.records, recs);

    r.published = true; r.reportId = reporte.id; saveHistory(hist);
    closeModals(); renderHistory();
    toast("Reporte publicado de forma anónima");
  });

  function renderSettings() {
    $("#set-emergency").checked = settings.emergencyBtn;
    $("#set-reminders").checked = settings.reminders;
    $("#set-contact").checked = !!settings.contact;
    $("#set-camo").checked = !!settings.camo;
    $("#set-hold").value = String(settings.holdMs);
    $$('input[name="theme"]').forEach(r => (r.checked = r.value === settings.theme));
    $("#contact-alert").hidden = !!settings.contact;
    $("#contact-saved").hidden = !settings.contact;
    if (settings.contact) { $("#contact-name").textContent = settings.contact.nombre; $("#contact-phone").textContent = settings.contact.telefono; }
  }
  $("#set-emergency").addEventListener("change", e => { settings.emergencyBtn = e.target.checked; saveSettings(); applyFab(); });
  $("#set-reminders").addEventListener("change", e => { settings.reminders = e.target.checked; saveSettings(); });
  $("#set-camo").addEventListener("change", e => {
    settings.camo = e.target.checked; saveSettings(); applyCamo();
    toast(settings.camo ? "Modo camuflaje activado" : "Modo camuflaje desactivado");
  });
  $("#set-hold").addEventListener("change", e => {
    settings.holdMs = [1500, 2000, 3000].includes(+e.target.value) ? +e.target.value : 2000;
    saveSettings(); toast(`Pulsación larga: ${fmtSec(settings.holdMs)} s`);
  });
  $("#btn-reset-fab").addEventListener("click", () => { store.del(K.fab); applyFabPos(); toast("El botón flotante volvió a su posición original"); });
  $$('input[name="theme"]').forEach(r => r.addEventListener("change", () => { settings.theme = r.value; saveSettings(); applyTheme(settings.theme); }));

  let contactPending = false;
  function openContact() {
    contactPending = true;
    $("#ct-name").value = settings.contact ? settings.contact.nombre : "";
    $("#ct-phone").value = settings.contact ? settings.contact.telefono : "";
    $("#ct-error").textContent = "";
    openModal("modal-contact");
  }
  function onContactCancel() { if (contactPending) { contactPending = false; if (current === "ajustes") renderSettings(); } }
  async function removeContact() {
    const ok = await askConfirm({
      title: "Quitar contacto de emergencia",
      text: "¿Quitar a esta persona como tu contacto de emergencia?",
      okLabel: "Quitar contacto",
      danger: true
    });
    if (!ok) return false;
    settings.contact = null; saveSettings(); renderSettings();
    toast("Contacto eliminado");
    return true;
  }
  $("#set-contact").addEventListener("change", async e => {
    if (e.target.checked) openContact();
    else if (settings.contact) { if (!(await removeContact())) renderSettings(); }
    else renderSettings();
  });
  $("#btn-add-contact").addEventListener("click", openContact);
  $("#btn-edit-contact").addEventListener("click", openContact);
  $("#btn-del-contact").addEventListener("click", () => { removeContact(); });
  $("#contact-form").addEventListener("submit", e => {
    e.preventDefault();
    const nombre = $("#ct-name").value.trim(), tel = $("#ct-phone").value.trim();
    if (nombre.length < 2) { $("#ct-error").textContent = "Escribe el nombre de tu contacto."; return; }
    if (tel.replace(/\D/g, "").length < 7) { $("#ct-error").textContent = "Escribe un teléfono válido, con al menos 7 dígitos."; return; }
    settings.contact = { nombre, telefono: tel }; saveSettings();
    contactPending = false; closeModals(); renderSettings();
    toast("Contacto de emergencia guardado");
  });
  $("#set-save").addEventListener("click", () => { saveSettings(); toast("Configuración guardada"); });

  let routeMap = null, doneLine, restLine, tripMarker, tripTimer, step = 0, sec = 5, linkShared = false;
  function renderContacts() {
    const a = settings.contact ? settings.contact.nombre : "Contacto A";
    $("#contacts-list").innerHTML =
      `<li><span>${esc(a)}</span><span class="st on">Enlace activo</span></li>` +
      `<li><span>Contacto B</span><span class="st ${linkShared ? "on" : ""}">${linkShared ? "Enlace activo" : "Sin enlace"}</span></li>`;
  }
  function paintTrip(center = true) {
    const R = ACM.TRIP.route, last = R.length - 1;
    doneLine.setLatLngs(R.slice(0, step + 1));
    restLine.setLatLngs(R.slice(step));
    tripMarker.setLatLng(R[step]);
    if (center && routeMap) routeMap.panTo(R[step], { animate: true, duration: 0.6 });
    const eta = step >= last ? 0 : Math.max(1, Math.round(ACM.TRIP.etaStart * (last - step) / (last - ACM.TRIP.startStep)));
    $("#eta").textContent = eta ? `${eta} min` : "Llegaste";
  }
  function startTracking() {
    const T = ACM.TRIP;
    if (!routeMap) {
      routeMap = L.map("map-route", { zoomControl: false }).setView(T.route[T.startStep], 15);
      addTiles(routeMap);
      restLine = L.polyline([], { color: "#B8A4F8", weight: 4, opacity: .55, dashArray: "2 9", lineCap: "round" }).addTo(routeMap);
      doneLine = L.polyline([], { color: "#B8A4F8", weight: 6, opacity: 1 }).addTo(routeMap);
      L.circleMarker(T.route[T.route.length - 1], { radius: 8, color: "#F4A6A6", fillColor: "#F4A6A6", fillOpacity: .9 }).addTo(routeMap).bindTooltip("Av. Central", { direction: "top" });
      tripMarker = L.marker(T.route[T.startStep], { icon: divIcon("me", "", [16, 16]) }).addTo(routeMap);
    }
    step = T.startStep; sec = 5; linkShared = false;
    paintTrip(false); renderContacts();
    routeMap.fitBounds(L.polyline(T.route).getBounds(), { padding: [30, 30] });
    $("#live-text").textContent = "Ubicación actualizada hace 5 s";
    setTimeout(() => routeMap.invalidateSize(), 120);
    clearInterval(tripTimer);
    tripTimer = setInterval(() => {
      sec++;
      if (sec > 5) { sec = 0; if (step < T.route.length - 1) { step++; paintTrip(true); } }
      $("#live-text").textContent = `Ubicación actualizada hace ${sec || 1} s`;
    }, 1000);
  }
  function stopTracking() { clearInterval(tripTimer); tripTimer = null; }

  $("#btn-share-link").addEventListener("click", async () => {
    const token = Math.random().toString(36).slice(2, 10);
    const ok = await copyText(`https://acompana.app/ruta/${token}`);
    linkShared = true; renderContacts();
    toast(ok ? "Enlace copiado · Válido solo durante el trayecto" : "No se pudo copiar el enlace", !ok);
  });
  $("#btn-stop").addEventListener("click", () => {
    toast("Seguimiento finalizado. El enlace ya no muestra tu ubicación.");
    go("inicio");
  });

  const callEl = $("#call-screen");
  let callWait = null, callTick = null, ringTimer = null, ringCtx = null;

  function callerName() { return (settings.contact && settings.contact.nombre) || "Mamá"; }
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ringCtx = ringCtx || new AC();
      if (ringCtx.state === "suspended") ringCtx.resume();
    } catch {  }
  }
  function beep() {
    if (!ringCtx) return;
    try {
      const t = ringCtx.currentTime, o = ringCtx.createOscillator(), g = ringCtx.createGain();
      o.type = "sine"; o.frequency.value = 440;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(ringCtx.destination);
      o.start(t); o.stop(t + 1);
    } catch {  }
  }
  function startRing() {
    stopRing();
    beep(); vibrate([400, 250, 400]);
    ringTimer = setInterval(() => { beep(); vibrate([400, 250, 400]); }, 2000);
  }
  function stopRing() { clearInterval(ringTimer); ringTimer = null; vibrate(0); }

  function scheduleFakeCall() {
    if (callWait || !callEl.hidden) { toast("La llamada simulada ya está en camino."); return; }
    unlockAudio();
    const secs = Math.round(ACM.LIMITS.callDelay / 1000);
    toast(`Recibirás una llamada en ${secs} s. Puedes bloquear la pantalla.`);
    callWait = setTimeout(() => { callWait = null; showCall(); }, ACM.LIMITS.callDelay);
  }
  function showCall() {
    const name = callerName();
    $("#call-name").textContent = name;
    $("#call-sub").textContent = "móvil";
    $("#call-avatar").textContent = name.trim().charAt(0).toUpperCase() || "M";
    $("#call-state").textContent = "Llamada entrante…";
    $("#call-incoming").hidden = false;
    $("#call-active").hidden = true;
    callEl.hidden = false;
    startRing();
  }
  function acceptCall() {
    stopRing();
    $("#call-incoming").hidden = true;
    $("#call-active").hidden = false;
    let s = 0;
    $("#call-state").textContent = "00:00";
    clearInterval(callTick);
    callTick = setInterval(() => { s++; $("#call-state").textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; }, 1000);
  }
  function endCall() {
    stopRing();
    clearTimeout(callWait); callWait = null;
    clearInterval(callTick); callTick = null;
    callEl.hidden = true;
  }
  $$("[data-fake-call]").forEach(b => b.addEventListener("click", scheduleFakeCall));
  $("#call-accept").addEventListener("click", acceptCall);
  $("#call-decline").addEventListener("click", endCall);
  $("#call-hang").addEventListener("click", endCall);

  applyTheme(settings.theme);
  applyFab();
  applyCamo();
  loadHistory();
  applyFabPos();
  setTimeout(() => go(store.get(K.session, null) ? "inicio" : "login"), 1500);
})();
