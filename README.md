# Keeper Rush

Juega: https://prisjunior04.github.io/duelo-10/

Juego 3D de arqueros con arcos enfrentados en un campo abierto de césped. Modos: **Carrera**, **Torneo**, **Duelo rápido**, **Penaltis**, **Desafíos** de tiro y **Entrenamiento** de precisión, esquinas, estiradas, blocajes y reflejos. Porterías profesionales de 7,32 x 2,44 m con malla hexagonal que se deforma con cada impacto. HTML, CSS y JavaScript con un motor WebGL2 propio (sin Three.js). Modelos y animaciones hechos con scripts de Blender y exportados a GLB.

## Tienda

165 productos de pago y cinco gratuitos (el balón, el uniforme, los controles, las atajadas y la patada originales). Todo es cosmético menos las cuatro atajadas especiales: lo demás no cambia la física, el tamaño del balón ni los atributos.

| Archivo | Qué contiene |
| --- | --- |
| `js/precios.js` | **Todos los precios y recompensas.** Es el único sitio donde se cambian |
| `js/catalogo.js` | Nombres, rarezas, descripciones y piezas de cada paquete |
| `js/tienda.js` | Monedas, compras, inventario y equipamiento (clave `duelo10-tienda` de `localStorage`) |
| `js/tiendaUI.js` | Pantalla de la tienda |
| `js/equipo.js` | Descarga bajo demanda, ajuste de las prendas al esqueleto de cada arquero y estadios |
| `js/anuncios.config.js`, `js/anuncios.js` | Anuncios recompensados |

### Atajadas especiales

Cuatro gestos de 3.000 monedas. Se equipan al comprarlos y se pueden llevar las cuatro a la vez; cada una se pone y se quita por su cuenta. `js/especiales.js` lee la jugada (lado, altura, velocidad, tiempo, postura) y decide si la equipada es la que pide el balón; si no, sale el gesto original. Si dos sirven, sale la más urgente. La bonificación (`BONO`, 1,2) se suma: con dos puestas es +40 % y con las cuatro +80 % (`bonoDe`). Solo cuenta mientras se ejecuta y el toque lo decide siempre el choque físico.

| Atajada | Cuándo sale | +20 % en |
|---|---|---|
| Vuelo Total | Estirada por el aire, lejos | Alcance de estirada |
| Escorpión | Al centro, a la altura de la cabeza | Agilidad del gesto (llega a tiros más rápidos) |
| Mano Salvadora | Al costado, a una mano de distancia | Alcance con una mano |
| Reflejos Extremos | Disparo cercano o que cambia de rumbo | Tiempo de reacción y rapidez del gesto |

    python blender/02_animaciones.py especiales      # poses en poses_especiales.py; después, 05_comprimir.py --archivo assets/tienda/modelos/especiales.glb
    node blender/tienda/mini_atajadas.cjs [url]      # miniaturas, dentro del juego
    node pruebas/especiales.cjs jugadas|juntas|bono|tienda [url]

### Patadas

Con el balón en el suelo (penaltis y tiro raso del partido) se patea con una carrera completa grabada de una persona real. *Carrera larga* es la de siempre, gratis; *Golpe seco*, *Paso firme*, *Salto y remate*, *Zurdazo*, *Con pausa*, *Zurda a la carrera* y *Derechazo* se compran en Atajadas y patadas por 900 monedas cada una y valen en el partido y en los penaltis. Solo cambia el gesto: velocidad, instante del golpe y puntería son los mismos. *Zurdazo* y *Zurda a la carrera* le pegan con la izquierda: sus clips llevan `pie: 'l'` y el juego busca el balón con ese pie. Quien la lleva es zurdo (`Arquero.zurdo`): la volea sale en espejo (`zurdea` en `js/anim.js`) y camina con el balón junto al pie izquierdo. Ocupan su propio sitio, así que se pueden llevar a la vez que una atajada especial. La volea es la misma para todos (`volea.glb`): las manos sostienen el balón, lo sueltan y el empeine le pega de lado, a la derecha del cuerpo; por eso `fire` corrige la dirección para que cruce la línea donde apunta la flecha.

    python blender/07_patadas.py                     # pasa las capturas de blender/captura al esqueleto y escribe patada.glb y patada_corta.glb
    python blender/08_patadas_kinemiq.py [patada_zurda ...]  # patada_salto, patada_firme, patada_zurda, patada_pausa, patada_zancada y patada_derecha .glb; después, 05_comprimir.py --archivo RUTA con cada uno
    python blender/09_volea.py                       # volea.glb; después, 05_comprimir.py
    node blender/tienda/mini_atajadas.cjs [url] patada_original patada_corta patada_firme patada_salto patada_zurda patada_pausa patada_zancada patada_derecha

### Cartas

`js/cartas.js` saca seis estadísticas de portero (reflejos, estirada, posicionamiento, manejo, saques y velocidad) de los atributos con los que se juega, y la valoración es su media ponderada (`PESOS`). De ella depende la rareza: Normal, Especial (70), Rara (75), Élite (80) y Legendaria (86). En la carrera la carta sube con tus mejoras. `js/cartaUI.js` dibuja cada una en SVG, con silueta, fondo y detalles propios; los cuatro marcos de la tienda son otros cuatro diseños para la carta de tu arquero. El marcador del partido lleva la carta de los dos en pequeño y toma sus bordes del color de cada una (`MARCA`). Nacionalidades y clubes son inventados.

    node blender/tienda/foto_cartas.cjs [url]        # fotos de los arqueros (assets/cartas), dentro del juego
    node blender/tienda/mini_marcos.cjs [url]        # miniaturas de los marcos
    node pruebas/cartas.mjs                          # datos y dibujo, sin navegador
    node pruebas/cartas_flujo.cjs [url] [carpeta]    # pantallas reales en cinco tamaños

