# Acompaña — Plataforma de Prevención, Apoyo y Gestión Territorial contra el Acoso Callejero

> **Curso:** 1ASI0784 – HCI for UX Design (UPC)  
> **Enfoque:** Diseño centrado en el usuario (UCD), privacidad por diseño y visualización territorial para prevención comunitaria e institucional.

---

## Descripción del Proyecto

**Acompaña** es un ecosistema digital orientado a la prevención, documentación segura y gestión territorial frente al acoso callejero y en el transporte público en Lima Metropolitana. El proyecto articula dos entornos complementarios diseñados bajo principios de anonimización, reserva legal y acción rápida:

1. **Portal Web Institucional (`web-institucional/`):** Herramienta analítica y operativa dirigida a autoridades locales y equipos de primera respuesta (**Serenazgo, Policía Nacional del Perú – PNP, Centros Emergencia Mujer – CEM y Municipalidades**). Permite visualizar zonas críticas mediante mapas agrupados, analizar franjas horarias de riesgo, gestionar registros centralizados por canal de origen, planificar intervenciones preventivas, evaluar comparativas antes/después y generar reportes estadísticos agregados en PDF sin exponer datos personales.
2. **Aplicación Móvil PWA (`app-movil/`):** Prototipo funcional responsivo orientado a **usuarias en desplazamiento**, con consulta preventiva de placas vehiculares, mapa de rutas seguras y refugios cercanos, botón flotante de alerta discreta con grabación de audio local (IndexedDB) y geolocalización, llamada simulada de escape, modo camuflaje y generación de códigos institucionales anónimos.

---

## Estructura del Repositorio

```text
acompana/
├── index.html                  # Redirección de entrada para despliegue en GitHub Pages
├── README.md                   # Documentación general del repositorio
│
├── web-institucional/          # Portal Web Institucional (Implementación funcional)
│   ├── index.html              # Interfaz principal del portal institucional
│   ├── css/
│   │   ├── variables.css       # Tokens de diseño, paleta oscura y tipografía
│   │   └── web.css             # Estilos responsivos, mapas, tablas y vista de impresión PDF
│   ├── js/
│   │   ├── data.js             # Datos de demostración anonimizados y umbrales de privacidad
│   │   ├── charts-map.js       # Gráficas (Chart.js) y mapa territorial (Leaflet + Esri Canvas)
│   │   └── app.js              # Lógica de vistas, filtros, auditoría, bitácoras y exportación PDF
│   └── assets/
│       └── icon-acompana.svg   # Identidad gráfica institucional
│
└── app-movil/                  # Aplicación Móvil PWA para Usuarias
│   ├── index.html              # Vistas móviles (Splash, Login, Inicio, Mapa, Historial, Ajustes, Ruta)
│   ├── manifest.json           # Manifiesto PWA instalable
│   ├── sw.js                   # Service Worker (caché offline-first del shell)
│   ├── css/
│   │   ├── variables.css       # Tokens de tema oscuro y tema claro
│   │   └── mobile.css          # Estilos móviles, bottom-sheets, botón flotante y llamada simulada
│   ├── js/
│   │   ├── data.js             # Semillas de demostración, zonas de referencia y placas preventivas
│   │   └── mobile-app.js       # Lógica de alerta discreta, audio en IndexedDB, rutas y códigos
│   └── assets/
│       └── icon-acompana.svg   # Ícono de la aplicación móvil
│
└── docs/                       # documentos, informes PDF, Word, diagramas, etc.
```

---

## Funcionalidades Principales

