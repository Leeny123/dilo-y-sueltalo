# PROMPT PARA CLAUDE CODE — Juego web "Dilo y suéltalo" (prototipo de prueba)

Eres un desarrollador senior de juegos web. Construye, en ESTA carpeta (`JUEGO_WEB`), un prototipo jugable online del juego de cartas **"Dilo y suéltalo"**, para probarlo con estudiantes de colegio (12–17 años) enviando un solo link. El juego real es físico; esta versión es solo para testear reglas, ritmo y reacciones. Las cartas YA están diseñadas: usa esas imágenes, no inventes diseño de cartas.

Antes de escribir código: lee todo este documento, mira las imágenes de `assets/` y dime en 5 líneas tu plan (stack, estructura, cómo se publica). Luego construye, prueba tú mismo y entrégame el link/instrucciones.

---

## 1. Qué es (contexto en 4 líneas)
Proyecto de tesis de servicio sobre salud mental juvenil en colegios públicos de Lima. Problema ancla: los chicos temen ser etiquetados si piden ayuda y terminan enfrentándolo todo solos. El juego se juega en tutoría, en mesas de 4–5, y entrena (sin forzar) a: tratarse con amabilidad, calmarse, darse consejos simples y pedir/dar ayuda. Slogan: **"Hoy no tienes que poder con todo."** Hashtag: #Saludmental. Tono: cercano, juvenil, cálido, nunca clínico ni de alarma. Español peruano, tuteo ("tú").

## 2. Assets ya listos (no los modifiques)
```
assets/logo.png                      logo "ilo y suéltalo" (PNG transparente)
assets/cards/reverso/{color}.png     REVERSO de las cartas de NÚMERO de ese color (lima, oliva, granate, rojo)
assets/cards/reverso/neutro.png      reverso genérico (solo para pilas ocultas de otros jugadores)
(ignora la carpeta assets/cards/_duplicados_ignorar)
assets/cards/num/{color}-{1..7}.png  28 diseños de número (cada uno existe 2 veces en el mazo)
assets/cards/special/                duo-a, duo-b, pausa-a, pausa-b, consejo-a, consejo-b, pide-a, pide-b
assets/cards/dilo/                   lima-a, lima-b, oliva-a, oliva-b, granate-a, granate-b, rojo-a, rojo-b
assets/cards/clima/clima.png         Cambio de clima (4 cuadrantes: Soleado, Nublado, Lluvioso, Tormentoso)
```
- Todas son 372×556 px (proporción 2:3). Muéstralas con `image-rendering` normal, tamaño responsivo, sin deformar. Bordes ya redondeados (PNG con transparencia).
- NOTA: `num/lima-1.png` es provisional; la diseñadora la reemplazará (sobrescribe el archivo, mismo nombre y tamaño).
- **Reversos (decisión de diseño):** (1) **Cartas de NÚMERO:** el reverso es distinto a la cara y depende del color: `reverso/{color}.png` (lima, oliva, granate, rojo). (2) **Especiales (Dúo, Pausa, Consejo, Pide una mano), Dilo y Cambio de clima:** el reverso es **el mismo diseño y color que su frente** (carta idéntica por ambos lados), así que para ellas se reutiliza su propia imagen. En el juego online las manos no se muestran, así que esto casi no se nota; úsalo solo en animaciones de reparto/robo (carta que vuela boca abajo) y en intro/instrucciones. **El mazo de robar y las pilas de otros jugadores se dibujan con `reverso/neutro.png`** (más el contador), para no revelar cartas. Todos los reversos son 372×556 y se reemplazan sobrescribiendo el archivo.

### Colores de marca (úsalos en toda la UI)
| Color | Hex | Tema | 
|---|---|---|
| Lima Eléctrico | `#d3ef07` | Amabilidad |
| Verde Oliva | `#6f7206` | Calma |
| Rojo Granate | `#a80404` | Consejo |
| Rojo Escarlata | `#f9100c` | Pedir ayuda |
| Blanco | `#ffffff` | — |
Fondo de mesa sugerido: gris carbón `#222` (neutro, para que las cartas resalten) con acentos lima. Tipografías (Google Fonts): títulos condensados en mayúsculas tipo **Anton**; texto redondeado tipo **Fredoka**. Accesibilidad: además del color, rotula siempre el color/tema con texto (chip: "Amabilidad", "Calma", "Consejo", "Pedir ayuda") por si hay daltonismo.