Un partido solo descarga lo equipado; en la tienda, cada modelo se pide al mirarlo y se liberan los que quedan atrás.

Los modelos, texturas y miniaturas de `assets/tienda/` salen de `blender/tienda/` (`balones.py`, `equipo.py`, `uniformes.py`, `accesorios.py`, `extras.py`, `originales.py`, los `*_pro.py`, los `*_elite.py` y `estadios_obras.py`), y los festejos, de `blender/02_animaciones.py -- tienda`, menos *Bailecito*, *A callar*, *Aquí mando yo* y *Ni me inmuto*, que vienen de KinemIQ: `blender/10_celebraciones_kinemiq.py`, después `05_comprimir.py --archivo assets/tienda/modelos/celebraciones_kinemiq.glb` y sus miniaturas con `mini_atajadas.cjs [url] fest_baile fest_silencio fest_aqui fest_calma`. Los `.blend` están en `blender/blend/tienda/`.

### Skins Pro

Cuarenta diseños más, diez por categoría, con modelos, texturas y relieve propios: `balones_pro.py`, `guantes_pro.py`, `uniformes_pro.py` y `guayos_pro.py`. Los guayos Pro tienen otra horma: baja y afilada, placa fina con tacos de hoja y cuello de punto; su dibujo se pinta en milímetros sobre el costado.

    python blender/tienda/guayos_pro.py [diseño ...]                       # igual con los otros tres; necesita bpy, numpy, pillow y scipy
    node pruebas/skins_pro.cjs balon|guante|kit|bota|acc|estadio [url] [carpeta] [desde] [hasta]       # vista previa, compra, equipar, recarga y partido de cada una

### Colección Élite, accesorios y estadios

Diez balones (`balones_elite.py`), diez guantes (`guantes_elite.py`), diez guayos (`guayos_elite.py`) y veintitrés accesorios (`accesorios_pro.py`), entre ellos la camisa de compresión, la licra y las mangas deportivas negras. En la tienda los accesorios se filtran por parte del cuerpo (`ZONAS` en `js/catalogo.js`) y se ven puestos en el arquero.

Los siete estadios se levantan en `estadios_obras.py` con las piezas de `estadios.py`: la oclusión y el sol van horneados en cada vértice y los materiales (ladrillo, agua, nieve, lava, LED...) los pinta el shader. Seis son canchas abiertas con la gente de siempre junto a las barreras; **Arena Nova es el único con tribunas y público** (`hinchas.cjs` dibuja las personas y `estadio_nova.bin` dice dónde se sienta cada una).

    python blender/tienda/estadios_obras.py [estadio ...]
    node blender/tienda/minis_estadios.cjs [url]                   # miniaturas, dentro del juego

### Diseños de controles

Espectral, Lava Magma, Tormenta Eléctrica, Oro y Hielo (`mandos_*` en `js/precios.js` y `js/catalogo.js`). Cada paquete viste los dos grupos: Izquierda, Atajar y Derecha; y Mano, Volea y A los pies. `js/mandos.js` solo cambia clases e iconos de los botones de siempre: sus sitios y sus eventos no se tocan. Las animaciones están en `css/mandos.css` y usan solo `transform` y `opacity`.

    python blender/tienda/mandos.py [diseño] [def|atq] [borrador]   # marcos; necesita además shapely
    python blender/tienda/mandos_iconos.py                          # siluetas de Volea y A los pies; necesita scikit-image
    node herramientas/mandos_mini.cjs URL CARPETA                   # miniaturas
    node pruebas/mandos_flujo.cjs [url] [carpeta] [diseño]          # compra, recarga, turno de arquero y de pateador

### Activar los anuncios

El juego viene sin proveedor: el botón aparece apagado y lo dice. Para activarlo con Google H5 Games Ads hace falta una cuenta aprobada y el juego publicado en su dominio. Después, en `js/anuncios.config.js`, pon `proveedor: 'h5games'` y tu `cliente`, y prueba con `prueba: true` antes de publicar. Las etiquetas de contenido infantil, de menores de la edad de consentimiento y de anuncios sin personalizar vienen encendidas. Las monedas solo se entregan cuando el proveedor confirma `adViewed`. La integración se probó con un proveedor de mentira dentro de las pruebas, no con anuncios reales.

Las monedas se guardan en el navegador. No hay servidor, así que alguien con conocimientos puede cambiarlas en su propio teléfono.

## Modos

**Carrera.** Veinte torneos de cinco partidos (principiantes, amateur, semiprofesional, profesional y élite) contra cien rivales. Se empieza con 20 de 100 en diez atributos. Cada victoria da experiencia y 3 puntos de mejora; ganar un torneo da 5 más, el trofeo y abre el siguiente. Perder no quita nada: se reintenta el mismo partido. Las victorias en torneos ya ganados dan 1 punto. Los cuatro primeros partidos se juegan a 3 goles y la final a 5, de noche y con la copa en el campo. Todo se guarda solo, también a mitad de partido.