### 1. Portal Web Institucional (`web-institucional/`)
* **Acceso Institucional con Reserva Legal:** Validación de credenciales institucionales y aceptación obligatoria de términos de confidencialidad con registro de fecha y hora.
* **Resumen de Jurisdicción:** Indicadores clave, distribución por franja horaria con resalte de horario pico, clasificación por tipo de incidente (*Verbal*, *Seguimiento*, *Físico*) y priorización territorial.
* **Mapa de Incidencias Agrupado:** Visualización por paraderos y zonas mediante **Leaflet** y teselas oscuras nativas **Esri World Dark Gray Canvas** (con respaldo automático en OpenStreetMap y vista alternativa en lista), filtros combinados por zona, franja horaria y tipo, y protección de privacidad para grupos con menos de 5 reportes.
* **Gestión de Registros y Calidad de Datos:** Registro centralizado por canal (*App*, *Llamada*, *Serenazgo*, *Mensaje vecinal*), identificación de campos faltantes como `Sin información`, filtro *Solo incompletos* y trazabilidad de ediciones.
* **Consulta de Incidentes Compartidos:** Validación mediante códigos anónimos (`AC-XXXX`) generados voluntariamente por las usuarias desde la app móvil, sin revelar identidad ni coordenadas exactas.
* **Fichas de Intervención y Comparativa Antes/Después:** Planificación de patrullajes, campañas o mejoras urbanas con bitácora de hallazgos y evaluación comparativa entre dos períodos con advertencia metodológica.
* **Generador de Reportes Estadísticos (PDF):** Vista previa dinámica y exportación a PDF con cifras agregadas anonimizadas.
* **Directorio de Servicios de Atención:** Acceso rápido a CEM, Línea 100, Línea 105 PNP y Fiscalía con llamada directa y ordenamiento por cercanía.

### 2. Aplicación Móvil PWA (`app-movil/`)
* **Consulta Preventiva y Anotación de Placas:** Búsqueda y guardado local de placas vehiculares (5 y 6 caracteres) con historial comunitario preventivo.
* **Mapa de Rutas Seguras y Refugios:** Visualización de zonas con mayor concentración de reportes, módulos de Serenazgo, farmacias, centros de salud y comercios abiertos con cálculo de ruta peatonal.
* **Botón Flotante de Alerta Discreta:** Botón arrastrable con pulsación larga configurable (`1.5 s`, `2 s`, `3 s`) que captura ubicación GPS y graba audio en segundo plano almacenándolo localmente en **IndexedDB**.
* **Historial Privado y Control Total:** Revisión, reproducción de audio, eliminación permanente, publicación anónima voluntaria o generación de código institucional (`AC-XXXX`).
* **Herramientas de Escape y Discreción:** Llamada entrante simulada con tono de timbre generado por Web Audio API, compartir ruta en tiempo real, tema claro/oscuro y **Modo Camuflaje** (*Movilidad Urbana*).

---

## Tecnologías Utilizadas

* **Frontend:** HTML5 semántico, CSS3 moderno (Variables CSS, Grid, Flexbox, Diseño Responsivo) y JavaScript (ES6+ Vanilla).
* **Visualización de Datos y Cartografía:** [Chart.js](https://www.chartjs.org/) y [Leaflet 1.9.4](https://leafletjs.com/) con capas cartográficas **Esri ArcGIS Canvas** y **OpenStreetMap**.
* **Almacenamiento Local y Offline:** `localStorage` (metadatos, registros y configuración), `IndexedDB` (notas de voz en formato `Blob`) y `Service Worker` + `Web App Manifest` (PWA).

---

## Ejecución y Despliegue

### Opción A: Visualización directa en navegador (GitHub Pages)
El portal web es 100 % estático y no requiere compilación ni instalación de dependencias:
1. Habilitar **GitHub Pages** en `Settings → Pages` apuntando a la rama `main` (`/` root).
2. Acceder a la URL generada por GitHub Pages (`https://<usuario>.github.io/<repositorio>/`), la cual redirige automáticamente a `./web-institucional/index.html`.

### Opción B: Ejecución local
Para probar tanto el portal institucional como la aplicación móvil PWA (incluyendo el Service Worker y la sincronización compartida de demostración mediante `localStorage` bajo el mismo origen):

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/<usuario>/<repositorio>.git
   cd <repositorio>
   ```
2. Iniciar un servidor HTTP local desde la raíz del proyecto (por ejemplo, con **Live Server** en VS Code, Python o Node):
   ```bash
   # Con Python 3
   python -m http.server 5500
   ```
3. Abrir en el navegador:
   * **Portal Web Institucional:** `http://localhost:5500/web-institucional/`
   * **Aplicación Móvil PWA:** `http://localhost:5500/app-movil/`

---

## Privacidad y Consideraciones Éticas

* **Datos de demostración:** Todos los registros, coordenadas, placas e indicadores incluidos por defecto son ilustrativos y no contienen información real de víctimas ni denunciantes.
* **Privacidad por diseño:** El portal institucional restringe la visualización de desgloses cuando el conteo es menor al umbral mínimo de privacidad ($n < 5$) y bloquea cualquier dato identificable.
* **Consentimiento explícito:** Ningún registro capturado en la aplicación móvil se publica ni se comparte con instituciones sin autorización expresa de la usuaria.