## 3. El mazo (76 cartas)
| Tipo | Cantidad | Detalle |
|---|---|---|
| Número | 56 | 1–7 en cada uno de los 4 colores, **2 copias de cada** (4×7×2). Sin efecto. |
| Efecto | 8 | 2 por color: Dúo (lima), Pausa (oliva), Consejo (granate), Pide una mano (rojo). |
| Dilo | 8 | 2 por color (frases distintas). |
| Cambio de clima | 4 | Idénticas. Comodín. |

Cada archivo `special/*.png` y `dilo/*.png` es UNA carta del mazo (copias A y B distintas). No dupliques A y B: son 2 cartas distintas por color.

## 4. Reglas a implementar (motor del juego)
**Jugadores:** 2 a 5 (ideal 4–5). **Reparto:** 5 cartas a cada uno. **Inicio:** se voltea una carta del mazo al descarte; si no es de número, se baraja de nuevo y se repite. Empieza el anfitrión; el sentido inicial es horario.

**Turno:** juegas UNA carta que coincida con la de arriba del descarte por **color** o por **número**. Las cartas especiales y Dilo coinciden por **color** o por **tipo** (ej. un Dúo lima puede ir sobre un Dúo granate). **Cambio de clima** se puede jugar siempre. Si no puedes (o no quieres) jugar: **robas 1**; si la robada se puede jugar, puedes jugarla; si no, pasa el turno. Si se acaba el mazo, se baraja el descarte (menos la carta de arriba).

**Gana** quien se queda primero sin cartas. Al ganar aparece "Cierra con una palabra de ánimo para tu mesa" (campo de texto opcional, máx. 60 caracteres, con botón "Saltar") y se muestra a todos. No hay castigos, no hay cartas de +2: el juego es colaborativo y positivo.

**Regla universal "Paso":** en Dúo, Pide una mano y Dilo, quien juega la carta puede elegir **"Paso"**: la carta se juega igual (cuenta para color/tipo) pero **se omite su efecto/bonus**. Nunca se obliga a hablar. Ese botón debe verse tan cómodo como el otro, sin tono de castigo ni vergüenza.

### Efectos (mostrar un modal claro por cada uno; el texto grande legible, porque las imágenes son pequeñas)
1. **Dúo (lima).** Textos: A "Dile algo bueno a un compañero." / B "Agradece a alguien algo que hizo esta semana."
   Flujo: el jugador elige una pareja (de los demás) → modal "Dilo en voz alta (o escríbelo)" con botones **"Ya lo dije"** / **"Paso"** → con "Ya lo dije", **los dos sueltan 1 carta** (cada uno elige 1 carta cualquiera de su mano y se va al descarte, sin cambiar la carta de arriba). Con "Paso": sin soltar.
2. **Pausa (oliva).** A: "Todos respiran 3 veces lento (entra el aire 4 segundos, sale 4)." B: "Todos aprietan los puños 5 segundos y los sueltan. Suelta los hombros al final."
   Flujo: pantalla de pausa para TODOS con animación calmante y temporizador (A ≈ 24 s guiado "Inhala… Exhala…"; B 5 s apretar + 5 s soltar), botón "Listo" que se activa al terminar. **El siguiente jugador descansa un turno** (se salta).
3. **Consejo (granate).** A: "Si tienes muchas cosas, divídelas en 3 pasos pequeños y empieza por el más fácil." B: "Dormir mal hace que todo pese más. Prueba dejar el celular 30 minutos antes de dormir."
   Flujo: el jugador "lee en voz alta" el consejo (se muestra en grande a todos) → todos ven el botón **"✋ Me pasa"** (anónimo para la mesa: solo se muestra el conteo "3 personas levantaron la mano", no quién) con texto "¿A quién le pasa? Levanten la mano" → pie "Pruébalo esta semana". **Cambia el sentido** del juego (con 2 jugadores equivale a saltar el turno del otro).
4. **Pide una mano (rojo).** A: "Di: *necesito una mano con…* y complétalo." B: "Di: *me ayudaría que…* y pide algo concreto."
   Flujo: el jugador ve el inicio de frase y puede **decirlo en voz alta** o **escribirlo** (campo opcional ≤ 80 caracteres, se muestra solo a la mesa, no se guarda) o elegir **"Paso"**. Con la petición hecha, durante una ventana configurable (por defecto 25 s, anfitrión puede poner 15/25/40) todos los demás ven el botón **"🤝 Yo te ayudo"**. **El primero** que lo toque: toma 1 carta AL AZAR de la mano del que pidió y **suelta 1 carta de las suyas** (cualquiera). Si nadie lo toca en el tiempo, solo se juega la carta. Texto auxiliar fijo en el modal: "Si hoy no te sale decirlo en voz alta, hay otra forma: escríbelo o pasa."