| Atributo | Qué cambia (js/carrera.js, `cuerpo`) |
|---|---|
| Potencia | velocidad de salida del balón |
| Precisión | desvío del tiro, mayor cuanto más fuerte |
| Efecto | giro lateral y curva |
| Control | tiempo de posesión y de contraataque, alcance al recoger, rapidez con el balón |
| Velocidad | carrera sin balón |
| Agilidad | alcance de la estirada, arranque y rapidez al levantarse |
| Reflejos | cuándo aparecen el aro de aviso y la estirada guiada |
| Atajada | fuerza de los tiros que las manos retienen |
| Colocación | lo que cubre de pie y centrarse solo si no se mueve |
| Resistencia | cansancio de cada esfuerzo; cansado rinde hasta un 20 % menos |

Una mejora sube 2 y cuesta 1 punto hasta 40, 2 hasta 60, 3 hasta 75, 4 hasta 90 y 5 después. Los rivales usan los mismos atributos y fórmulas, más uno de ocho estilos (`ESTILOS`) que cambia sus gestos, su puntería, cuándo se lanzan y cuánto salen. En los demás modos estos atributos no se aplican.

**Torneo.** Ocho arqueros: cuartos, semifinal y final. Se elige arquero, regla (el primero en 5 goles, o más goles al terminar 2:00) y dificultad; los rivales mejoran en cada ronda. Los otros partidos se simulan después de cada encuentro. El progreso se guarda en el navegador, también a mitad de partido (marcador, reloj y estadísticas), y se retoma con "Continuar". Al ganar la final: premiación, repetición del último gol y estadísticas del campeonato.

**Duelo rápido.** Arquero, rival, distancia entre arcos (25, 30 o 35 m), por goles o por tiempo, y dificultad. Al terminar, "Revancha" repite el partido con la misma configuración.

**Penaltis.** Tanda contra la máquina: cinco tiros por lado y, si siguen iguales, muerte súbita; termina en cuanto ya no se puede alcanzar. Primero patea el jugador, con el mismo Golpeo del partido desde 11 m, y después ataja: se mueve libre de palo a palo sobre la línea, puede elegir el lado durante la carrera del rival y la estirada sale con el golpe. Si deja un lado muy libre, en normal y difícil el rival a veces lo aprovecha. El cuerpo del rival gira hacia donde va a tirar, aunque en normal y difícil a veces engaña. La dificultad (tabla `RIVAL` de `js/penales.js`) cambia la rapidez y la colocación de sus tiros, cuántos falla, cuántas fintas hace y cuánto adivina su portero. El portero espera con los pies sobre la línea de gol. El tiro a tope sale a unos 118 km/h (`TIROS.suelo.penal` en `js/fisica.js`), 30 menos que en un partido, y es el mismo para los dos en todas las dificultades: aquí no cuenta la fuerza de cada arquero. Las ocho cámaras sirven también aquí, con su propio encuadre (`Penales.camara`). Ganar da 50 monedas; se guardan tandas ganadas, racha y mejor racha.

**Desafíos.** Racha de tiros: raso, con efecto y libre. Todos tienen que ser gol. Cada ronda combina más requisitos (potencia, altura, lado, sentido de la curva), sube las exigencias y mejora al arquero. El primer fallo termina la racha y se guarda la mejor. `Medidor` (js/retos.js) deduce el tipo de tiro del recorrido real del balón: altura en el tramo final, metros que se aparta de la recta de salida y velocidad.

**Entrenamiento.** Cinco tiros por ronda a tres zonas de 50, 100 y 150 puntos que cambian de sitio en cada intento; centrarlos da hasta un 50 % más. Registra aciertos, precisión (cercanía media a una zona) y puntos. El arquero puede atajar o quedarse quieto.

**Esquinas.** Una diana de red en cada esquina del arco rival y veinte intentos para meter un gol en las cuatro; termina al completarlas. Cuenta que el centro del balón cruce la línea dentro del aro, aunque antes toque al arquero o un palo. La diana es una malla de cuerdas que se estira con el golpe, suena como la red del arco y deja el balón colgado dentro el resto de la ronda. La marca es el número de esquinas y, con las cuatro, los intentos. Reglas y dibujo en `js/dianas.js`; prueba: `node pruebas/esquinas.cjs [url] [carpeta]`.

**Entrenamientos de portero.** En la misma pantalla de Entrenamiento, con tres niveles cada uno. Los tiros salen del gesto y de la física de siempre (`startShot`), y el jugador solo ataja.

- **Estiradas**: doce tiros repartidos por las seis zonas del arco (bajo, medio y alto, a los dos lados). Dos, tres o cuatro van junto al palo, llevan aro dorado y valen el doble. Mejora Estirada (Agilidad) y Alcance (Colocación).
- **Blocajes**: un entrenador lanza doce balones y pide atrapar (aro verde) o despejar (naranja; botón Despejar o tecla F). En fácil lo dice antes del lanzamiento, en medio al armarlo y en difícil al soltarlo. Puntúan la acción correcta y el momento de pulsar. Mejora Blocaje (Atajada) y Control.
- **Reflejos**: catorce tiros de tres tiradores al azar, cada vez más rápidos, con amagos desde el nivel medio. Nada se ataja solo; reaccionar antes da más puntos y adelantarse al tiro, menos. Mejora Reflejos.

