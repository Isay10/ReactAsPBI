# Tablero de reclutamiento (React como Power BI)

Demo de tableros interactivos al estilo Power BI, hechos en React, para integrar en una plataforma interna de reclutamiento.

Las funcionalidades que reproduce de Power BI son:

- filtrado y resaltado cruzado entre visuales;
- drill-down por jerarquía de fechas;
- matriz con subtotales;
- un lienzo donde los visuales se arrastran y redimensionan;
- datos en tiempo real.

> **Datos de ejemplo.** Todo es sintético y se genera en el navegador con una semilla fija. No hay datos personales: las postulaciones se identifican solo con un número y los nombres de reclutadores son inventados. Las etapas y métricas son ilustrativas, no las de un proceso real.

---

## Cómo correrlo

Requiere **Node 24**. El servidor de demo es TypeScript y Node 24 lo ejecuta sin compilar.

```sh
npm install
npm run dev          # tablero en http://localhost:5173
npm run mock-server  # opcional: servidor de eventos en vivo (SSE) en el puerto 8787
```

Sin `mock-server`, el tablero espera 3 segundos y pasa a generar los eventos dentro del navegador. El indicador de la barra superior dice cuál de los dos está en uso.

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite. También redirige `/api` al servidor de demo. |
| `npm run mock-server` | Servidor SSE local que emite eventos simulados. |
| `npm run build` | Verificación de tipos (`tsc -b`) y build de producción. |
| `npm run lint` | Linter (oxlint). |
| `npm run preview` | Sirve el build de producción. |

---

## Qué hace el tablero

### Visuales

| Visual | Qué muestra | Interacción |
|---|---|---|
| 4 KPIs | Vacantes abiertas, postulaciones, días promedio hasta la contratación, aceptación de ofertas | — |
| Embudo de selección | Cuántas postulaciones alcanzaron cada etapa. El tooltip muestra la conversión contra la etapa anterior y contra el total. | Clic: filtra a las postulaciones que llegaron **al menos** a esa etapa |
| Postulaciones por período | Barras por año | Drill-down: Año → Trimestre → Mes |
| Postulaciones por fuente / por área | Barras horizontales | Clic: filtro cruzado |
| Actividad reciente | Los últimos 30 movimientos (en vivo primero, después el histórico) | — |
| Vacantes por área | Matriz Área → Vacante: reclutador/a, estado, postulantes, en proceso, contratados, días abierta | Expandir grupos y ordenar por columna |

Arriba están los **segmentadores** de Año y Área, que filtran todo el tablero. Dentro de un segmentador, varios valores se combinan con "o" (2025 o 2026); entre Año y Área, con "y".

### Filtrar o resaltar

Al hacer clic en un elemento de un visual, por ejemplo la barra "Referidos", los demás visuales reaccionan según el modo elegido en la barra superior:

- **Filtrar:** los demás visuales se recalculan solo con las postulaciones de Referidos. Muestran los valores absolutos de la selección.
- **Resaltar:** los gráficos de barras mantienen la barra del total atenuada y dibujan encima, en color pleno, la parte que corresponde a la selección. Sirve para ver qué proporción del total representa.

En los dos modos, el visual donde hiciste clic no se filtra a sí mismo: sigue mostrando todo y atenúa lo no elegido. Los KPIs, la matriz y la actividad siempre filtran, porque un número o una lista no pueden mostrar "la parte dentro del total". Otro clic sobre lo mismo, o la ✕ del chip "Filtro cruzado", quita la selección.

Equivale a "Editar interacciones" de Power BI, pero aplicado a todo el tablero en lugar de a cada par de visuales.

### Diseño editable

"Editar diseño" permite arrastrar cada visual (desde el ícono ⠿⠿) y redimensionarlo.

- **Guardar diseño** guarda las posiciones `{x, y, w, h}` en `localStorage`.
- **Cancelar** descarta los cambios.
- **Restablecer** vuelve al diseño original.

### Tema

Desde el selector ☀ / ☾ / ◐ elegís claro, oscuro o el del sistema; con "sistema" sigue la configuración del sistema operativo en vivo. La preferencia se guarda, y un script en `index.html` la aplica antes de pintar la página para evitar un destello del tema equivocado.

Los gráficos tienen su propia paleta por tema en `src/lib/theme.ts`: ECharts dibuja en canvas y no lee el CSS.

### En vivo y rendimiento

- El indicador de la barra muestra el estado de la conexión: **En vivo (SSE)**, **Simulado (navegador)**, **Reconectando…** o **Pausado · N pendientes**.
- El botón **Rendimiento** abre un panel con:
  - eventos recibidos por segundo;
  - tamaño y duración de cada lote;
  - eventos ignorados (duplicados o anteriores a la conexión);
  - renders por visual, con su último tiempo y el promedio.