5. **Dilo (4 colores × 2 frases).** Al jugar una Dilo, se muestra la frase del color (a quien juega) para decirla en voz alta:
   - Lima A "Algo que te gusta de ti" · B "Algo que te gusta de alguien de la mesa"
   - Oliva A "Cómo te sientes hoy, en una palabra" · B "Algo que te calma cuando estás estresado/a"
   - Granate A "Un consejo que a ti te ha servido" · B "Algo que aprendiste esta semana"
   - Rojo A "Algo en lo que te gustaría que te ayuden" · B "Alguien a quien acudes cuando algo te pesa"
   Botones: **"Ya lo dije"** / **"Paso"**. Con "Ya lo dije", elige UNA opción: **(a) Soltar** hasta 3 cartas MÁS de ese color (de su mano al descarte; puede soltar 0–3, solo del color de la carta Dilo; número, especiales y Dilo del mismo color cuentan), o **(b) Compartir** hasta 3 cartas de ese color con compañeros: elige a quién le da cada una (1–3 cartas, puede repartirlas entre varios); cada receptor ve "Te compartieron N carta(s)" con botón **"Yo te ayudo"** → la carta entra a su mano y **suelta 1 carta de premio** (por evento de compartir, 1 por receptor). Con "Paso": ningún bonus.
6. **Cambio de clima.** Texto: "Elige el color que sigue. Si quieres, di cómo está tu clima hoy." Al jugarla, se muestran los 4 climas **tal como están en la carta**: ☀️ Soleado = Lima, ☁️ Nublado = Oliva, 🌧️ Lluvioso = Granate, ⛈️ Tormentoso = Rojo. Elige uno; el color activo queda indicado en la mesa (chip grande con color + tema + ícono del clima). Opcional: campo para decir el clima (no obligatorio).

### Reglas de borde
- Si a quien le toca soltar/recibir no tiene cartas suficientes, suelta las que tenga.
- Si la última carta que juegas es un efecto, resuélvelo y después se declara ganador si tu mano quedó vacía.
- Pausa y Consejo con 2 jugadores: Pausa salta al otro; Consejo salta al otro.
- Si un jugador se desconecta, tiene 60 s para volver; si no, sus cartas vuelven al mazo y se sigue sin él (mínimo 2).

## 5. Pantallas y flujo
1. **Intro / portada** (primera pantalla): fondo animado suave, logo grande, slogan "Hoy no tienes que poder con todo.", frase corta: "Un juego de cartas para soltar, ayudar y que pese menos. Entre todos pesa menos." Botones: **Jugar** y **Cómo se juega**. Cartas del juego flotando/abanicadas de decoración (usa `reverso/`).
2. **Cómo se juega** (instrucciones): accesible **en cualquier momento** desde un botón "?" siempre visible (en lobby y en partida, como panel/overlay que NO pausa ni rompe la partida). Contenido en pasos cortos y ilustrado con las cartas reales: (1) Objetivo, (2) Cómo se juega un turno, (3) Las cartas (galería con una por tipo y su efecto en una línea), (4) La palabra mágica "Paso", (5) Cómo se gana, (6) Ejemplo de un turno narrado. Debe poder leerse en 1 minuto. Incluye un mini-tutorial opcional "Probar con bots" (partida de práctica contra 3 bots).
3. **Lobby:** elegir apodo (≤12 caracteres, sin cuentas ni correo; sugiere emojis/avatar de color opcional) → "Crear sala" (código de 4 letras + link compartible `?sala=ABCD` + botón "Copiar link" + QR) o "Unirme con código". Lista de jugadores en vivo, solo el anfitrión ve "Empezar" (activo con 2–5 jugadores) y "Agregar bot" (hasta completar 5, para probar a solas), y configura el tiempo de ayuda. Máximo 5 jugadores; el 6.º recibe "Sala llena".
4. **Mesa de juego** (mobile-first, vertical; también bien en laptop): arriba, los otros jugadores en arco con apodo, nº de cartas (reverso apilado), indicador de quién tiene el turno y el sentido; centro: mazo (reverso) + descarte (carta de arriba) + chip del color/tema activo; abajo: tu mano en abanico con scroll horizontal, cartas jugables resaltadas y las no jugables atenuadas; botón "Robar". Toque en carta = zoom para leerla; doble toque o botón "Jugar" para jugarla. Registro corto de eventos ("Ana jugó Dúo: ¡Sol y Dani sueltan 1!") en Español. Animaciones breves (repartir, jugar, robar) sin ralentizar.
5. **Fin de partida:** ganador con confeti suave, su palabra de ánimo, y 3 preguntas de feedback anónimas (emoji 1–5): "¿Fue fácil de entender?", "¿Te sentiste cómodo/a jugando?", "¿Jugarías otra vez?" + casilla opcional "¿Qué carta te gustó más?". Botones "Jugar otra vez" y "Volver al inicio".