`js/entrenos.js` tiene las reglas (tiros, nota de cada parada, premios y marcas) y `js/practica.js` lleva la ronda: los tiradores son el rival y los dos arqueros extra de las escenas, con el campo `libre` para poder estar en cualquier sitio, y cada uno tiene su propio balón. El botón cuenta desde que se pulsa, pero la estirada sale cuando el balón está a .56 s: mientras tanto el arquero da el paso hacia ese lado. Se juega con el arquero y los atributos de la carrera; si no hay carrera, la primera ronda la crea. El premio (`PREMIO`) es experiencia y avance de atributos según el rendimiento: un punto pide 100 de avance por su costo en la carrera, lo que sobra se guarda en `carrera.ent`, y cada nivel entrena hasta 50, 75 o 100.

Durante el partido no hay letreros de gol: festejo de 2 segundos y se sigue. Al terminar se repite la mejor jugada; en Pausa se puede pedir ver además todos los goles y atajadas, solo los goles, o nada. Tocar la pantalla las salta. En la final, después de la copa.

**La mejor jugada.** `valora` (js/decisivo.js) puntúa cada gol y cada atajada, de cualquiera de los dos, por la velocidad del balón, lo cerca del palo que iba, lo que se movió el arquero, la curva y si ya se decidía el partido. En memoria hay una sola: la siguiente entra solo si la supera. Se reproduce lo grabado, sin volver a simular nada: desde detrás del balón y luego a cámara lenta alrededor del arquero.

**Partidos decisivos.** Semifinal y final del torneo, y los dos últimos de cada copa de la carrera. Mismas reglas, con presentación de los dos arqueros y sus números, marcador más grande cuando un gol (o los últimos 15 segundos) decide, un repaso de 2 segundos del gol que lleva a ese punto, antes del saque, y celebración del ganador con el público. Todo se salta con un toque.

**Personalidad del rival.** Seis (`PERSONAS`, js/ia.js): agresivo, preciso, defensivo, impredecible, especialista en tiros bajos y especialista en tiros altos. Cambian adónde tira, con qué ritmo, cuánto sale y qué zona del arco defiende peor. Cada rival tiene además un lado favorito. La pausa resume lo que ya se ha visto de él desde el tercer tiro.

**Clima.** `js/clima.js`. En el duelo se elige; en torneo y carrera depende del partido y es siempre el mismo al retomarlo. Las finales son de noche. Los desafíos y el entrenamiento, despejados.

| Clima | Qué cambia |
|---|---|
| Lluvia | el balón rueda más, bota menos y resbala; los guantes retienen algo menos y las botas agarran menos |
| Viento | desvío lateral gradual, de unos 0,7 m en un tiro de lado a lado, con rachas suaves. La flecha bajo el marcador dice hacia dónde |
| Tormenta | lluvia, viento algo menor, rayos y truenos |
| Noche | focos, con otra dirección de luz y de sombras |
| Sol de frente | sol bajo por encima del arco rival, luz cálida y sombras largas; no cambia la física |

Los efectos físicos están en `AMB` (js/fisica.js) y valen igual para los dos arqueros. El rival compensa el viento a ojo, al 75 %.

Si hay empate al acabar el tiempo, gol de oro. Cada arquero tiene potencia, precisión, reacción y efecto, que cambian sus tiros y su forma de jugar. La IA solo reacciona a la pelota después del disparo: no recibe hacia dónde apunta el jugador.

El rival recuerda por dónde llegaron tus últimos ocho tiros del duelo (`IA.patron`). Si repites un lado, se coloca y arranca hacia allí; si cambias, queda a contrapié: tarda más y calcula peor. Reacción, velocidad, margen de error y cuánto se fía de la memoria dependen de la dificultad (`NIVEL`, js/ia.js).

**Resumen del partido.** Al terminar se muestran tiros recibidos (atajadas más goles en contra), atajadas, goles recibidos, porcentaje de atajadas, mejor racha y el tiro más fuerte detenido. Si un balón atajado acaba entrando, se descuenta todo lo que había sumado. Sin tiros al arco, el porcentaje es una raya.

**Retos diarios.** Tres al día, de cinco clases: racha de atajadas, atajadas al ángulo (mitad de arriba del arco, a menos de 2 m del palo), partido sin goles recibidos, atajadas sumadas entre partidos y enfrentamientos ganados. Salen de la fecha del teléfono y cambian a medianoche. Suman los partidos terminados de Carrera, Torneo y Duelo rápido. Cada uno paga 60 monedas (`PREMIOS.reto`, js/precios.js) al cumplirse, sin tener que reclamarlas, y la tienda no paga dos veces la misma clave (`reto:día:clase`). Todo está en `js/diarios.js` y se guarda en `duelo10-diarios`.

**Balones sueltos.** Si el balón rueda despacio cerca, el arquero espera a tenerlo al alcance, se agacha una vez y acompaña el balón con el cuerpo. El botón Atajar hace lo mismo con un balón rastrero, en vez de saltar (`suelto`, `aTiro`, `agacha` y `acude`, js/arquero.js).

## Museo, premios y reputación

Todo sale de `js/trayectoria.js`, sin pantalla ni 3D, y se guarda en `duelo10-trayectoria`. Las pantallas están en `js/museo.js` y `css/museo.css`.

