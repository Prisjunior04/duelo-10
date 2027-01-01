# Captura de movimiento

`10_02.bvh` y `11_01.bvh` («soccer - kick ball») son de la base de captura de movimiento de la Universidad Carnegie Mellon (mocap.cs.cmu.edu), convertidas a BVH por Bruce Hahne (cgspeed). Copia usada: https://github.com/una-dinosauria/cmu-mocap

Ninguno de los dos pone restricciones de uso, tampoco comercial. CMU pide este reconocimiento:

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

`salto.json` («Salto y remate», de `IMG_7070.glb`), `firme.json` («Paso firme», de `IMG_7052.glb`), `zurda.json` («Zurdazo», de `RPReplay_Final1798760262.glb`), `pausa.json` («Con pausa», de `RPReplay_Final1798760750.glb`) y `volea.json` (la volea, de `IMG_7074.glb`) son animaciones que trajo el dueño del juego, exportadas de KinemIQ en GLB. Se guardan solo los huesos, la pose de reposo y el movimiento, sin el maniquí. Las leen `08_patadas_kinemiq.py` y `09_volea.py`.
