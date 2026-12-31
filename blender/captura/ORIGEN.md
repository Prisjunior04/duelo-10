# Captura de movimiento

`10_02.bvh` y `11_01.bvh` («soccer - kick ball») son de la base de captura de movimiento de la Universidad Carnegie Mellon (mocap.cs.cmu.edu), convertidas a BVH por Bruce Hahne (cgspeed). Copia usada: https://github.com/una-dinosauria/cmu-mocap

Ninguno de los dos pone restricciones de uso, tampoco comercial. CMU pide este reconocimiento:

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

`penalti.json` (la patada de los penaltis, de `IMG_7070.glb`) y `firme.json` («Paso firme», de `IMG_7052.glb`) son animaciones que trajo el dueño del juego, exportadas de KinemIQ en GLB. Se guardan solo los huesos, la pose de reposo y el movimiento, sin el maniquí. Las lee `08_penalti.py`.