- **Temporada**: una copa de la Carrera ganada o un Torneo jugado hasta el final, con sus estadísticas y premios.
- **Museo**: perfil, 23 trofeos (20 copas de la Carrera y uno por dificultad del Torneo), campeonatos, premios, logros y temporadas. Se abre desde la Carrera o desde la chapa de reputación de la portada. Lo que falta se ve como silueta, con lo que hay que hacer para ganarlo.
- **Gala**: al terminar la competición se presentan cuatro premios: mejor arquero, más atajadas, mejor efectividad y revelación. Se reparten con las estadísticas de la competición, incluidos los partidos perdidos. Si gana otro arquero, sale su nombre; si nadie cumple los requisitos, queda desierto. Los requisitos están en `MINIMOS` y `reparte`.
- **Reputación**: siete etapas, de Promesa a Leyenda del fútbol (`ETAPAS`). Suma por victorias, títulos, rendimiento y premios. Repetir una copa ganada o jugar duelos rápidos no suma, cada título repetido del Torneo en la misma dificultad vale menos, y una derrota resta 3 sin bajar de etapa.
- **Carreras anteriores**: al abrir el juego recuperan los trofeos de las copas que ya tenían. Los premios no, porque esas copas no guardaban las atajadas.
- **Reiniciar carrera** borra lo de la Carrera y conserva lo del Torneo.

Los trofeos se modelan y se dibujan con `blender/tienda/trofeos.py` (archivos en `blender/blend/museo`, imágenes en `assets/museo`).

## Tutorial, premios, copia y video

- **Tutorial** (`js/tutorial.js`): moverse, atajar, meter un gol y darle efecto, con textos distintos para pantalla táctil, teclado y mando. Lo ofrece la portada a quien empieza, se repite desde «Cómo se juega» y paga 200 monedas una vez.
- **Premio del día y evento** (`js/eventos.js`): siete días seguidos, de 20 a 150 monedas, y ocho eventos que rotan cada lunes con tres metas. Lo que paga cada cosa está en `REGALOS` (js/precios.js).
- **Copia de seguridad** (`js/copia.js`): todo el progreso en un código que empieza por `KR1`, para copiar o guardar como archivo. Al recuperar se comprueba que esté entero, se pide confirmación y se puede deshacer. No usa servidor.
- **Compartir jugada** (`js/compartir.js`): repite tu mejor jugada mientras la graba a 1280x720 con sonido (MP4 donde se puede, si no WebM) y abre el menú de compartir del teléfono. Sin grabación de video queda la foto.
- **Mando** (`js/gamepad.js`): menús y partido completos con cualquier mando de disposición estándar.
- **Sin internet** (`sw.js`, `js/sinred.js`): lo que se ha jugado queda guardado y desde Ajustes se descarga el resto. Con conexión siempre manda la red. **Al añadir o quitar archivos hay que ejecutar `node herramientas/sin_internet.mjs`**, que rehace la lista.
- **Inglés** (`js/idioma.js`, `js/ingles.js`): el código sigue en español y cada texto se cambia al aparecer. Se elige solo según el teléfono y se cambia en Ajustes. Al escribir un texto nuevo, se añade su línea en `js/ingles.js`.

## Interfaz

Pensada para jugar en horizontal. En vertical se muestra un aviso para girar el teléfono (y el partido queda en pausa); al girarlo desaparece solo. El primer toque pide pantalla completa y bloqueo horizontal donde el navegador lo permite; donde no (Safari en iPhone), se juega igual. Añadido a la pantalla de inicio se abre sin barras (`manifest.webmanifest`).

- Todas las medidas de los menús van en `rem`, y 1rem sale del alto y del ancho útiles, sin contar notch ni barra de inicio (`css/estilo.css`). Los mandos del partido van en píxeles: el pulgar no cambia de tamaño.
- El fondo de los menús es el campo en tiempo real, de noche, con el arquero actual, su apodo pintado en el césped y vallas LED (`decora` en js/main.js). Ese decorado no se dibuja durante el partido.
- Tipografías Archivo y Barlow Condensed (licencia OFL) en `assets/fuentes`.
- Con "reducir movimiento" activado en el sistema, las animaciones de la interfaz se omiten.

## Ejecutar

Hace falta un servidor web (los navegadores no cargan modelos con doble clic):

    cd duelo-10
    python3 -m http.server 8000

Abre `http://localhost:8000`. Para probarlo en el teléfono, conéctalo a la misma wifi y abre `http://IP-DE-TU-PC:8000`. También funciona subido tal cual a GitHub Pages. Requiere WebGL2 (Safari 15 o superior, Chrome actual).

## Controles

| | Teléfono | Teclado / ratón |
|---|---|---|
| Moverse | pulgar en la zona izquierda | WASD o flechas |
| Lanzarse | botones Izquierda / Derecha, o deslizar en la cancha (hacia arriba = estirada alta) | Q / E |
| Saltar a dos manos | Atajar, o deslizar hacia arriba | Espacio |
| Apuntar y cargar | tocar el balón y arrastrar hacia atrás: sale al lado contrario; más lejos, más fuerte. Volver al balón cancela | igual con el ratón, o mantener Espacio y girar con A / D |
| Elegir el golpe | tocar el balón ampliado (4,8 s) | clic, o flechas y Espacio |
| Mano, volea o balón a los pies | selector de abajo a la derecha | 1, 2, 3 |
| Cambiar de cámara | botón de cámara o menú de pausa | C |
| Pausa | botón de pausa | P o Esc |
| Saltar una repetición | tocar la pantalla | cualquier tecla |

Ocho cámaras: tercera persona, detrás del tiro, sobre mi arco (2 m por encima del travesaño y 5 m por detrás), lateral amplia (los dos arcos), lateral, transmisión elevada, detrás del arco rival y a ras del césped. El juego recuerda la última. En las laterales, izquierda y derecha pasan a ser "Al fondo" y "Al frente". En la pausa se eligen también las repeticiones y la calidad gráfica.

