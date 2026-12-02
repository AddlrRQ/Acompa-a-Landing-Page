window.ACM = {
  KEYS: {
    session: "ac_m_session",
    history: "ac_m_history",
    settings: "ac_m_settings",
    shortcut: "ac_m_shortcut",
    drafts: "ac_m_plate_drafts",
    fab: "ac_m_fab",
    records: "ac_records",
    shared: "ac_shared_incidents"
  },

  LIMITS: { audioMs: 60000, plates: 10, platesShown: 4, callDelay: 5000 },

  TILES: {
    dark: {
      base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      ref: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      maxNative: 16
    },
    light: {
      base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      ref: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      maxNative: 16
    },
    osm: { base: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxNative: 19 },
    attrEsri: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    attrOsm: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  },

  HISTORY_SEED: [
    { id: "h-1", tipo: "Acoso en colectivo",      lugar: "Paradero Central", ts: "2026-09-30T19:12", published: false, lat: -12.0525, lng: -77.0430, approx: true, audio: null, audioStatus: null, source: "ejemplo" },
    { id: "h-2", tipo: "Seguimiento en la calle", lugar: "Mercado",          ts: "2026-09-27T20:46", published: false, lat: -12.0475, lng: -77.0535, approx: true, audio: null, audioStatus: null, source: "ejemplo" },
    { id: "h-3", tipo: "Acoso verbal",            lugar: "Estación Norte",   ts: "2026-09-23T18:35", published: false, lat: -12.0375, lng: -77.0425, approx: true, audio: null, audioStatus: null, source: "ejemplo" },
    { id: "h-4", tipo: "Acoso en colectivo",      lugar: "Av. Central",      ts: "2026-09-18T21:08", published: false, lat: -12.0500, lng: -77.0480, approx: true, audio: null, audioStatus: null, source: "ejemplo" }
  ],

  ZONE_COORDS: {
    "Estación Norte":   [-12.0375, -77.0425],
    "Mercado":          [-12.0475, -77.0535],
    "Av. Central":      [-12.0500, -77.0480],
    "Parque Central":   [-12.0440, -77.0320],
    "Calle Unión":      [-12.0365, -77.0540],
    "Paradero Central": [-12.0525, -77.0430],
    "Centro":           [-12.0575, -77.0325]
  },

  AUDIO_STATUS: {
    pendiente: "Procesando audio…",
    grabando: "Grabando…",
    guardado: "Audio guardado",
    denied: "Sin permiso de micrófono",
    unsupported: "Micrófono no disponible en este dispositivo",
    error: "No se pudo guardar el audio"
  },
  SHELTER_KINDS: { farmacia: "Farmacia", serenazgo: "Módulo de Serenazgo", salud: "Centro de salud" },

  PUBLISH_TYPES: ["Acoso verbal", "Acoso en colectivo", "Seguimiento", "Acoso físico"],
  TYPE_MAP: { "Acoso verbal": "Verbal", "Acoso en colectivo": "Verbal", "Seguimiento": "Seguimiento", "Acoso físico": "Físico" },
  GUESS_TYPE: { "Seguimiento en la calle": "Seguimiento" },
  PORTAL_ZONES: ["Estación Norte", "Mercado", "Av. Central", "Parque Central", "Calle Unión", "Paradero Central", "Centro"],

  RECORDS_SEED: [
    { id: "R-001", canal: "App",       fecha: "2026-09-30", hora: "21:08", zona: "Estación Norte",   tipo: "Verbal" },
    { id: "R-002", canal: "Llamada",   fecha: "2026-09-30", hora: null,    zona: "Paradero Central", tipo: "Verbal" },
    { id: "R-003", canal: "Serenazgo", fecha: "2026-09-29", hora: "20:46", zona: null,               tipo: "Seguimiento" },
    { id: "R-004", canal: "App",       fecha: "2026-09-29", hora: "18:35", zona: "Av. Central",      tipo: null },
    { id: "R-005", canal: "Llamada",   fecha: null,         hora: null,    zona: "Parque Central",   tipo: "Verbal" },
    { id: "R-006", canal: "Serenazgo", fecha: "2026-09-28", hora: "17:22", zona: "Centro",           tipo: "Físico" },
    { id: "R-007", canal: "Llamada",   fecha: "2026-09-27", hora: "20:46", zona: null,               tipo: "Seguimiento" },
    { id: "R-008", canal: "App",       fecha: "2026-09-26", hora: "19:05", zona: "Mercado",          tipo: "Verbal" }
  ],

  PLATES: {
    "ABC-123": { total: 3, tipos: [["Seguimiento", 1], ["Acoso verbal", 2]] },
    "XYZ-789": { total: 1, tipos: [["Acoso en colectivo", 1]] },
    "AB-123":  { total: 2, tipos: [["Acoso verbal", 1], ["Seguimiento", 1]] }
  },

  MAP: {
    center: [-12.0452, -77.0425],
    userPos: [-12.0450, -77.0415],
    hot: { pos: [-12.0436, -77.0445], radius: 150, label: "Mayor concentración de reportes" },
    shelters: [
      { name: "Farmacia Central",    pos: [-12.0466, -77.0424], kind: "farmacia",  status: "Abierta" },
      { name: "Módulo de Serenazgo", pos: [-12.0458, -77.0392], kind: "serenazgo", status: "Atiende 24 h" },
      { name: "Clínica Vecinal 24h", pos: [-12.0428, -77.0410], kind: "salud",     status: "Abierta 24 h" }
    ],
    commercial: [
      { name: "Bodega abierta",   pos: [-12.0447, -77.0432] },
      { name: "Minimarket 24h",   pos: [-12.0462, -77.0408] },
      { name: "Cafetería",        pos: [-12.0440, -77.0398] },
      { name: "Tienda de barrio", pos: [-12.0472, -77.0440] }
    ]
  },

  TRIP: {
    startStep: 2,
    etaStart: 8,
    route: [
      [-12.0560, -77.0350], [-12.0548, -77.0368], [-12.0535, -77.0385],
      [-12.0520, -77.0398], [-12.0508, -77.0412], [-12.0496, -77.0425],
      [-12.0486, -77.0436], [-12.0476, -77.0446], [-12.0468, -77.0455]
    ]
  }
};
