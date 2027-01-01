# Captura de movimiento

`10_02.bvh` y `11_01.bvh` («soccer - kick ball») son de la base de captura de movimiento de la Universidad Carnegie Mellon (mocap.cs.cmu.edu), convertidas a BVH por Bruce Hahne (cgspeed). Copia usada: https://github.com/una-dinosauria/cmu-mocap

Ninguno de los dos pone restricciones de uso, tampoco comercial. CMU pide este reconocimiento:

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

`salto.json` («Salto y remate», de `IMG_7070.glb`), `firme.json` («Paso firme», de `IMG_7052.glb`), `zurda.json` («Zurdazo», de `RPReplay_Final1798760262.glb`), `pausa.json` («Con pausa», de `RPReplay_Final1798760750.glb`) y `volea.json` (la volea, de `IMG_7074.glb`) son animaciones que trajo el dueño del juego, exportadas de KinemIQ en GLB. Se guardan solo los huesos, la pose de reposo y el movimiento, sin el maniquí. Las leen `08_patadas_kinemiq.py` y `09_volea.py`.

`festejos.json` (de `copy_27B21A35-7FB2-4FBA-80B8-ACBF30EF4303.glb`) viene del mismo sitio y trae dos celebraciones seguidas: hasta 4,7 s «Bailecito» y desde 5 s «A callar». Las separa `10_celebraciones_kinemiq.py`.

`pausa.json`, `firme.json` y `salto.json` se grabaron despacio (el pie llegaba al balón a 5-7 m/s). `viva` en `blender/08_patadas_kinemiq.py` les devuelve la velocidad de un golpeo real (10-11 m/s) sin mover el instante ni el sitio del contacto.

`dobles.json` (de `copy_A65611B1-945D-494F-926E-4255CD55962E.glb`) también es de KinemIQ y trae dos patadas seguidas: hasta 2,9 s «Latigazo», con la derecha, y desde 3,3 s «Zurda a la carrera». Las separa `parte` en `08_patadas_kinemiq.py`. En la primera el cuerpo se enreda entre 0,15 y 1,2 s (`salta`) y el pie derecho se hundía 20 cm en el suelo al armar la pierna (`alza`); como se grabó sin carrera, se le pone la de `11_01.bvh` con zancadas más largas y brazos de velocista (`esprint`), que frena seguido hasta 0,10 s antes del golpe; desde ahí es la grabación. En la segunda el cuerpo rebotaba y giraba 90° tras el golpe: termina como «Zurdazo» (`remate`).