El arquero ataja solo lo que le llega al cuerpo y recoge los balones sueltos que tiene cerca. Las estiradas las decides tú.

Según la altura, la distancia y la fuerza del tiro, el arquero usa una estirada corta, media o al palo, bloquea con el cuerpo, saca el pie, despeja con los puños o abraza el balón, y no repite la misma dos veces seguidas si otra sirve. Al agarrar, el balón se queda; al desviar, sale hacia fuera; si se le escapa, muere cerca. Se levanta de tres maneras.

Los dos arqueros eligen las manos con `Arquero.decide`: dos para lo centrado o controlable, una para lo que obliga a estirarse, y desvío si no pueden quedarse el balón. El guante choca como una placa del tamaño de la mano, y el cuerpo no se desplaza a más de 5,4 m/s en una estirada.

## Tiros

Dirección, potencia y punto de contacto se eligen por separado y `golpea()` (js/fisica.js) saca de ahí la velocidad y el giro. Nada corrige el balón después: solo hay un pulso de unos centímetros en el arco rival, menor en los arqueros precisos.

| Dónde se toca | Qué hace |
|---|---|
| Centro | sale recto |
| Abajo | se eleva, con retroceso; fuerte y muy abajo pasa por encima |
| Arriba | sale a ras |
| A un lado | se curva hacia el otro, hasta unos 4 m; pierde algo de velocidad |

Un tiro que se va explica por qué (altura, efecto o dirección). Si no se elige a tiempo, sale al centro; con el balón se pueden pasar 10 segundos. Al atrapar un tiro, durante unos 2 segundos el lanzamiento con la mano sale como contraataque, más rápido.

El rival usa la misma física. Mientras preparas solo recibe `Arquero.visible`: posición, gesto, amplitud aproximada del armado y tiempo; nunca la dirección ni el punto de contacto.

## Cancha y límite del arquero

Solo lleva el contorno y dos líneas blancas más gruesas, a 6 m de cada arco. Ningún arquero pasa la suya, con balón o sin él (`limits()` en `js/arquero.js`); la carrera de un tiro puede rebasarla un poco al soltar el balón. Un balón que se queda parado entre las dos líneas vuelve al juego en unos 0,2 s: en cuanto se ve que no va a llegar a nadie (`varado`, js/main.js).

## Choques

`solidos()` (js/choque.js) describe postes, travesaño, barras del suelo, soportes, tirantes y banderines como cápsulas con las medidas del modelo. El balón y los arqueros chocan contra esas mismas cápsulas; con F9 se ven dibujadas.

- **Balón**: se calcula el instante exacto del contacto, así que a ninguna velocidad entra en el metal ni lo atraviesa.
- **Cuerpo**: 17 cápsulas con la masa de cada parte (82 kg en total), separadas de la malla visible. El impulso del contacto frena, desvía y hace girar al arquero alrededor de su centro de masa. Los brazos y las piernas ceden doblando sus articulaciones, sin pasar de sus topes; lo que no puedan ceder mueve el cuerpo entero. Ningún hueso cambia de largo.
- **Reacción**: un golpe fuerte lo encoge y lo deja más tiempo en el suelo. Al caer, la cabeza acusa el impacto y la pierna que quedó en alto baja por su peso.

La malla cede con el balón, no con el cuerpo del arquero. Las vallas y el público quedan fuera del alcance de los jugadores, y los dos arqueros nunca se tocan porque cada uno tiene su límite de campo.

## Público

Gente de pie detrás de vallas, sin gradas (`js/publico.js`, dibujo en `js/publicoGL.js`). Solo aparece en los partidos y nunca cambia nada en ellos: tiene su propio azar, y la misma copa trae siempre a la misma gente.

- **Cantidad** (`aforo`): en la carrera sube con cada copa y cada partido, de 13 a 235 personas; torneo: 46, 96 y 230; duelo rápido: 28; desafíos: 9; entrenamientos: nadie. Cuanto más importante es el partido, más gente se junta cerca de los arcos.
- **Lugar** (`reparte`): grupos irregulares, siempre detrás de las vallas y con la zona de detrás de cada arco libre, para no tapar el balón.
- **Reacciones** (`reacciona`): las llama `js/sonidos.js` con el mismo suceso que suena. Cada grupo anima a uno de los dos o a ninguno, y cada persona tiene su retraso, duración y gesto.
- **Rendimiento**: un solo modelo con dos niveles de detalle, dibujado en dos llamadas; las poses están en una textura y durante el juego no se crea nada. Si el teléfono va justo, `adapt()` recorta primero el público (balanceo de los lejanos, luego de los cercanos y sombras, luego la mitad de los grupos) y solo después la nitidez del partido.

