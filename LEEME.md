# TE ESTORBAS

Abre `index.html` en un navegador para jugar. Para publicarlo, sube `index.html`, `css/`, `js/` y `assets/` a un alojamiento de archivos estáticos. El juego funciona sin instalar paquetes y sin un servidor de juego. Comparte los retos desde la URL publicada.

- Muévete con A/D o las flechas.
- Salta con Espacio, W o flecha arriba. Toca para un salto corto y mantén para uno alto. Puedes saltar durante un instante al salir de un borde o pulsar un poco antes de aterrizar para encadenar saltos.
- Pulsa R para guardar el recorrido actual como copia. Los 30 niveles requieren al menos una copia. Si caes, pulsa R para crearla o descarta el recorrido.
- Pulsa L para limpiar la sala y empezar de nuevo.
- Usa Esc para pausar. El menú de pausa muestra el tiempo, las copias activas, los fusibles del nivel y la pista. La sala conserva su formato horizontal en el navegador.
- En una pantalla táctil, usa los botones superpuestos.
- La música comienza con la primera interacción. El menú y los siete escenarios tienen pistas ambientales propias. En Opciones puedes silenciarlas o ajustar su volumen por separado de los efectos.

## Campaña

| Niveles | Capítulo | Dificultad |
| --- | --- | --- |
| 1–5 | El taller | Iniciación |
| 6–10 | La pasarela | Fácil |
| 11–15 | Las turbinas | Intermedia |
| 16–20 | La subestación | Avanzada |
| 21–25 | La bóveda | Experta |
| 26–30 | El núcleo | Maestra |

Jugar comienza en el primer nivel pendiente. Los seis capítulos están disponibles desde Elegir nivel y cada nivel superado se marca al volver al menú.

Las vigas delgadas se atraviesan al saltar desde abajo y sostienen al robot al caer sobre ellas. Las plataformas de borde azul recorren un riel y llevan al robot encima. Sus recorridos se reinician con cada intento para que las copias y las repeticiones se mantengan sincronizadas. En algunas salas se empieza arriba, se desciende al foso o se vuelve hacia la izquierda por un camino superior.

## Archivos

- `js/levels.js` contiene la geometría, interruptores, fusibles y pistas de cada sala. Las coordenadas del lienzo son 960 × 460 y aumentan hacia la derecha y hacia abajo. Cada plataforma se define como `[x, y, ancho]`.
- `js/game.js` controla la partida, las colisiones, la interfaz y el dibujo. `js/input.js` registra teclas y toques por separado. `js/replay.js` comprime y valida las repeticiones compartidas. `js/sound.js` reproduce los temas ambientales y sintetiza los efectos en el navegador.
- `css/arcade.css` define el estilo y los controles adaptables.
- `assets/art/` contiene la portada, siete fondos WebP y seis piezas PNG. `assets/sprites/` contiene las poses transparentes de cada robot, incluidos dos cuadros de carrera para la copia verde y un sprite de salto para cada uno. `assets/branding/` contiene el nombre ilustrado y el emblema transparente usado como icono.
- `assets/fonts/` contiene Pixelify Sans, la tipografía del juego para títulos, interfaz, datos de partida y letreros del escenario. Incluye minúsculas, acentos y la licencia SIL Open Font License.
- `assets/music/` contiene ocho bucles MP3 originales para el menú y los escenarios. La pista baja de volumen durante la pausa y se detiene al cambiar de pestaña.

Los intentos se simulan a 60 pasos por segundo. Las copias reproducen posiciones guardadas y se quedan en el último lugar de su recorrido, de modo que pueden sostener un interruptor. Los láseres intermitentes muestran cuánto falta para que cambie su estado. El reto semanal selecciona una de seis salas exclusivas de dificultad intermedia a difícil. Completar un extra no suma una victoria en la campaña. Los récords de campaña se guardan en este navegador. En los enlaces de reto, gana quien usa menos copias o, si hay empate, termina el último intento en menos tiempo. Los enlaces de los extras conservan la sala original cuando cambia la rotación. Si una repetición excede el tamaño previsto para un enlace, se comparten el nivel y la marca. El juego no recopila partidas ni identifica a los jugadores.

## Plan de desarrollo

1. Campaña jugable (completa). Treinta niveles con copia obligatoria, vista horizontal, menú, teclado y control táctil, arte, audio, récords y repeticiones.
2. Prueba con jugadores. Observar dónde se atascan cinco personas durante el primer capítulo y ajustar el tutorial y los saltos con sus partidas.
3. Lanzamiento. Publicar esta carpeta y comprobar el recorrido completo de un reto entre dos teléfonos. Medir cuántas personas terminan la primera sala y cuántas aceptan un reto recibido.
4. Ampliación. Usar lo que se aprenda del lanzamiento para diseñar nuevas salas y animaciones.

## Dirección visual

Las ilustraciones se generaron con la herramienta integrada de imágenes y se recortaron u optimizaron para jugar. Las nuevas escenas muestran al robot y su eco en un taller con luz de atardecer, y una bóveda de maquinaria de cobre con un núcleo cian. Los fondos originales representan el taller y las turbinas. Los nuevos sprites se generaron con la hoja anterior de referencia y la indicación de conservar el visor crema, la antena y el estilo pixel art en las poses de carrera y de salto. El verde identifica las copias y los interruptores activos.

El nombre ilustrado se generó con la indicación «TE ESTORBAS, en una línea, letras industriales con bordes de pixel art, TE en crema y ESTORBAS en coral». Para el emblema se usó la hoja de sprites como referencia: dos visores de robot superpuestos, el rojo delante y la copia verde detrás. Ambas imágenes tienen fondo transparente.

Los cuatro fondos nuevos se generaron como panoramas de pixel art con contraste bajo cerca de las plataformas. Las escenas son un viaducto urbano lluvioso, una subestación geotérmica, un núcleo circular turquesa y un invernadero usado como taller. Las puertas tienen hojas que se deslizan, los interruptores se hunden, los láseres se retraen y los fusibles flotan. Puedes simplificar esos efectos visuales desde Opciones.
