/* =====================================================
   data.js · Datos de demostración (sin datos personales)
   ===================================================== */
window.AC = {
  TOTAL: 128,
  TYPES: ["Verbal", "Seguimiento", "Físico"],
  TYPE_COUNTS: { "Verbal": 76, "Seguimiento": 34, "Físico": 18 },
  CRITICAL_THRESHOLD: 21,
  PRIVACY_MIN_THRESHOLD: 5,
  MONTH_LABEL: "Septiembre 2026",

  /* Mapa: centro aproximado de Lima. Suma = 128 */
  MAP_CENTER: [-12.0464, -77.0428],
  ZONES: [
    { name: "Estación Norte",   lat: -12.0375, lng: -77.0425, peakHour: "18:00 – 22:00", byType: { "Verbal": 21, "Seguimiento": 10, "Físico": 5 } },
    { name: "Mercado",          lat: -12.0475, lng: -77.0535, peakHour: "18:00 – 21:00", byType: { "Verbal": 17, "Seguimiento": 7,  "Físico": 4 } },
    { name: "Parque Central",   lat: -12.0440, lng: -77.0320, peakHour: "19:00 – 22:00", byType: { "Verbal": 12, "Seguimiento": 6,  "Físico": 3 } },
    { name: "Calle Unión",      lat: -12.0365, lng: -77.0540, peakHour: "18:00 – 21:00", byType: { "Verbal": 10, "Seguimiento": 5,  "Físico": 3 } },
    { name: "Paradero Central", lat: -12.0525, lng: -77.0430, peakHour: "18:00 – 22:00", byType: { "Verbal": 9,  "Seguimiento": 4,  "Físico": 2 } },
    { name: "Centro",           lat: -12.0575, lng: -77.0325, peakHour: "17:00 – 20:00", byType: { "Verbal": 7,  "Seguimiento": 2,  "Físico": 1 } }
  ],

  /* Distribución horaria demostrativa (00–23 h). Suma = 128; 18–21 h = 78 (61%) */
  HOURLY: [1,1,0,0,0,1, 2,3,3,2,2,2, 3,2,2,3,4,5, 16,20,23,19,9,5],

  /* Zonas disponibles en formularios */
  FORM_ZONES: ["Estación Norte", "Mercado", "Av. Central", "Parque Central", "Calle Unión", "Paradero Central", "Centro"],

  /* Resumen por período (Mes vs Última semana) */
  PERIOD_SUMMARY: {
    mes: {
      pill: "01 – 30 sep 2026 · Corte: 30 sep · 23:59",
      total: 128,
      peak: "18:00 - 22:00",
      peakSub: "78 de 128 reportes · 61% del total",
      critCount: 3,
      types: { "Verbal": 76, "Seguimiento": 34, "Físico": 18 },
      typesSub: "128 reportes · Clasificación principal",
      hourlySlots: {
        labels: ["00–06 h", "06–12 h", "12–18 h", "18–22 h", "22–24 h"],
        values: [3, 15, 18, 78, 14]
      },
      prioSub: "3 zonas · 85 reportes · 66% del total",
      priority: [
        { zona: "Estación Norte", reportes: 36 },
        { zona: "Mercado",        reportes: 28 },
        { zona: "Parque Central", reportes: 21 }
      ]
    },
    semana: {
      pill: "24 – 30 sep 2026 · Última semana",
      total: 34,
      peak: "18:00 - 22:00",
      peakSub: "21 de 34 reportes · 62% del total",
      critCount: 1,
      types: { "Verbal": 20, "Seguimiento": 9, "Físico": 5 },
      typesSub: "34 reportes · Clasificación semanal",
      hourlySlots: {
        labels: ["00–06 h", "06–12 h", "12–18 h", "18–22 h", "22–24 h"],
        values: [1, 4, 4, 21, 4]
      },
      prioSub: "3 zonas · 25 reportes · 74% del total",
      priority: [
        { zona: "Estación Norte", reportes: 11 },
        { zona: "Mercado",        reportes: 8 },
        { zona: "Parque Central", reportes: 6 }
      ]
    }
  },

  /* Últimos reportes anónimos con detalle consultable sin PII */
  LATEST: [
    { id: "INC-128", fecha: "30 sep", hora: "21:08", zona: "Estación Norte",   tipo: "Verbal",      canal: "App",       estado: "Registrado", detalle: "Reporte anónimo en zona de acceso a paradero. Sin identificación personal." },
    { id: "INC-127", fecha: "30 sep", hora: "19:12", zona: "Paradero Central", tipo: "Verbal",      canal: "Llamada",   estado: "Registrado", detalle: "Incidencia reportada en horario vespertino cerca de cruce peatonal." },
    { id: "INC-126", fecha: "29 sep", hora: "20:46", zona: "Mercado",          tipo: "Seguimiento", canal: "Serenazgo", estado: "Registrado", detalle: "Situación de seguimiento reportada en vía comercial de alta afluencia." },
    { id: "INC-125", fecha: "29 sep", hora: "18:35", zona: "Parque Central",   tipo: "Físico",      canal: "App",       estado: "Registrado", detalle: "Incidencia física registrada en perímetro de parque público." },
    { id: "INC-124", fecha: "28 sep", hora: "17:22", zona: "Calle Unión",      tipo: "Verbal",      canal: "App",       estado: "Registrado", detalle: "Comentarios ofensivos en vía pública. Registro totalmente anonimizado." }
  ],

  /* Comparativa dinámica (períodos de 30 y 15 días) */
  COMPARE_PERIODS: {
    sep30: {
      title: "Período A (Antes)",
      sub: "01 – 30 sep 2026 · 30 días",
      foot: "A · Distribución ilustrativa, 30 días",
      days: 30,
      labels: ["01–03","04–06","07–09","10–12","13–15","16–18","19–21","22–24","25–27","28–30"],
      values: [14,12,16,11,18,13,17,9,10,8]
    },
    sep15: {
      title: "Período A (Antes)",
      sub: "01 – 15 sep 2026 · 15 días",
      foot: "A · Distribución ilustrativa, 15 días",
      days: 15,
      labels: ["01–03","04–06","07–09","10–12","13–15"],
      values: [14,12,16,11,18]
    },
    oct30: {
      title: "Período B (Después)",
      sub: "01 – 30 oct 2026 · 30 días",
      foot: "B · Simulación ilustrativa, 30 días",
      days: 30,
      labels: ["01–03","04–06","07–09","10–12","13–15","16–18","19–21","22–24","25–27","28–30"],
      values: [10,9,11,8,12,10,13,7,10,10]
    },
    oct15: {
      title: "Período B (Después)",
      sub: "01 – 15 oct 2026 · 15 días",
      foot: "B · Simulación ilustrativa, 15 días",
      days: 15,
      labels: ["01–03","04–06","07–09","10–12","13–15"],
      values: [10,9,11,8,12]
    }
  },

  /* Gestión de registros (null = Sin información). 6 celdas vacías */
  RECORDS_SEED: [
    { id: "R-001", canal: "App",       fecha: "2026-09-30", hora: "21:08", zona: "Estación Norte",   tipo: "Verbal",      updatedBy: null, updatedAt: null },
    { id: "R-002", canal: "Llamada",   fecha: "2026-09-30", hora: null,    zona: "Paradero Central", tipo: "Verbal",      updatedBy: null, updatedAt: null },
    { id: "R-003", canal: "Serenazgo", fecha: "2026-09-29", hora: "20:46", zona: null,               tipo: "Seguimiento", updatedBy: null, updatedAt: null },
    { id: "R-004", canal: "App",       fecha: "2026-09-29", hora: "18:35", zona: "Av. Central",      tipo: null,          updatedBy: null, updatedAt: null },
    { id: "R-005", canal: "Llamada",   fecha: null,         hora: null,    zona: "Parque Central",   tipo: "Verbal",      updatedBy: null, updatedAt: null },
    { id: "R-006", canal: "Serenazgo", fecha: "2026-09-28", hora: "17:22", zona: "Centro",           tipo: "Físico",      updatedBy: null, updatedAt: null },
    { id: "R-007", canal: "Llamada",   fecha: "2026-09-27", hora: "20:46", zona: null,               tipo: "Seguimiento", updatedBy: null, updatedAt: null },
    { id: "R-008", canal: "App",       fecha: "2026-09-26", hora: "19:05", zona: "Mercado",          tipo: "Verbal",      updatedBy: null, updatedAt: null }
  ],

  /* Incidente compartido (demo). Los códigos de la app móvil viven en localStorage["ac_shared_incidents"] */
  SHARED_DEMO: {
    "AC-8921": {
      fecha: "2026-09-15",
      hora: "18:30",
      zona: "Parque Central",
      compartidoEn: "15 sep 2026 · 19:05",
      descripcion: "Una persona desconocida siguió a la usuaria durante aproximadamente dos cuadras al salir del paradero, haciendo comentarios incómodos. La usuaria ingresó a un local comercial abierto y el hecho cesó. Texto de posición para esta demostración: no contiene un testimonio real ni información que permita identificar a una persona."
    }
  },

  /* Directorio (datos de contacto referenciales de demostración) */
  DIRECTORY: [
    {
      id: "cem",
      nombre: "Centro de Emergencia Mujer - CEM",
      desc: "Orientación y atención especializada frente a la violencia contra las mujeres.",
      tel: "(01) 555-0100",
      telHref: "+5115550100",
      distKm: 0.8,
      dir: "Av. Central 1200, Distrito Central (referencial)",
      horario: "Lunes a domingo · 08:00 – 20:00",
      kw: "violencia mujer orientación psicológica legal cem"
    },
    {
      id: "l105",
      nombre: "Línea 105 PNP / Comisaría Central",
      desc: "Canal de atención de la Policía Nacional para comunicar situaciones que requieren apoyo.",
      tel: "105",
      telHref: "105",
      distKm: 1.1,
      dir: "Jr. Seguridad 210, Distrito Central (referencial)",
      horario: "Atención 24 horas · Todos los días",
      kw: "policía emergencia apoyo comisaría 105 pnp"
    },
    {
      id: "l100",
      nombre: "Línea 100",
      desc: "Servicio de orientación telefónica gratuita sobre violencia familiar y sexual.",
      tel: "100",
      telHref: "100",
      distKm: null,
      dir: "Servicio telefónico nacional · sin sede presencial",
      horario: "Atención 24 horas · Todos los días",
      kw: "teléfono orientación familiar sexual linea 100"
    },
    {
      id: "fis",
      nombre: "Fiscalía",
      desc: "Información sobre denuncias y orientación en el ámbito del Ministerio Público.",
      tel: "(01) 555-0140",
      telHref: "+5115550140",
      distKm: 1.9,
      dir: "Jr. Unión 450, Distrito Central (referencial)",
      horario: "Lunes a viernes · 08:00 – 16:30",
      kw: "denuncia ministerio público legal fiscalia"
    }
  ],

  /* Generador PDF (incluye mes sin datos para probar escenario vacío) */
  MONTHS: {
    "Septiembre": {
      total: 128,
      sinInfo: 1,
      peakHour: "18:00 – 22:00 (61%)",
      tipos: { "Verbal": 76, "Seguimiento": 34, "Físico": 18 }
    },
    "Octubre": {
      total: 100,
      sinInfo: 0,
      peakHour: "18:00 – 21:00 (58%)",
      tipos: { "Verbal": 59, "Seguimiento": 27, "Físico": 14 }
    },
    "Agosto": {
      total: 0,
      sinInfo: 0,
      peakHour: "Sin datos en el período",
      tipos: { "Verbal": 0, "Seguimiento": 0, "Físico": 0 }
    }
  }
};