## Carpetas

    index.html, css/
    js/main.js        ciclo, reglas, dibujo y calidad automática
    js/menus.js       pantallas: menú, elección, cuadro, presentación, estadísticas
    js/escenas.js     puesta en escena y cámaras del menú, la presentación y la premiación
    js/carrera.js     carrera: atributos, costos, torneos, rivales, premios y guardado
    js/carreraUI.js   pantallas de la carrera
    js/interfaz.js    lista de textos de los menús, números que suben y marcador de los resultados
    js/tutorial.js, eventos.js, copia.js, copiaUI.js, compartir.js, gamepad.js, sinred.js, idioma.js, ingles.js   (ver «Tutorial, premios, copia y video»)
    js/diarios.js     retos diarios y guardado
    js/trayectoria.js reputación, premios, logros, temporadas y guardado
    js/museo.js       museo de la carrera y gala de premios
    js/torneo.js      cuadro, simulación de partidos, estadísticas y guardado
    js/rivales.js     los arqueros: datos, uniforme y estilo de juego
    js/camara.js      cámaras de juego y ángulos de repetición
    js/repeticion.js  grabación y cámara lenta
    js/decisivo.js    semifinales y finales, y elección de la mejor jugada
    js/clima.js       lluvia, viento, noche, sol de frente y tormenta
    js/arquero.js     estados, atajadas, tiros y contacto de guantes y cuerpo
    js/fisica.js      balón: gravedad, arrastre, efecto, bote, rodadura y postes
    js/red.js         malla del arco: tela simulada que choca con el balón y malla hexagonal cosida a ella
    js/ia.js          rival y niveles
    js/retos.js       desafíos y entrenamiento: medición del tiro, requisitos, zonas y puntos
    js/entrenos.js    estiradas, blocajes y reflejos: tiros, puntos y premios
    js/penales.js     tanda de penaltis: reglas, turnos, tirador y portero de la máquina
    js/practica.js    una ronda de esos entrenamientos: tiradores, balones y fases
    js/mandos.js      aspecto de los mandos del partido y su vista previa
    js/anim.js        mezcla de animaciones, IK de manos, mirada
    js/anatomia.js    topes de cada articulación y medición del esqueleto
    js/choque.js      choques del cuerpo y del balón con porterías, soportes y banderines
    js/cuerpo.js      apoyo de los pies, peso, inercia y transiciones
    js/depura.js      vista de depuración (apagada)
    js/golpeo.js      tiro del jugador: arrastre, balón ampliado y plazos
    js/controles.js   táctil, ratón y teclado
    js/render.js      WebGL2: sombras, césped, piel, malla, estela del balón
    js/publico.js     espectadores: cantidad por copa, reparto y reacciones
    js/publicoGL.js   dibujo de los espectadores y las vallas
    js/audio.js       motor de sonido: carga, mezcla, volúmenes y límite de voces
    js/sonidos.js     qué suena con cada contacto, animación, reacción del público y menú
    js/glb.js, mates.js
    assets/models, assets/textures, assets/retratos, assets/audio
    herramientas/     audio.py prepara los sonidos; clima_audio.py sintetiza lluvia, viento y truenos
    blender/          scripts de Python; blender/blend/ tiene los .blend editables

## Sonido

Los MP3 de `assets/audio` se cargan y decodifican una vez, al terminar la carga del juego, y suenan desde el primer toque. `js/sonidos.js` solo lee el juego (contactos de la física, pie que se planta, despegue y caída de cada estirada) y nunca cambia nada en él. Volumen general, ambiente, efectos y silencio están en Ajustes y en Pausa, y se guardan en `duelo10-audio`.

- **Cambiar un sonido**: sustituye su `.mp3` con el mismo nombre. Los volúmenes están en `BANCO`, al principio de `js/audio.js`. Los cinco bucles (`publico`, `tension`, `rueda`, `lluvia`, `viento`) tienen además un periodo exacto, `P`.
- **Regenerarlos**: `python herramientas/audio.py CARPETA`, con los originales de `assets/audio/CREDITOS.md`. Los del clima: `python herramientas/clima_audio.py`.

## Regenerar los modelos

Con Blender 5.x, o `pip install bpy numpy pillow scipy` (Python 3.13):

    python blender/01_arqueros.py [arquero_a] [arquero_b] [arquero_bufalo] ...
    python blender/02_animaciones.py          # atajadas y movimientos
    python blender/02_animaciones.py tiros    # solo los tiros y sus variantes de golpeo, a 60 fps
    python blender/02_animaciones.py atajadas   # pies, puños, bloqueos, estiradas nuevas y recuperaciones (poses_atajadas.py)
    python blender/02_animaciones.py ceremonia  # saludo, entrada a la final y levantar la copa
    python blender/02_animaciones.py publico    # esperas y reacciones de los espectadores (antes de 06)
    python blender/03_campo.py [arco] [campo] [balon] [trofeo] [foco] [texturas]
    python blender/04_ambiente.py [cesped] [arboles] [cielo]
    python blender/06_publico.py        # espectadores: assets/models/publico.bin
    python blender/07_patadas.py        # patadas con el balón en el suelo (no necesita Blender ni 05)
    python blender/05_comprimir.py      # siempre al final: reduce el peso de los .glb

Los retratos de `assets/retratos` son capturas del propio juego.

Las animaciones viven en un esqueleto de 53 huesos compartido: otro arquero con el mismo esqueleto las usa sin cambios.

## Comprobar el cuerpo y el balón

Con el juego servido en `http://localhost:8000`:

- `node pruebas/clips.mjs`: recorre todas las animaciones y cuenta articulaciones fuera de tope, giros imposibles y partes bajo el césped. No necesita navegador.
- `node pruebas/personalidad.cjs`: mide cómo juega cada rival.
- `node pruebas/clima.cjs`: compara desvío, bote y rodadura con cada clima, hacia los dos arcos.
- `node pruebas/decisivo.cjs`: juega semifinal y final completas, con celebración, copa y mejor jugada.
- `node pruebas/saque.cjs`: cuánto tarda en volver al juego un balón lento entre las líneas.
- `node pruebas/partido.cjs [url] [segundos] [semilla] [hz]`: juega un partido sin dibujar y mide en cada fotograma largo de los huesos, topes, pies que patinan y saltos.
- `node pruebas/calidad.cjs [url] [segundos] [semilla] [hz] [patada]`: en un partido, balón metido en el cuerpo, tirones (cambio de velocidad en un solo fotograma) y temblor. Con `DETALLE="tirón pelvis"` lista cada caso.
- `node pruebas/choques.cjs [url] [postes|travesano|caidas|solidos|azar|transiciones|balon|red ...]`: los dos arqueros se lanzan, saltan, caen y corren contra porterías y banderines, y el balón contra postes, travesaño y malla. Mide cuánto se mete cada hueso en un tubo, tirones de la cadera, topes, largo de los huesos, partes bajo el césped y atascos.
- `node pruebas/atajadas.cjs [url] [tiros] [semilla] [dificultad] [especial]`: tiros rasos, medios y altos, al centro y a la esquina, a tres potencias; cuenta cuántos atrapa, rechaza o encaja.
- `node pruebas/publico.mjs`: nadie dentro del campo ni tapando los arcos, gente por copa, variedad y reparto repetible. No necesita navegador.
- `node pruebas/carrera.mjs`: reglas de la carrera (costos, premios, desbloqueos, guardado y rivales). No necesita navegador.
- `node pruebas/trayectoria.mjs`: premios, reputación, logros, carreras anteriores y guardados dañados. No necesita navegador.
- `node pruebas/museo_flujo.cjs carrera|torneo|guardado [url] [carpeta] [ancho] [alto]`: museo, gala, reputación y pago de los retos con la interfaz real, incluidas las recargas.
- `node pruebas/rastrero.cjs [url]`: balones que ruedan cerca del arquero después de un rebote; cuenta cuántos recoge y cuántas veces se agacha.
- `node pruebas/entrenos.mjs`: reglas de los entrenamientos de portero (tiros, puntos, premios y marcas). No necesita navegador.
- `node pruebas/entrenos_flujo.cjs estiradas|blocajes|reflejos [url] [carpeta] [ancho] [alto] [nivel]`: una ronda completa con los botones reales, resultados, premios guardados y vuelta a los otros modos.
- `node pruebas/novedades_flujo.cjs tutorial|premios|copia|mando|video|video_no|sinred [url] [carpeta] [ancho] [alto]`: cada novedad con la interfaz real.
- `node pruebas/eventos.mjs`, `node pruebas/copia.mjs`, `node pruebas/idioma.mjs`: reglas del premio diario y el evento, códigos de copia y diccionario. No necesitan navegador.
- `node pruebas/idioma_flujo.cjs menus|carrera|juego [url] [carpeta] [ancho] [alto]`: recorre el juego en inglés y falla si queda algún texto en español.
- `node herramientas/sin_internet.mjs comprueba`: la lista de archivos para jugar sin internet está al día.
- `node pruebas/diarios.mjs`: reglas de los retos diarios (progreso, cambio de día, guardado). No necesita navegador.
- `node pruebas/diarios_flujo.cjs [url] [carpeta]`: resumen del partido y retos con la interfaz real, incluidas recargas y cambio de día.
- `node pruebas/carrera_flujo.cjs [url]`: recorre la carrera con la interfaz real, incluidas las recargas. El rival juega debilitado para que el resultado sea seguro.

- `node pruebas/penales.mjs`: reglas de la tanda (final anticipado, muerte súbita, guardado). No necesita navegador.
- `node pruebas/penales.cjs [url] [dificultad 0..2] [tandas] [original|corta] [semilla]`: juega tandas completas y mide aciertos por dificultad, saltos del cuerpo y distancia del pie al balón.
- `node pruebas/tienda.mjs`: compras, paquetes, recompensas, guardados dañados y anuncios. No necesita navegador.
- `node pruebas/tienda_flujo.cjs compra|premios|fisica [url] [carpeta]`: compra y equipa con la interfaz real, recarga, juega, cobra premios y comprueba que un partido con la misma semilla sale idéntico con y sin cosméticos.
- `node pruebas/sonido.cjs [url] [carpeta]`: juega con la interfaz real y comprueba qué suena en cada momento (disparo, atajada, postes, gol, fuera, pausa, final y copa). Con una carpeta, guarda además la grabación.

Las `.cjs` usan Playwright.

**Vista de depuración**: apagada siempre. Se abre añadiendo `?depura` a la dirección o con F9. Dibuja huesos (en rojo si pasan de su tope), volúmenes de colisión, palmas, pies apoyados, centro de gravedad y trayectoria prevista del balón.

## Origen de los recursos

- La anatomía base y el esqueleto vienen de MakeHuman (CC0, licencia en `blender/base_cc0/`). Las pieles de Lobo, Guepardo, Dragón, Alce, Bisonte, Grulla y Búho también: `blender/base_cc0/pieles/ORIGEN.md`. Ropa, guantes, botas, pelo, texturas y animaciones son propios.
- Las dos patadas con el balón en el suelo parten de capturas de movimiento de la base de datos de Carnegie Mellon (mocap.cs.cmu.edu), de uso libre también comercial; detalles en `blender/captura/ORIGEN.md`.
- La malla del arco se calcula en el navegador, sin archivos externos.
- Los sonidos son de Freesound, todos CC0: autores y enlaces en `assets/audio/CREDITOS.md`.