- Desde el panel se controlan la velocidad (1 / 10 / 100 eventos/s), cada cuánto se aplican los cambios (250 ms / 1 s / 3 s) y la pausa.

---

## Stack

| Necesidad | Librería | Versión | Por qué |
|---|---|---|---|
| Gráficos y filtrado cruzado | [Apache ECharts](https://echarts.apache.org/) + `echarts-for-react` | 6.1 / 3.1 | Eventos de clic por elemento, opacidad por dato para resaltar, actualización por merge con animación y canvas para muchos puntos |
| Lienzo arrastrable | [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) | 2.3 | Arrastrar y redimensionar con posiciones serializables a JSON |
| Matriz | [TanStack Table](https://tanstack.com/table) | 9.3 | Agrupación, subtotales (agregación), expansión y orden; sin estilos propios |
| Estado global | [Zustand](https://zustand.docs.pmnd.rs/) | 5.1 | Stores chicos con selectores, persistencia en `localStorage` |
| Consultas en el navegador | [Arquero](https://idl.uw.edu/arquero/) | 8.0 | `filter`, `groupby`, `rollup` sobre tablas en columnas |
| Base | React, TypeScript, Vite | 19 / 7 / 8 | — |

> **Ojo con las versiones.** TanStack Table 9 y react-grid-layout 2 cambiaron mucho su API, y la mayoría de los ejemplos en internet son de TanStack 8 y react-grid-layout 1. TanStack 9 usa `useTable` y features explícitas con `tableFeatures(...)`; react-grid-layout 2 usa `useContainerWidth`, `gridConfig`, `dragConfig` y `resizeConfig`.

---

## Arquitectura

```mermaid
flowchart LR
  subgraph Fuente
    SRV["server/mock-server.ts<br/>(SSE, puerto 8787)"]
    SIM["Simulador en el navegador<br/>(si no hay servidor)"]
  end
  SRV -- "/api/stream" --> SRC["LiveSource<br/>sources.ts"]
  SIM --> SRC
  SRC -- "eventos" --> BUF["Buffer<br/>(fuera de React)"]
  BUF -- "cada flushMs" --> APPLY["applyBatch<br/>liveData.ts"]
  APPLY --> TBL["Tabla Arquero<br/>(1 reconstrucción por lote)"]
  APPLY --> VER["dataVersion + 1<br/>(contexto, startTransition)"]
  VER --> UVD["useVisualData<br/>segmentadores + selección"]
  TBL --> UVD
  ST["dashboardStore<br/>(Zustand)"] --> UVD
  UVD --> VIS["Visuales<br/>ECharts · TanStack · KPIs"]
  VIS -- "clic" --> ST
```

Las capas, de abajo hacia arriba:

1. **Datos** (`src/data`)
   - `recruiting.ts` genera la instantánea inicial: vacantes, postulaciones y movimientos.
   - `query.ts` concentra las consultas con Arquero: segmentadores, selección cruzada, embudo, KPIs y filas de la matriz.
   - La tabla filtrada por segmentadores se calcula una vez y la comparten todos los visuales. La caché se invalida sola en cada lote en vivo, porque la tabla base cambia de identidad.
2. **En vivo** (`src/live`)
   - Una fuente (`LiveSource`) entrega eventos, que se acumulan en un buffer fuera de React.
   - Cada `flushMs`, `applyBatch` los aplica de una vez, reconstruye la tabla y sube la versión de los datos.
3. **Estado** (`src/store`)
   - `dashboardStore`: segmentadores, selección, modo de interacción y diseño.
   - `liveStore`: conexión y controles de la demo.
   - `themeStore`: tema.
4. **Tablero** (`src/dashboard`)
   - `useVisualData` decide qué datos ve cada visual: el total, la parte filtrada o la parte resaltada.
   - El lienzo arma la grilla con el registro de widgets.
5. **Visuales** (`src/visuals`): cada visual se ocupa solo de dibujar lo que recibe. `barOption.ts` arma las opciones de ECharts que comparten todos los gráficos de barras.

---

## Estructura de carpetas

```txt
server/
  mock-server.ts        Servidor SSE de demo (node:http, sin dependencias)
src/
  App.tsx               Conecta los datos en vivo y provee la versión de los datos
  index.css             Estilos y tokens de color (claro / oscuro)
  data/
    recruiting.ts       Modelo de datos y generador con semilla (instantánea inicial)
    query.ts            Consultas con Arquero (filtros, agregaciones, KPIs, matriz)
  live/
    protocol.ts         Contrato de eventos (lo que emitiría el backend real)
    simulator.ts        Simulador puro, compartido por el servidor y el navegador
    sources.ts          Fuentes intercambiables: SSE y simulador
    liveData.ts         Datos mutables del cliente + applyBatch
    useLiveFeed.ts      Conexión, buffer y aplicación por lotes
    dataVersion.ts      Contexto con la versión de los datos
    metrics.ts          Métricas mutables (Profiler, lotes)
    PerfPanel.tsx       Panel de rendimiento
  store/
    dashboardStore.ts   Segmentadores, selección cruzada, interacción y diseño
    liveStore.ts        Estado de la conexión y controles de la demo
    themeStore.ts       Preferencia de tema
  dashboard/
    widgets.tsx         Registro de visuales (id, título, componente)
    layout.ts           Diseño por defecto (grilla de 12 columnas)
    DashboardCanvas.tsx Lienzo con react-grid-layout
    useVisualData.ts    Qué datos ve cada visual
    Toolbar.tsx         Barra superior y segmentadores
  visuals/              KpiCard, StageFunnel, TimeDrillChart, DimensionBar, ActivityFeed, ReqMatrix, barOption
  lib/
    theme.ts            Paleta de gráficos por tema
    format.ts           Formato de números
```

---

## Modelo de datos

- **Etapas** (`STAGES`): Postulado → Screening → Entrevista técnica → Entrevista final → Oferta → Contratado.
- **`ReqInfo`**: una vacante, con su área, sede, seniority, reclutador/a, estado (`Abierta`, `Cubierta` o `Cancelada`), fecha de apertura, cupos (`headcount`) y contrataciones.
- **`ApplicationRow`**: una fila por postulación, con los datos de su vacante copiados para agregar sin uniones.
  - `stageReached` es la etapa más avanzada alcanzada.
  - `outcome` es el resultado: `En proceso`, `Contratado`, `Descartado`, `Retiró` o `Rechazó oferta`.
  - `isActive`, `isHired` y `offerMade` son banderas 0/1, para poder sumarlas.

La instantánea tiene 150 vacantes y unas 5.800 postulaciones, desde el 1 de enero de hace dos años hasta hoy. El generador respeta los cupos: ninguna vacante tiene más contrataciones que lugares, y una vacante cerrada no tiene postulaciones en proceso.

### Protocolo de eventos (`src/live/protocol.ts`)

```ts
type LiveEvent = { id: number; at: number } & (
  | { type: 'requisition.opened'; req: ReqInfo }
  | { type: 'application.created'; appId: number; reqId: string; source: string }
  | { type: 'application.stageChanged'; appId: number; stage: number; outcome: Outcome; reqStatus?: ReqStatus }
)
```

`id` es incremental y sirve para descartar duplicados y reanudar después de una reconexión. `reqStatus` aparece solo cuando el cambio también cambia la vacante (por ejemplo, cuando queda cubierta). **Es el contrato que tendría que cumplir el backend real.**

---

## Tiempo real

### Por qué SSE

| | Polling | SSE | WebSocket |
|---|---|---|---|
| Sentido | Cliente pregunta | Servidor → cliente | Ambos |
| Transporte | HTTP | HTTP común | Protocolo propio sobre HTTP |
| Reconexión | — | Nativa, con `Last-Event-ID` | A mano |
| Cuándo | Actualizar cada 5-60 s alcanza | Un tablero que solo recibe | El cliente también envía (suscripciones, alto volumen) |

Un tablero solo recibe datos, así que **SSE es la opción más simple que alcanza**. Pasa por proxies corporativos, usa las cookies de la sesión (SSO) y se reanuda sin perder eventos. WebSocket se justifica si el cliente tiene que pedir, por ejemplo, "mandame solo la región Sur".

### Servidor de demo (`server/mock-server.ts`)

| Endpoint | Qué hace |
|---|---|
| `GET /api/stream` | Stream SSE. Primero manda `event: hello` con el `epoch` del servidor y después los eventos como `id: N` + `data: {...}`. Envía `: ping` cada 15 s para que los proxies no corten la conexión. |
| `POST /api/rate` | `{"rate": n}`: cambia los eventos por segundo (máximo 500). Hay un único simulador compartido por todos los clientes. |
| `GET /api/health` | Estado: `epoch`, ritmo, clientes conectados y último id. |

- **Reanudación:** el servidor guarda los últimos 1000 eventos. Si el cliente reconecta con `Last-Event-ID` (o `?lastEventId=`), recibe lo que se perdió.
- **Reinicio del servidor:** el `epoch` cambia, y el cliente descarta lo aplicado y vuelve a la instantánea inicial. Así evita mezclar identificadores de dos ejecuciones distintas.
- **Reconexión manual:** si el servidor está caído, el proxy de Vite responde con error y `EventSource` deja de reintentar solo. Por eso `sources.ts` reintenta cada 2 s.
- **Paso al simulador:** si no hay conexión en 3 s, el tablero usa el simulador del navegador, con la misma lógica en `simulator.ts`.

Para probarlo desde la terminal:

```sh
curl -N http://localhost:8787/api/stream
curl -N -H "Last-Event-ID: 10" http://localhost:8787/api/stream   # reanuda desde el 11
curl -X POST -H "content-type: application/json" -d '{"rate":10}' http://localhost:8787/api/rate
```

---

## Rendimiento: cómo se evita re-renderizar de más

| Técnica | Dónde | Efecto |
|---|---|---|
| Buffer + aplicación por lotes | `useLiveFeed.ts`, `liveData.ts` | N eventos producen **una** actualización de React por intervalo |
| Una reconstrucción de tabla por lote | `applyBatch` | Unos 2-6 ms por lote de 100 eventos sobre unas 8.000 filas |
| Copy-on-write de filas | `applyBatch` | Solo se copian las filas que cambian |
| `startTransition` | `useLiveFeed.ts` | La actualización en vivo no bloquea los clics |
| Caché por (tabla base, segmentadores) | `query.ts` | Todos los visuales comparten el mismo filtrado |
| `replaceMerge` + `id` de serie | `barOption.ts` | ECharts anima el cambio de valor en vez de redibujar desde cero |
| `getRowId` por vacante | `ReqMatrix.tsx` | La matriz conserva filas expandidas y orden entre actualizaciones |
| `memo` del cuerpo de cada widget | `DashboardCanvas.tsx` | Arrastrar o cambiar de modo no re-renderiza los gráficos |
| Pausa con pestaña oculta | `useLiveFeed.ts` | No se trabaja si nadie mira; los eventos quedan pendientes |

**Cómo leer el panel:** con 100 eventos/s y "aplicar cada 1 s", cada visual debería sumar aproximadamente **un render por segundo**, no cien. Los tiempos vienen de `<Profiler>` de React: **solo se miden con `npm run dev`** y no incluyen el dibujo de ECharts, que ocurre después del render.

---

## Cómo extender

### Agregar un visual

1. Crear el componente en `src/visuals/`. Recibe `id` y obtiene sus datos con `useVisualData(id)`, que devuelve `table`, `highlight`, `filtered`, `ownSelection` y `sliced`.
2. Registrarlo en `src/dashboard/widgets.tsx`, con `id`, título y `render`.
3. Darle una posición en `src/dashboard/layout.ts`, con el mismo `id`.
4. Para que dispare filtrado cruzado, llamar a `toggleSelection({ sourceId: id, field, value })` del `dashboardStore`.

Si es un gráfico de barras, `barOption` ya resuelve el resaltado, la atenuación, el tooltip y el tema.

### Cambiar las etapas del proceso

Editar `STAGES` y las probabilidades `PASS` en `src/data/recruiting.ts`. El embudo, la matriz y el simulador las toman de ahí. Si cambia la cantidad de etapas, revisar los índices fijos: hoy la oferta es la etapa 4 y la contratación la 5.

### Conectar el backend real

1. Que el backend emita los eventos de `src/live/protocol.ts`, idealmente por SSE con `id:` en cada evento.
2. Cambiar la URL en `useLiveFeed.ts` (`SSE_URL`), o escribir otra implementación de `LiveSource` en `sources.ts` (por ejemplo, con WebSocket).
3. Reemplazar la instantánea inicial (`APPLICATIONS`, `REQUISITIONS`) por una carga desde la API.
4. Recortar los datos por rol **en el servidor**. Un reclutador debería recibir solo sus vacantes; el tablero no debería recibir datos que el usuario no puede ver.

### Usar datos propios

Basta con producir filas con la forma de `ApplicationRow` (por ejemplo, desde un CSV) y usarlas como instantánea en `liveData.ts`. Las consultas y los visuales no dependen de cómo se generan.

---

## Limitaciones conocidas

- **Bundle de unos 1,7 MB**, porque ECharts se importa completo. Se puede achicar importando desde `echarts/core` solo los gráficos y componentes que se usan.
- **Las filas crecen sin tope** a ritmos altos (unas 60 por segundo a 100 eventos/s). Para demos largas habría que limitar la ventana de datos.
- **Medianoche UTC:** la instantánea depende de la fecha. Si el servidor y el navegador arrancan a ambos lados de la medianoche UTC, sus datos iniciales no coinciden. Se resuelve reiniciando el servidor.
- **Profiler solo en desarrollo:** en el build de producción el panel no mide tiempos de render.
- **Sin permisos por rol ni autenticación:** es una demo; ver "Conectar el backend real".
- **Datos sintéticos:** las etapas, las tasas de conversión y los tiempos son de ejemplo.
