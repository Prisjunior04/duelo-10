# Duelo 10

Juega: https://prisjunior04.github.io/duelo-10/

Duelo 3D entre dos arqueros con arcos enfrentados a 25 metros, en un campo abierto de césped. Porterías profesionales de 7,32 x 2,44 m con malla hexagonal que se deforma con cada impacto. HTML, CSS y JavaScript con un motor WebGL2 propio (sin Three.js). Modelos y animaciones hechos con scripts de Blender y exportados a GLB.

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
| Atacar | mantener un tiro para cargar, deslizar para apuntar, soltar (un toque rápido = potencia media) | apuntar con el ratón y mantener clic (mano), o J mano, U efecto, I raso, K volea, L suelo |
| Contraataque | botón Contra, disponible unos 2 segundos después de atrapar un tiro | H |
| Cambiar de cámara | botón de cámara o menú de pausa | C |
| Pausa | botón de pausa | P o Esc |
| Saltar una repetición | tocar la pantalla | cualquier tecla |

Siete cámaras: tercera persona, detrás del tiro (enseña la potencia), lateral amplia (los dos arcos), lateral, transmisión elevada, detrás del arco rival y a ras del césped. El juego recuerda la última. En las laterales, izquierda y derecha pasan a ser "Al fondo" y "Al frente", y el panel del arco sirve para apuntar. En la pausa se eligen también las repeticiones y la calidad gráfica.

El arquero ataja solo lo que le llega al cuerpo. Las estiradas las decides tú. El duelo dura 2:00; si hay empate, gol de oro. Pasarse de potencia resta precisión.

## Carpetas

    index.html, css/
    js/main.js        ciclo, reglas, dibujo y calidad automática
    js/camara.js      cámaras de juego y ángulos de repetición
    js/repeticion.js  grabación y cámara lenta
    js/arquero.js     estados, atajadas, tiros y contacto de guantes y cuerpo
    js/fisica.js      balón: gravedad, arrastre, efecto, bote, rodadura y postes
    js/red.js         malla del arco: tela simulada que choca con el balón y malla hexagonal cosida a ella
    js/ia.js          rival y niveles
    js/anim.js        mezcla de animaciones, IK de manos, mirada
    js/controles.js   táctil, ratón y teclado
    js/render.js      WebGL2: sombras, césped, piel, malla, estela del balón
    js/glb.js, mates.js, audio.js
    assets/models, assets/textures
    blender/          scripts de Python; blender/blend/ tiene los .blend editables

## Regenerar los modelos

Con Blender 5.x, o `pip install bpy numpy pillow scipy` (Python 3.13):

    python blender/01_arqueros.py [arquero_a] [arquero_b]
    python blender/02_animaciones.py          # atajadas y movimientos
    python blender/02_animaciones.py tiros    # solo los tiros, a 60 fps
    python blender/03_campo.py [arco] [campo] [balon] [texturas]
    python blender/04_ambiente.py [cesped] [arboles] [cielo]
    python blender/05_comprimir.py      # siempre al final: reduce el peso de los .glb

Las animaciones viven en un esqueleto de 53 huesos compartido: otro arquero con el mismo esqueleto las usa sin cambios.

## Origen de los recursos

- La anatomía base y el esqueleto vienen de MakeHuman (CC0, licencia en `blender/base_cc0/`). Ropa, guantes, botas, pelo, texturas y animaciones son propios.
- La malla del arco y el sonido se calculan en el navegador, sin archivos externos.
