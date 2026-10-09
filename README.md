# Dilo y suéltalo · prototipo web de prueba

Versión jugable online del juego de cartas **Dilo y suéltalo** (2 a 5 jugadores, también contra bots) para probar reglas, ritmo y reacciones con estudiantes enviando **un solo link**. No guarda cuentas, correos ni apodos.

> *Hoy no tienes que poder con todo.* #Saludmental

---

## 1. Correrlo en tu computadora

Necesitas [Node.js 20 o más nuevo](https://nodejs.org).

```bash
npm install
npm start
```

Abre <http://localhost:3000>. (Si el puerto 3000 está ocupado: en PowerShell `$env:PORT=4000; npm start`.)

### Probarlo tú solo
- **Con bots:** en la portada toca **"Probar con bots"** → escribe un apodo → juegas contra 3 compañeros 🤖.
- **Con 4 pestañas:** abre `http://localhost:3000` en 4 pestañas. Crea la sala en la primera (te da un código de 4 letras y un link), y en las otras entra con **"Unirme con código"** o pegando el link `?sala=ABCD`. El anfitrión toca **Empezar**.
  Cada pestaña es **un jugador distinto** (la identidad se guarda por pestaña, así puedes probar con varias sin mezclarlas; si recargas, vuelves a tu asiento).

---

## 2. Cómo se publica gratis (Render.com) — paso a paso

1. Crea un repositorio en GitHub y sube esta carpeta (`git init`, `git add .`, `git commit`, `git push`). Ya incluye las imágenes livianas de `public/img/`, así que no hace falta nada más.
2. Entra a <https://render.com> → **New +** → **Web Service** → conecta tu repositorio.
3. Configura:
   - **Runtime:** Node
   - **Build Command:** `npm install --omit=dev`
   - **Start Command:** `npm start`
   - **Instance type:** Free
4. **Create Web Service.** En ~2 minutos te da un link tipo `https://dilo-y-sueltalo.onrender.com`. **Ese es el link que mandas.**
   (También puedes usar el archivo `render.yaml` incluido: *New + → Blueprint*.)

**Railway** funciona igual: *New Project → Deploy from GitHub repo*; detecta `npm start` y la variable `PORT` solo. Luego en *Settings → Networking → Generate Domain*.

### Cosas que debes saber del plan gratis
- ⚠️ **Se "duerme"** tras ~15 minutos sin visitas: la primera persona que entre después tendrá que esperar **~1 minuto** a que despierte. Ábrelo tú un rato antes de la tutoría.
- Las salas viven en memoria: si el servidor se reinicia o se duerme en medio de una partida, esa partida se pierde.
- El disco gratis es **efímero**: `data/feedback.jsonl` y `data/partidas.jsonl` se borran al reiniciar. Por eso cada registro también se imprime en los **Logs** de Render (busca líneas que empiezan con `[feedback]` y `[partidas]`). Si defines la variable de entorno `ADMIN_KEY=una-clave-larga`, puedes bajar los archivos desde `https://TU-LINK/admin/data?clave=una-clave-larga`.
- Para guardar datos de partidas para la tesis define `DATOS=1` (o entra con `?debug=1` al **crear** la sala).

---

## 3. Link temporal desde tu PC (sin desplegar)

Con el juego corriendo (`npm start`), en **otra** terminal:

```bash
npx cloudflared tunnel --url http://localhost:3000
```

Te imprime un link `https://algo-aleatorio.trycloudflare.com`: mándalo (funciona mientras tu PC y la terminal sigan abiertas). Alternativa:

```bash
npx localtunnel --port 3000
```

> `cloudflared` descarga un programa pequeño la primera vez. Cualquiera que tenga el link puede entrar a tu juego mientras el túnel esté abierto; ciérralo (Ctrl+C) al terminar.

---

## 4. Dónde cambiar cosas

| Quiero cambiar… | Archivo |
|---|---|
| **Cualquier texto** de pantallas, efectos, instrucciones y mensajes | `public/js/textos.js` |
| Tiempos (ventana de ayuda, duración de pausas, esperas, bots) y límites de letras | `server/config.js` |
| Colores y tipografías | variables al inicio de `public/css/style.css` |
| Reglas y efectos | `server/game.js` (motor puro, con tests) |
| Una carta del diseño (p. ej. `lima-1`) | sobrescribe el PNG en `assets/cards/...` (mismo nombre y tamaño) y corre `npm run img` |

`npm run img` genera copias **WebP** livianas en `public/img/` (el juego usa esas, ≈1,7 MB en total en vez de 11,6 MB de los PNG). Al arrancar, `npm start` también regenera las que cambiaron si tienes `sharp` instalado.

### Estructura
```
server/game.js     Motor del juego (sin red). Toda la lógica y la "vista saneada" por jugador.
server/bots.js     Bots simples (carta legal al azar, "Yo te ayudo" 40 %, "Paso" a veces).
server/rooms.js    Salas, jugadores, reconexión (60 s), temporizadores y bots.
server/index.js    Express + WebSocket, QR, feedback anónimo.
public/            Cliente (HTML/CSS/JS vanilla con módulos ES, sin build).
test/              Tests (node --test).
data/              feedback.jsonl y partidas.jsonl (anónimos).
```

## 5. Tests
```bash
npm test
```
Cubren: mazo de 76 cartas, coincidencias por color/número/tipo, comodín, robar, rebaraje, **cada efecto** (Dúo, Pausa, Consejo, Pide una mano, Dilo, Cambio de clima), "Paso", reversa con 2 jugadores, victoria, bordes, desconexiones, simulación de 40 partidas solo de bots, y que **ningún mensaje WebSocket filtre cartas de otros jugadores**.

## 6. Privacidad (menores de edad)
- Sin cuentas, correo, cookies ni analítica. Las fuentes y el QR se sirven desde el propio servidor (no se llama a Google ni a terceros).
- Lo que se escribe (palabra de ánimo, "Pide una mano", clima) **solo se retransmite a la sala y no se guarda**.
- El feedback se guarda **anónimo**: solo las 3 respuestas 1–5, la carta favorita y la hora. Sin IP ni apodo.
- Datos de partidas (opcional): nº de jugadores, duración, turnos, "Paso" por tipo de carta, "Yo te ayudo" y cartas jugadas por tipo. Sin apodos.