## 6. Stack y arquitectura (decide simple y robusto)
- **Node.js 20 + WebSocket (`ws`) + Express** sirviendo archivos estáticos; **front en HTML/CSS/JS vanilla con módulos ES** (sin build, para que yo pueda editar textos). Si propones otra cosa, justifícalo en 2 líneas.
- **Servidor autoritativo**: toda la lógica de reglas vive en `server/game.js` (módulo puro, sin red). El cliente solo envía intenciones ("jugar carta X", "elegir clima", "Yo te ayudo"…) y recibe estado **saneado por jugador** (nunca envíes las manos ajenas ni el orden del mazo).
- Salas en memoria con código de 4 letras (sin letras confusas: sin O/0/I/1). Reconexión: guarda `playerId` en `localStorage` para volver a la misma silla tras recargar.
- **Tests** (`node --test`) del motor: reparto/mazo = 76 cartas, coincidencia color/número/tipo, comodín, robar, rebaraje, cada efecto, "Paso", reversa con 2 jugadores, condición de victoria, bordes de la sección 4.
- **Bots** simples (para pruebas a solas): juegan una carta legal al azar, eligen clima al azar, responden "Yo te ayudo" con 40 % de probabilidad tras 3–8 s, dicen "Paso" a veces. Marca visiblemente "🤖".
- **Privacidad por diseño** (participantes menores de edad): sin cuentas, sin correo, sin cookies de terceros ni analítica externa; apodos libres; los textos escritos (Pide una mano, palabra de ánimo) solo se retransmiten a la sala y NO se almacenan; el feedback se guarda anónimo (sin IP ni apodo) en `data/feedback.jsonl`. Muestra un aviso breve en la intro: "Prototipo de prueba. No guardamos tus datos."
- **Adicional para la tesis** (ligero, activable con `?debug=1` o variable de entorno): `data/partidas.jsonl` anónimo con: nº jugadores, duración, turnos, veces que se usó "Paso" por tipo de carta, cuántas veces alguien dijo "Yo te ayudo", cuántas cartas por tipo se jugaron. Sin apodos.

## 7. Publicación (necesito UN LINK para mandar)
- Prepara `README.md` en español, simple, con: cómo correrlo local (`npm install && npm start`), cómo probarlo con 4 pestañas, y **cómo publicarlo gratis** paso a paso (Render.com Web Service o Railway; incluye `package.json` con `engines`, script `start`, y `PORT` por variable de entorno). Avísame que el plan gratis puede "dormirse" y tardar ~1 min en la primera carga.
- Para pruebas rápidas desde mi PC: instrucciones con un túnel (`npx cloudflared tunnel` o `localtunnel`) para generar un link temporal sin desplegar.
- Verifica que funcione en Chrome móvil (Android) y escritorio, con conexión lenta (precarga de imágenes con barra de carga amable; total de imágenes ≈ 5 MB).

## 8. Criterios de aceptación (revísalos tú antes de entregar)
1. 4 personas en 4 dispositivos juegan una partida completa de principio a fin sin errores.
2. Un solo jugador puede probar todo con "Agregar bot" ×3.
3. Se puede abrir "Cómo se juega" en cualquier momento sin romper la partida.
4. Cada efecto (Dúo, Pausa, Consejo, Pide una mano, Dilo, Cambio de clima) y "Paso" funcionan como en la sección 4, y hay un test por cada uno.
5. Nadie puede ver las cartas de otro (revisa los mensajes del WebSocket).
6. Tiempos de espera y textos fáciles de cambiar (todos los textos en `public/js/textos.js`).
7. Todo el texto de interfaz en español peruano, tono cálido; ningún mensaje de error técnico crudo.

## 9. Fuera de alcance por ahora
Cuentas, chat libre, sonido (opcional apagado por defecto), compras, ranking, niveles. NO agregues mecánicas nuevas ni cartas nuevas: solo lo descrito.

Cuando termines: resumen corto de lo hecho, cómo lo ejecuto, el link y una lista honesta de lo que falta o te generó dudas.
