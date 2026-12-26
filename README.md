# Duelo 10

Juega: https://prisjunior04.github.io/duelo-10/

Duelo 3D entre dos arqueros con arcos enfrentados a 10 metros. HTML, CSS y JavaScript con un motor WebGL2 propio (sin Three.js). Modelos y animaciones hechos con scripts de Blender y exportados a GLB.

## Ejecutar

Hace falta un servidor web (los navegadores no cargan modelos con doble clic):

    cd duelo-arqueros
    python3 -m http.server 8000

Abre `http://localhost:8000`. Para probarlo en el teléfono, conéctalo a la misma wifi y abre `http://IP-DE-TU-PC:8000`. También funciona subido tal cual a GitHub Pages. Requiere WebGL2 (Safari 15 o superior, Chrome actual).

## Controles

| | Teléfono | Teclado / ratón |
|---|---|---|
| Moverse | pulgar en la zona izquierda | WASD o flechas |
| Lanzarse | botones Izquierda / Derecha, o deslizar en la cancha (hacia arriba = estirada alta) | Q / E |
| Saltar a dos manos | Atajar, o deslizar hacia arriba | Espacio |
| Atacar | mantener Mano, Volea o Suelo, deslizar para apuntar, soltar | apuntar con el ratón y mantener clic (mano), o J / K / L |

El arquero ataja solo lo que le llega al cuerpo. Las estiradas las decides tú. El duelo dura 2:00; si hay empate, gol de oro. Pasarse de potencia resta precisión.

## Carpetas

    index.html, css/
    js/main.js        ciclo, reglas, cámara, dibujo y calidad automática
    js/arquero.js     estados, atajadas, tiros y contacto de guantes y cuerpo
    js/fisica.js      balón: gravedad, arrastre, efecto, bote, postes, red, vallas
    js/ia.js          rival y niveles
    js/anim.js        mezcla de animaciones, IK de manos, mirada
    js/controles.js   táctil, ratón y teclado
    js/render.js      WebGL2: sombras, césped, piel, público, red
    js/glb.js, mates.js, audio.js
    js/goalnet.js     malla de la red, tomada de TIROS LIBRES
    assets/models, assets/textures
    blender/          scripts de Python; blender/blend/ tiene los .blend editables

## Regenerar los modelos

Con Blender 5.x, o `pip install bpy numpy pillow scipy` (Python 3.13):

    python blender/01_arqueros.py [arquero_a] [arquero_b]
    python blender/02_animaciones.py
    python blender/03_estadio.py [arco] [estadio] [balon] [publico] [texturas]

Las animaciones viven en un esqueleto de 53 huesos compartido: otro arquero con el mismo esqueleto las usa sin cambios.

## Origen de los recursos

- La anatomía base y el esqueleto vienen de MakeHuman (CC0, licencia en `blender/base_cc0/`). Ropa, guantes, botas, pelo, texturas y animaciones son propios.
- Arcos y red: del juego TIROS LIBRES. El sonido se sintetiza en el navegador.
