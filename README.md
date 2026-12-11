# Plan de inversión Wallbit

Un planificador de inversión por aportes periódicos (DCA) conectado a la [API pública de Wallbit](https://developer.wallbit.io/docs). Te guía en 4 pantallas para elegir una estrategia, definir cuánto y cada cuánto invertir, ver proyecciones a 1, 3 y 5 años y practicar compras en un simulador antes de usar tu saldo real.

> Proyecto hecho en una sesión tipo hackathon. No es asesoría financiera.

![Inicio](docs/paso0.png)

## Qué hace

1. **Inicio:** explica qué es el DCA, por qué funciona y un ejemplo con números. Si conectas tu API key, muestra tu saldo y posiciones de Wallbit en vivo.
2. **Estrategia:** largo plazo (ETFs e interés compuesto), corto plazo (trading) o dividendos, cada una con su riesgo, horizonte e ingresos.
3. **Frecuencia y monto:** semanal, mensual o trimestral, con monto inicial y aporte por periodo.
4. **Tu plan:** proyección con escenarios pesimista, base y optimista, canasta sugerida con el monto a comprar de cada activo y ficha de cada activo con historial de precios.
5. **Simulación:** canasta editable (cambia pesos, quita activos o busca y agrega cualquier acción de Wallbit), simulación **hacia atrás** (qué tendrías hoy si hubieras empezado hace 1, 3 o 5 años, con precios históricos reales), simulación **hacia adelante** con dinero de práctica y botón **Comprar acciones** que primero revisa si tu cuenta tiene fondos.

| Estrategia | Plan y proyección | Simulador |
|---|---|---|
| ![](docs/paso1.png) | ![](docs/paso3.png) | ![](docs/simulador.png) |

## Simulador y compras reales

- **Modo simulado (por defecto):** defines un presupuesto de práctica y compras con precios reales de Wallbit (o precios de ejemplo sin conexión). Ves costo promedio, valor actual y ganancia o pérdida. Nada se envía a Wallbit y todo queda en tu navegador.
- **Modo real:** envía una orden de compra a mercado por monto en USD al endpoint `POST /trades`. Siempre pide confirmación y el servidor rechaza órdenes sin confirmar o fuera de $1 a $10.000. Necesitas una API key con permiso de trading.

## Cómo correrlo

Necesitas Node 18 o superior. No hay dependencias que instalar.

```bash
git clone https://github.com/gyolavoz/plan-inversion-wallbit.git
cd plan-inversion-wallbit
WALLBIT_API_KEY=tu_key npm start
```

En Windows PowerShell:

```powershell
$env:WALLBIT_API_KEY="tu_key"; npm start
```

Abre http://localhost:3000. Sin API key puedes abrir `index.html` directo en el navegador y usarlo en modo demo.

**Tu API key nunca va al navegador.** Solo la lee `server.js` desde la variable de entorno. No la subas al repositorio.

## Arquitectura

- `index.html`: toda la interfaz (HTML, CSS y JS sin frameworks).
- `server.js`: servidor Node sin dependencias que sirve la página y hace de proxy hacia Wallbit.

| Ruta local | Qué usa |
|---|---|
| `GET /api/summary` | `/balance/checking`, `/balance/stocks`, `/transactions`, `/assets/{symbol}` |
| `GET /api/assets?symbols=` | `/assets/{symbol}` (precio, descripción, dividendos) |
| `GET /api/history?symbol=&range=` | Yahoo Finance (respaldo: Stooq), precios semanales |
| `GET /api/search?q=` | `/assets?search=` (buscador de acciones) |
| `GET /api/deposit` | `/account-details` (datos para fondear, solo local) |
| `POST /api/trade` | `/trades` (BUY, MARKET, por monto, requiere `confirm: true`) |

## Próximos pasos

- Experiencia distinta por nivel (principiante y experimentado).
- Modo agente: un asistente que ejecute el aporte del periodo de forma programada, con aprobación.
- Rebalanceo según la asignación objetivo.

## Aviso

Los rendimientos y yields son supuestos históricos aproximados. Rendimientos pasados no garantizan resultados futuros. Este proyecto no es asesoría financiera ni está afiliado a Wallbit.

## Licencia

MIT
