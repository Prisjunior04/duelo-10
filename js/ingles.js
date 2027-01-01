// Textos en inglés: una línea por texto, «español|inglés». § es lo que cambia (un número, un nombre) y ¤ lo mismo si solo puede ser un número; §1, §2… en el inglés cambian el orden.
// «#id>texto» solo vale dentro de ese elemento. Los nombres de los ocho arqueros no se traducen: están pintados en el campo y en las camisetas.
export const TEXTOS = `
Campo de juego|Playing field
Saltar y atajar con ambas manos|Jump and save with both hands
Atajar|Save
Lanzarse hacia un lado|Dive to one side
Lanzarse hacia el otro lado|Dive to the other side
Izquierda|Left
Derecha|Right
Despejar|Punch
Con qué golpeas|How you shoot
Lanzar con la mano|Throw the ball
Mano|Throw
Soltar el balón y patear de volea|Drop the ball and volley it
Volea|Volley
Poner el balón en el piso y patear|Put the ball down and kick it
A los pies|Ground
Balón: arrastra hacia atrás para apuntar y cargar|Ball: drag back to aim and charge
Elige dónde golpear el balón|Choose where to hit the ball
A ras|Low
Sube|Rises
Cambiar de cámara|Change camera
Sonido|Sound
Pausa|Pause
Repetición|Replay
Toca para saltar|Tap to skip
Menú principal|Main menu
Carrera|Career
Duelo rápido|Quick duel
Torneo|Tournament
Entrenamiento|Training
Desafíos|Challenges
Tienda|Shop
Ajustes|Settings
Cómo se juega|How to play
Volver|Back
Retos diarios|Daily challenges
Premios y evento|Rewards and event
Jugar el evento|Play the event
Copia de seguridad|Backup
Guardar|Save
Tu carrera, tus monedas y tus compras viven solo en este navegador. Guarda el código en un lugar seguro: con él recuperas todo aquí o en otro teléfono.|Your career, coins and purchases live only in this browser. Keep the code somewhere safe: it brings everything back here or on another phone.
Copiar código|Copy code
Guardar archivo|Save file
Recuperar|Restore
Código de la copia|Backup code
Pega aquí tu código|Paste your code here
Abrir archivo|Open file
Deshacer la última recuperación|Undo the last restore
Ver su carta|See their card
Arqueros|Keepers
Elegir|Choose
Reglas del torneo|Tournament rules
Empezar torneo|Start tournament
Abandonar|Quit
Jugar|Play
Tipo de entrenamiento|Training type
Juegas con|You play as
Cambiar arquero|Change keeper
Empezar|Start
Mi arquero|My keeper
Atributos|Attributes
Mejorar|Upgrade
Ver tu carta en grande|See your card full size
Ir al partido|Go to match
Ruta de torneos|Tournament path
Ver la carta del rival en grande|See the rival's card full size
Partidos del torneo|Tournament matches
Mejoras|Upgrades
Vitrina de trofeos|Trophy cabinet
Historial|History
Reiniciar carrera|Restart career
Museo|Museum
Salas del museo|Museum rooms
Ver anuncio y ganar 100 monedas|Watch an ad and get 100 coins
Tus monedas. Cómo ganar más|Your coins. How to get more
Categorías|Categories
Estado|Status
Todos|All
Disponibles|Available
Comprados|Owned
Equipados|Equipped
Rareza|Rarity
Toda rareza|Any rarity
Parte del cuerpo|Body part
Vista previa: arrastra para girar|Preview: drag to rotate
Jugar el tutorial|Play the tutorial
Muévete|Move
Pulgar en la zona izquierda de la pantalla.|Thumb on the left side of the screen.
Ataja|Save
Lo que va al cuerpo lo atajas solo. Para lo demás, lánzate con Izquierda y Derecha o desliza en el campo; hacia arriba es una estirada alta.|Shots at your body are saved automatically. For the rest, dive with Left and Right or swipe on the field; swiping up is a high dive.
Apunta|Aim
Toca el balón y arrastra hacia atrás: sale al lado contrario, y más lejos es más fuerte. Vuelve al balón para cancelar.|Touch the ball and drag back: it goes the opposite way, and a longer drag is a stronger shot. Return to the ball to cancel.
Golpea|Strike
Al soltar, toca el balón grande. Centro: recto. Abajo: sube. Arriba: a ras. A un lado: se curva hacia el otro. Si no eliges a tiempo, sale recto.|When you let go, tap the big ball. Center: straight. Bottom: it rises. Top: it stays low. One side: it curves to the other. If you don't choose in time, it goes straight.
Cambia|Switch
Mano, volea o balón a los pies. Justo después de atajar, con la mano sale un contraataque más rápido.|Throw, volley or ground kick. Right after a save, a throw makes a faster counterattack.
Varía|Mix it up
El rival recuerda por dónde pateas. Si repites un lado lo espera ahí; si cambias, lo sorprendes.|Your rival remembers where you shoot. Repeat a side and they will wait there; change it and you catch them out.
Cada victoria da experiencia y puntos para mejorar a tu arquero. Al ganar los cinco partidos de un torneo se abre el siguiente. La raya bajo cada nombre es la energía: correr, estirarse y patear la gastan.|Every win gives experience and points to upgrade your keeper. Win a tournament's five matches to open the next one. The line under each name is energy: running, diving and kicking use it up.
Mando|Gamepad
Palanca izquierda para moverte. LB y RB para lanzarte, A para atajar y B para despejar. Con el balón: palanca derecha hacia atrás para apuntar y A para soltar; luego elige el punto con la palanca izquierda y pulsa A. X, Y y B cambian entre mano, volea y pies.|Left stick to move. LB and RB to dive, A to save and B to punch. With the ball: pull the right stick back to aim and press A to release; then choose the contact point with the left stick and press A. X, Y and B switch between throw, volley and ground kick.
Continuar|Continue
Reiniciar|Restart
Salir|Exit
Listo|Done
Idioma|Language
Cámara|Camera
Tercera persona|Third person
Detrás del tiro|Behind the shot
Lateral amplia|Wide side
Lateral|Side
Lateral deportiva|Sports side
Transmisión|Broadcast
Transmisión elevada|High broadcast
Sobre mi arco|Over my goal
Arco rival|Rival goal
Detrás del arco rival|Behind the rival goal
Césped|Grass
A ras del césped|Grass level
Repeticiones|Replays
La mejor jugada|Best play
Goles y atajadas|Goals and saves
Solo goles|Goals only
Ninguna|None
Gráficos|Graphics
Calidad gráfica|Graphics quality
Automático|Automatic
Bajo|Low
Medio|Medium
Alto|High
Activado|On
Silencio|Mute
Volumen general|Master volume
Ambiente|Crowd
Efectos|Effects
Pantalla|Screen
Usar pantalla completa|Use full screen
Sin internet|Offline
Descargar el juego|Download the game
Compartir jugada|Share play
Gala de premios|Awards gala
Toca para seguir|Tap to continue
¡Campeón!|Champion!
Tu campeonato|Your championship
Ver el gol|Watch the goal
Ver el cuadro|See the bracket
Menú|Menu
Cargando arquero|Loading keeper
Gira el teléfono|Rotate your phone
Gira tu celular|Rotate your phone
Keeper Rush se juega en horizontal. Si no gira solo, desactiva el bloqueo de rotación.|Keeper Rush is played in landscape. If it doesn't rotate, turn off rotation lock.
Ponerlo en horizontal|Switch to landscape
Fácil|Easy
Difícil|Hard
Por goles|By goals
Por tiempo|By time
Despejado|Clear
Sol|Sun
Noche|Night
Viento|Wind
Lluvia|Rain
Tormenta|Storm
Al azar|Random
¿Borrar el torneo?|Delete the tournament?
Se guardan solos|Saved automatically
Cámara, repeticiones, gráficos y sonido.|Camera, replays, graphics and sound.
Balones, guantes, uniformes y más con tus monedas.|Balls, gloves, kits and more with your coins.
Moverte, atajar, apuntar y golpear el balón.|Moving, saving, aiming and striking the ball.
Ocho arqueros, tres rondas y una copa.|Eight keepers, three rounds and one cup.
Continúa: § contra §.|Continue: § vs. §.
Continúa: § contra §|Continue: § vs. §
Continúa: §|Continue: §
Eres el campeón. Mira el cuadro|You are the champion. See the bracket
Ganó §. Mira el cuadro|§ won. See the bracket
Tiro raso, con efecto y libre. §|Low, curved and free shots. §
Mejor racha: §.|Best streak: §.
El primer fallo termina la racha.|The first miss ends the streak.
Precisión, esquinas, estiradas, blocajes y reflejos. §|Accuracy, corners, dives, catches and reflexes. §
Mejor ronda de precisión: § puntos.|Best accuracy round: § points.
Entrena y mejora a tu arquero.|Train and improve your keeper.
Un partido suelto: § contra §.|A single match: § vs. §.
Empieza aquí|Start here
Aprende a jugar|Learn to play
Tutorial de un minuto: +§ monedas|One-minute tutorial: +§ coins
Evento|Event
Premio del día|Daily reward
Retos diarios: § de 3 cumplidos|Daily challenges: § of 3 done
Retos diarios: § de 3|Daily challenges: § of 3
Día §|Day §
Cobrar|Claim
Cobrado|Claimed
Mañana|Tomorrow
Evento de la semana|Event of the week
Termina hoy|Ends today
Quedan § días|§ days left
Queda 1 día|1 day left
Tutorial · Paso § de §|Tutorial · Step § of §
¡Ya sabes jugar!|You know how to play!
En «Cómo se juega» tienes todo esto por escrito y puedes repetir el tutorial cuando quieras.|You'll find all of this in "How to play", and you can repeat the tutorial whenever you like.
Crear mi arquero|Create my keeper
¡Mira mi jugada en Keeper Rush!|Check out my play in Keeper Rush!
Descargado. Actualizar|Downloaded. Update
Descargar el juego (§ MB)|Download the game (§ MB)
Descargando: §|Downloading: §
Listo: ya puedes jugar sin internet. La tienda sí necesita conexión.|Done: you can now play offline. The shop still needs a connection.
Reintentar la descarga|Retry the download
La descarga no terminó. Lo que ya bajó se conserva.|The download didn't finish. What was already downloaded is kept.
Cumplido|Done
Pendiente|Pending
+§ cobradas|+§ claimed
Cumpliste los tres. Nuevos en §.|You did all three. New ones in §.
Nuevos en § Cuentan los partidos terminados de Carrera, Torneo y Duelo.|New ones in § Finished Career, Tournament and Duel matches count.
Reto cumplido: §|Challenge done: §
¤ retos cumplidos|§ challenges done
Elige a tu rival|Choose your rival
Elige a tu arquero|Choose your keeper
En la carrera solo cambia el aspecto: todos empiezan con 20 en cada atributo y tú decides en qué mejoran.|In career mode only the look changes: everyone starts with 20 in each attribute and you decide what to improve.
Completo|All-rounder
#miOk>Completo|Maxed out
Gana|Who wins
El primero en 5 goles|First to 5 goals
El primero en § goles|First to § goals
Más goles al terminar|Most goals at the end
Tiempo|Time
Dificultad|Difficulty
Los rivales mejoran en cada ronda.|Rivals get better every round.
Si hay empate, gol de oro. Los rivales mejoran en cada ronda.|A draw means golden goal. Rivals get better every round.
Si hay empate, gol de oro.|A draw means golden goal.
Distancia|Distance
Se gana|Win
Goles|Goals
Gol|Goal
Rival|Rival
Clima|Weather
Cambiar|Change
Precisión|Accuracy
Esquinas|Corners
Arquero|Keeper
Pateador|Shooter
Quieto|Still
Hay una diana en cada esquina del arco. Mete un gol en|There's a target in each corner of the goal. Score in
las cuatro|all four
: tienes|: you have
¤ intentos|§ attempts
El aro se pone verde cuando la consigues.|The ring turns green when you hit it.
Todavía no tienes marca|No record yet
Todavía no tienes marca.|No record yet.
Mejor marca:|Best record:
Mejor marca: §|Best record: §
Mejor marca|Best record
las cuatro en § intentos|all four in § attempts
§ de 4 esquinas|§ of 4 corners
Desafíos de tiro|Shooting challenges
Entrenamiento de precisión|Accuracy training
Entrenamiento de esquinas|Corner training
Tres tiros seguidos:|Three shots in a row:
raso|low
con efecto|curved
y|and
libre|free
. Todos tienen que ser gol. Cada ronda pide más, y el primer fallo termina la racha.|. All of them have to go in. Each round asks for more, and the first miss ends the streak.
Cuenta lo que hace el balón: a qué altura llega, cuánto se curva y a qué velocidad sale.|What counts is what the ball does: how high it gets there, how much it curves and how fast it leaves.
Cinco tiros a zonas que cambian de sitio en cada intento. Cuanto más al centro de la zona, más puntos.|Five shots at zones that move on every attempt. The closer to the center of the zone, the more points.
¤ puntos|§ points
¤ punto|§ point
Mejor racha:|Best streak:
, hasta la ronda §|, up to round §
Todavía no tienes una racha|No streak yet
Mejor ronda:|Best round:
. Más aciertos: § de §. Mejor precisión: §|. Most hits: § of §. Best accuracy: §
Todavía no tienes una ronda|No rounds yet
Mejora §, hasta § en este nivel. §|Improves §, up to § at this level. §
Mejora §, hasta § en este nivel.|Improves §, up to § at this level.
Mejora|Improves
, hasta § en este nivel. §|, up to § at this level. §
, hasta § en este nivel.|, up to § at this level.
Salir de pantalla completa|Exit full screen
Sol de frente|Sun in your eyes
Intento § de §|Attempt § of §
Un gol en cada diana|One goal in each target
racha|streak
Racha|Streak
Ronda §|Round §
Tiro § de §|Shot § of §
Racha de §|Streak of §
Balón difícil: vale doble|Hard ball: counts double
Atrapar|Catch
¡Nueva mejor marca!|New best record!
A seguir entrenando|Keep training
Buen trabajo|Good work
¡Gran entrenamiento!|Great training!
¡Entrenamiento perfecto!|Perfect training!
Rendimiento §|Performance §
Rendimiento § de 100|Performance § out of 100
§ de 3 estrellas|§ of 3 stars
Experiencia|Experience
Opciones|Options
Otra ronda|Another round
Otra racha|Another streak
Empezó la carrera de §: lo que entrenes se guarda ahí.|§'s career has begun: your training is saved there.
Subiste al nivel §: +§ punto de mejora para la carrera.|You reached level §: +§ upgrade point for your career.
Subiste al nivel §: +§ puntos de mejora para la carrera.|You reached level §: +§ upgrade points for your career.
Ya tienes estos atributos al máximo.|You already have these attributes maxed out.
Este nivel ya no sube más ese atributo: prueba uno más difícil.|This level can't raise that attribute any more: try a harder one.
Este nivel ya no sube más esos atributos: prueba uno más difícil.|This level can't raise those attributes any more: try a harder one.
La raya es lo que falta para el siguiente punto de cada atributo.|The bar shows what's left for the next point of each attribute.
¡Las cuatro esquinas!|All four corners!
Te faltó una esquina|You missed one corner
Te faltaron § esquinas|You missed § corners
¤ intento|§ attempt
¡Nueva marca!|New record!
Atajados|Saved
Al palo o afuera|Off the post or wide
Fin de la racha|End of the streak
Ronda terminada|Round over
Mejor racha|Best streak
Puntos|Points
Mejor ronda|Best round
Se pedía|Asked for
Qué pasó|What happened
Aciertos|Hits
Tiro a tiro|Shot by shot
Caíste en §|Knocked out in §
la final|the final
La final|The final
§ contra §|§ vs. §
Nuevo torneo|New tournament
Por definir|To be decided
oro|gold
Goleador|Top scorer
Campeón|Champion
Cuartos de final|Quarter-finals
Semifinales|Semi-finals
Semifinal|Semi-final
Semifinalista|Semi-finalist
Final|Final
Guardar y salir|Save and exit
§, nivel §|§, § level
Gana el primero en § goles|First to § goals wins
Gana quien tenga más goles al final|Most goals at the end wins
Gran final|Grand final
Antesala de la final|One step from the final
Duelo rápido a § metros|Quick duel at § meters
Tu arquero|Your keeper
Media §|Average §
Potencia|Power
Reflejos|Reflexes
Atajada|Save
En esta copa: §|In this cup: §
§ y § goles en tu carrera|§ and § goals in your career
§ y § gol en tu carrera|§ and § goal in your career
Victoria|Win
Derrota|Defeat
Estás en §|You're in §
la semifinal|the semi-final
Subcampeón|Runner-up
Quedas eliminado|You're out
¡Ganaste el duelo!|You won the duel!
Ganó §|§ won
Tú|You
Gol de oro|Golden goal
Atajadas|Saves
Tiros al poste|Shots off the post
Tiro más fuerte|Hardest shot
Revancha|Rematch
§ gana el torneo|§ wins the tournament
Tu final|Your final
Goles a favor y en contra|Goals for and against
Tiros detenidos|Shots saved
Goleador:|Top scorer:
, §. Más atajadas:|, §. Most saves:
, § goles. Más atajadas:|, § goals. Most saves:
efecto a la §|curve to the §
lado §|§ side
izquierda|left
derecha|right
izquierdo|left
derecho|right
Que llegue pegado al césped y se curve §|Keep it low along the grass and curve it §
Que llegue pegado al césped|Keep it low along the grass
Que se curve § hacia la §|Make it curve § to the §
Que se curve al menos §|Make it curve at least §
Que entre por encima de §|Get it in above §
Que entre por ese lado del arco|Get it in on that side of the goal
Carga más el tiro|Charge the shot more
Marca como quieras|Score any way you like
No fue raso: §|It wasn't low: §
llegó a §|it got there at §
iba por el aire|it was in the air
Se curvó hacia la §|It curved to the §
Le faltó efecto: § de §|Not enough curve: § of §
Le faltó fuerza: § de § km/h|Not enough power: § of § km/h
Entró bajo: § de §|It went in low: § of §
Entró por el otro lado|It went in on the other side
Atajado|Saved
Al palo|Off the post
Afuera|Wide
Iba a la zona, pero lo atajó|It was going to the zone, but they saved it
Fuera de las zonas|Outside the zones
¡Bien! §|Good! §
Curva de §|§ of curve
Entró a § del suelo|It went in § above the ground
Entró a §|It went in at §
Al palo: se repite|Off the post: try again
Fuera: se repite|Wide: try again
Atrapadas y desviadas|Catches and deflections
Difíciles|Hard ones
La más lejana|Furthest
Bien atrapadas|Good catches
Bien despejadas|Good punches
Paradas|Saves
Reacción media|Average reaction
Más rápido detenido|Fastest saved
Muralla|The Wall
Haz § atajadas seguidas en un partido|Make § saves in a row in one match
Al ángulo|Top corner
Haz § arriba, cerca del palo|Make § up high, near the post
una atajada|one save
¤ atajadas|§ saves
¤ atajada|§ save
Arco en cero|Clean sheet
Termina un partido sin recibir goles y con § o más|Finish a match without conceding and with § or more
Turno completo|Full shift
Haz § atajadas entre todos tus partidos|Make § saves across all your matches
A ganar|Go and win
Gana §|Win §
un enfrentamiento|one match
¤ enfrentamientos|§ matches
¡Diana! § de 4|Target hit! § of 4
Esa esquina ya la tenías|You already had that corner
Gol, pero fuera de las dianas|Goal, but outside the targets
Bajo la tormenta|Under the storm
Lluvia, rayos y viento: el balón resbala y nadie lo tiene fácil.|Rain, lightning and wind: the ball is slippery and nobody has it easy.
De arco a arco|Goal to goal
Los arcos a 35 metros: hay que pegarle fuerte y elegir bien.|Goals 35 meters apart: hit it hard and choose well.
Arco cerrado|Locked goal
Un minuto para que no te metan ninguno.|One minute to concede nothing.
Contra el viento|Against the wind
El viento empuja cada tiro: apunta pensando en él.|The wind pushes every shot: aim with it in mind.
Minuto loco|Crazy minute
Partidos de un minuto con sol de frente.|One-minute matches with the sun in your eyes.
La muralla|The Great Wall
Un rival en su mejor forma y muchos tiros por detener.|A rival in top form and lots of shots to stop.
Cancha mojada|Wet pitch
Con lluvia el balón corre más y bota menos: prueba los tiros rasos.|In the rain the ball runs faster and bounces less: try low shots.
Clásico nocturno|Night classic
Bajo los focos y contra un rival difícil: el primero en cinco goles.|Under the lights against a tough rival: first to five goals.
Gana § del evento|Win § in the event
un partido|one match
¤ partidos|§ matches
¤ partido|§ match
Mete § en el evento|Score § in the event
un gol|one goal
¤ goles|§ goals
¤ gol|§ goal
Haz § en el evento|Make § in the event
Haz § al ángulo en el evento|Make § in the top corner in the event
Termina § del evento sin recibir goles|Finish § in the event without conceding
Apoya el pulgar en la parte izquierda de la pantalla y arrástralo a los lados.|Put your thumb on the left part of the screen and drag it sideways.
Muévete a los lados con A y D.|Move sideways with A and D.
Muévete a los lados con la palanca izquierda.|Move sideways with the left stick.
Lánzate y ataja|Dive and save
Cuando tire, toca el botón que se ilumina.|When they shoot, tap the button that lights up.
Cuando tire, pulsa Q para lanzarte a la izquierda o E a la derecha.|When they shoot, press Q to dive left or E to dive right.
Cuando tire, pulsa LB para lanzarte a la izquierda o RB a la derecha.|When they shoot, press LB to dive left or RB to dive right.
Mete un gol|Score a goal
Toca el balón y arrastra hacia atrás, un poco de lado. Luego suelta.|Touch the ball and drag back, slightly to one side. Then let go.
Mantén pulsado Espacio para cargar y gira con A y D. Luego suelta.|Hold Space to charge and turn with A and D. Then let go.
Tira de la palanca derecha hacia atrás, un poco de lado, y pulsa A.|Pull the right stick back, slightly to one side, and press A.
Ahora toca el centro del balón: sale recto.|Now tap the center of the ball: it goes straight.
Pulsa Espacio otra vez: sale recto.|Press Space again: it goes straight.
Pulsa A otra vez: sale recto.|Press A again: it goes straight.
Dale efecto|Curve it
Apunta y suelta igual que antes.|Aim and let go just like before.
Carga con Espacio y suelta igual que antes.|Charge with Space and let go just like before.
Apunta con la palanca derecha y pulsa A igual que antes.|Aim with the right stick and press A just like before.
Esta vez toca un lado del balón: se curva hacia el otro.|This time tap one side of the ball: it curves to the other.
Esta vez pulsa una flecha a un lado y luego Espacio: se curva hacia el otro.|This time press a side arrow and then Space: it curves to the other side.
Esta vez mueve la palanca a un lado y pulsa A: se curva hacia el otro.|This time push the stick to one side and press A: it curves to the other.
¡Eso es!|That's it!
Espera a que salga el balón|Wait for the ball to leave
¡Atajada!|Saved!
Casi. Lánzate en cuanto salga el balón|Close. Dive as soon as the ball leaves
¡Gol!|Goal!
La tapó: apunta más a un lado|They saved it: aim further to one side
Casi. Otra vez|Close. Try again
¡Curva de §!|§ of curve!
Salió recto: toca más hacia el borde del balón|It went straight: tap closer to the edge of the ball
Estiradas|Dives
Estirada|Dive
Alcance|Reach
Lánzate al lado del tiro|Dive to the side of the shot
Doce tiros a todas las zonas del arco: bajos, medios y altos, a los dos lados. Lánzate con|Twelve shots at every part of the goal: low, medium and high, on both sides. Dive with
, o desliza en el campo.|, or swipe on the field.
Los balones de|Balls with a
aro dorado|golden ring
van junto al palo y valen el doble.|go close to the post and count double.
Blocajes|Catches
Blocaje|Catch
Control|Control
Colócate y pulsa a tiempo|Get in position and press in time
El entrenador lanza balones bajos, medios y altos y dice qué hacer:|The coach sends low, medium and high balls and tells you what to do:
(verde) o|(green) or
(naranja).|(orange).
Ponte delante del balón y pulsa justo antes de que llegue.|Get in front of the ball and press just before it arrives.
Puede tirar cualquiera de los tres|Any of the three can shoot
Tres tiradores: no sabes cuál patea ni cuándo, y cada vez tiran más rápido.|Three shooters: you don't know who will kick or when, and they get faster and faster.
Nada se ataja solo: usa|Nothing is saved for you: use
, Izquierda o Derecha|, Left or Right
o|or
. Reaccionar antes da más puntos.|. Reacting sooner gives more points.
¡Atrapada!|Caught!
¡Desviada!|Deflected!
Atrapada|Caught
Desviada|Deflected
¡Atrapada! § s|Caught! § s
¡Desviada! § s|Deflected! § s
Te dio en el cuerpo: usa las manos|It hit your body: use your hands
La atrapaste: había que despejar|You caught it: you had to punch it
Se te escapó: había que atrapar|It got away: you had to catch it
¡Blocaje perfecto!|Perfect catch!
¡Blocaje bueno!|Good catch!
¡Despeje perfecto!|Perfect punch!
¡Despeje bueno!|Good punch!
Te dio: reacciona tú|It hit you: react yourself
Te adelantaste y acertaste|You guessed early and got it right
Potencia de tiro|Shot power
El balón sale más rápido con el mismo arrastre.|The ball leaves faster with the same drag.
El tiro se desvía menos de donde apuntas, sobre todo al pegarle fuerte.|Shots stray less from where you aim, especially when you hit them hard.
Efecto|Curve
El balón gira más y se curva más al golpearlo de lado.|The ball spins and curves more when you hit its side.
Control del balón|Ball control
Más tiempo de posesión y de contraataque, recoges balones más lejos y caminas mejor con él.|More time in possession and to counterattack, you pick up balls from further away and walk better with them.
Velocidad|Speed
Te desplazas más rápido por el área cuando no tienes el balón.|You move faster around the area when you don't have the ball.
Agilidad|Agility
Las estiradas llegan más lejos, arrancas antes y te levantas más rápido.|Dives reach further, you start sooner and get up faster.
Ves antes adónde va el tiro: el aro de aviso y la estirada guiada aparecen antes.|You see sooner where the shot is going: the warning ring and the guided dive appear earlier.
Capacidad de atajada|Shot stopping
Las manos retienen tiros más fuertes en vez de soltarlos.|Your hands hold on to harder shots instead of dropping them.
Colocación del arquero|Keeper positioning
Colocación|Positioning
Cubres más arco de pie y, si no te mueves, te centras solo frente al rival.|You cover more goal while standing and, if you don't move, you line up with your rival automatically.
Resistencia|Stamina
Te cansas menos. Cansado corres, saltas y pateas con menos fuerza.|You tire less. When tired you run, jump and kick with less strength.
Potente|Powerful
Patea lo más fuerte que puede.|Kicks as hard as possible.
Le cuesta apuntar: cubre el centro y espera sus errores.|Struggles to aim: cover the center and wait for mistakes.
Preciso|Precise
Busca siempre las esquinas.|Always goes for the corners.
No patea fuerte: colócate y estírate a tiempo.|Doesn't kick hard: get in position and dive in time.
Especialista en efecto|Curve specialist
La pelota se le dobla en el aire.|The ball bends in the air.
No te lances al primer rumbo del balón: va a cambiar.|Don't dive at the ball's first direction: it will change.
Arquero que anticipa|Keeper who anticipates
Se la juega a un lado antes de que patees.|Gambles on one side before you kick.
Cambia de lado o amaga: si adivina mal, llega tarde.|Change sides or fake: a wrong guess means arriving late.
Arquero que espera|Keeper who waits
Aguanta de pie hasta el último momento.|Stays standing until the last moment.
No pica con los amagos: busca el rincón, lejos de su alcance.|Doesn't fall for fakes: go for the corner, out of reach.
Contragolpeador|Counterattacker
Ataja y dispara enseguida.|Saves and shoots right away.
Vuelve rápido a tu sitio después de patear.|Get back to your spot quickly after you kick.
Muro|Wall
Sale a achicar y casi no suelta un balón.|Comes out to close you down and hardly ever drops a ball.
Pégale fuerte y arriba, o con efecto para rodearlo.|Hit it hard and high, or curve it around.
No tiene puntos débiles.|Has no weak points.
Recuerda tus tiros: varía el lado, la altura y el efecto.|Remembers your shots: vary the side, height and curve.
Principiantes|Beginners
principiantes|beginners
Semiprofesional|Semi-pro
Profesional|Professional
Élite|Elite
Muy fácil|Very easy
Media|Medium
Exigente|Demanding
Muy difícil|Very hard
Extrema|Extreme
Victoria repetida|Repeat win
Torneo ganado|Tournament won
Subes de nivel|Level up
Eso no es un código de Keeper Rush. Cópialo entero, desde «KR».|That isn't a Keeper Rush code. Copy all of it, starting from "KR".
El código está incompleto o dañado. Cópialo otra vez entero.|The code is incomplete or damaged. Copy all of it again.
Este navegador es muy antiguo para leer la copia. Actualízalo.|This browser is too old to read the backup. Please update it.
Ahora tienes: carrera de §: § y §, § monedas, §.|You now have: §'s career (§ and §), § coins, §.
Ahora tienes: sin carrera, § monedas, §.|You now have: no career, § coins, §.
La copia tiene: carrera de §: § y §, § monedas, §. Reemplaza todo lo que hay ahora.|The backup has: §'s career (§ and §), § coins, §. It replaces everything you have now.
La copia tiene: sin carrera, § monedas, §. Reemplaza todo lo que hay ahora.|The backup has: no career, § coins, §. It replaces everything you have now.
¤ torneo ganado|§ tournament won
¤ torneos ganados|§ tournaments won
¤ victoria|§ win
¤ victorias|§ wins
¤ compra|§ purchase
¤ compras|§ purchases
Todavía no hay nada que guardar.|There's nothing to save yet.
Código copiado. Pégalo en tus notas o envíatelo.|Code copied. Paste it in your notes or send it to yourself.
Selecciona el código del recuadro y cópialo.|Select the code in the box and copy it.
Sí, reemplazar|Yes, replace
El navegador no tiene espacio para guardar la copia. No se cambió nada.|The browser has no room to store the backup. Nothing was changed.
No se pudo grabar la jugada en este navegador.|This browser couldn't record the play.
Tu jugada|Your play
Cerrar|Close
Compartir|Share
Guardar video|Save video
Guardar foto|Save photo
No se pudo compartir. Guarda el archivo y envíalo desde tu galería.|Couldn't share. Save the file and send it from your gallery.
Mando conectado|Gamepad connected
Mando desconectado|Gamepad disconnected
Últimos segundos|Last seconds
El próximo gol decide|Next goal wins
Un gol para ganar|One goal to win
§, a un gol|§, one goal away
§, portero, §, valoración §|§, goalkeeper, §, rating §
Carta de §|§'s card
Portero, §. §|Goalkeeper, §. §
Portero, §|Goalkeeper, §
Portero|Goalkeeper
Valoración §|Rating §
Valoración §: pesan sobre todo reflejos, estirada, posicionamiento y manejo.|Rating §: reflexes, diving, positioning and handling matter most.
Cuánto tarda en ver y reaccionar a un tiro|How long it takes to see and react to a shot
Cuánto llega al lanzarse|How far a dive reaches
Posicionamiento|Positioning
Cuánto arco cubre bien parado|How much goal is covered when well placed
Manejo|Handling
Qué tan fuerte puede ser un tiro para retenerlo|How hard a shot can be and still be held
Saques|Kicking
Fuerza, puntería y efecto al patear|Power, aim and curve when kicking
Qué tan rápido se mueve por el área|How fast the keeper moves around the area
Especial|Special
Rara|Rare
Común|Common
Épica|Epic
Legendaria|Legendary
POR|GK
Colombia|Colombia
Alemania|Germany
Noruega|Norway
Japón|Japan
Tailandia|Thailand
Chequia|Czechia
Italia|Italy
Perú|Peru
España|Spain
Reto §|Challenge: §
Retos|Challenges
Campeonato|Championship
¡Palo!|Off the post!
Atajó §|§ saved it
No se pudo cargar al arquero. Revisa la conexión e inténtalo otra vez.|Couldn't load the keeper. Check your connection and try again.
Gol de oro: el próximo gana|Golden goal: next one wins
Evento, meta §|Event, goal §
Duelo|Duel
La mejor jugada: § de §|Best play: § by §
gol|goal
atajada|save
El gol del campeonato|The championship goal
Repetición del gol|Goal replay
Repetición de la atajada|Save replay
Grabando tu jugada|Recording your play
¡Golazo!|What a goal!
¡Atajadón!|What a save!
Cámara: §|Camera: §
¡Final ganada!|Final won!
¡A la final!|To the final!
§ gana la final|§ wins the final
§ pasa a la final|§ reaches the final
Gol tuyo|Your goal
Gol de §|Goal by §
Tu tiro|Your shot
¡Último tiro!|Last shot!
Prepárate para atajar|Get ready to save
Tu remate va en camino|Your shot is on its way
¡Ataja!|Save it!
Saque|Kick-off
Balón suelto|Loose ball
§, partido § de §|§, match § of §
Se te desvió: mejora la precisión|It went astray: improve your accuracy
Alto: muy fuerte para pegarle tan abajo|Too high: too hard for hitting it so low
Alto: le pegaste muy abajo|Too high: you hit it too low
#toast>Alto|Too high
Se lo llevó el viento|The wind took it
Se fue por el efecto|The curve took it wide
Afuera: le faltó curva|Wide: not enough curve
Afuera: apuntaste muy abierto|Wide: you aimed too far out
¡Con el pie!|With the foot!
¡De puños!|Punched away!
¡Con el cuerpo!|With the body!
¡Desvío!|Deflected!
Lo desvió §|§ deflected it
Este navegador no tiene WebGL2. Actualiza el sistema o usa Safari 15+ o Chrome.|This browser has no WebGL2. Update your system or use Safari 15+ or Chrome.
No se pudieron cargar los modelos: §|Couldn't load the models: §
Tiro recibido|Shot faced
Tiros recibidos|Shots faced
Gol recibido|Goal conceded
Goles recibidos|Goals conceded
De atajadas|Save rate
Más fuerte detenido|Hardest saved
Atajadas en una|Saves in one
En § tiros: §|In § shots: §
tira bajo|shoots low
tira arriba|shoots high
busca los palos|goes for the posts
prefiere tu izquierda|prefers your left
prefiere tu derecha|prefers your right
dispara enseguida|shoots right away
cambia de lado y de altura|varies side and height
Agresivo|Aggressive
Busca marcar rápido y arriesga.|Wants to score fast and takes risks.
Tira enseguida y queda adelantado: ataja y responde al momento, a su espalda.|Shoots right away and stays far out: save and answer at once, behind them.
Coloca cada tiro junto a un palo.|Places every shot next to a post.
Va a los postes y casi nunca al centro. Pégale fuerte: los tiros veloces le ganan.|Goes for the posts and almost never the center. Hit it hard: fast shots beat this keeper.
Defensivo|Defensive
Primero ataja. Después espera su oportunidad.|Saves first. Then waits for a chance.
Ataca si te ve descolocado: vuelve al centro. Aguanta hasta tarde, así que busca los palos.|Attacks when you're out of position: get back to the center. Holds until late, so go for the posts.
Impredecible|Unpredictable
Cambia de lado, de altura y de fuerza.|Changes side, height and power.
No intentes adivinarlo: espera a ver el balón. Se precipita más que los demás.|Don't try to guess: wait until you see the ball. Rushes more than the others.
Especialista en tiros bajos|Low-shot specialist
Todo a ras de césped.|Everything along the grass.
Casi todo viene a ras: estírate pronto a los lados. A él, tírale arriba.|Almost everything comes in low: dive early to the sides. Shoot high against this one.
Especialista en tiros altos|High-shot specialist
Siempre arriba.|Always high.
Salta: casi todo viene por arriba. A él, tírale raso.|Jump: almost everything comes in high. Shoot low against this one.
Reacción|Reaction
Sin puntos débiles|No weak points
Volea seca y arriba|Crisp, high volleys
El disparo más fuerte del torneo|The hardest shot in the tournament
Siempre junto al palo|Always next to the post
Ataja y contraataca al instante|Saves and counterattacks instantly
La pelota se le dobla a ras del suelo|Bends the ball along the ground
Comba y velocidad|Curve and speed
El campeón vigente|The reigning champion
Huele el tiro antes de que salga|Smells the shot before it leaves
Se estira y ya está al otro lado|One stretch and already on the other side
Cada tiro, al milímetro|Every shot, to the millimetre
Un muro con muchos partidos encima|A wall with many matches behind him
Si arranca, no hay quien lo frene|Once he charges, nobody stops him
Curvas suaves que engañan a cualquiera|Soft curves that fool anyone
No se le escapa ningún detalle|Never misses a detail
Sol de frente: sombras largas hacia ti|Sun in your eyes: long shadows towards you
Noche: se juega con los focos|Night: playing under the lights
Viento: apunta un poco en contra|Wind: aim slightly against it
Lluvia: el balón corre más y bota menos|Rain: the ball runs faster and bounces less
Tormenta: balón rápido y viento cruzado|Storm: fast ball and crosswind
alcance de estirada|dive reach
agilidad acrobática|acrobatic agility
alcance con una mano|one-handed reach
velocidad de reacción|reaction speed
Balón por el aire y lejos de ti|Ball in the air and far from you
Balón al centro, a la altura de la cabeza|Central ball at head height
Balón al costado, a una mano de distancia|Ball to the side, one hand away
Disparo cercano o desviado|Close or deflected shot
¡Vuelo total!|Full flight!
¡Escorpión!|Scorpion!
¡Mano salvadora!|Saving hand!
¡Qué reflejos!|What reflexes!
Sin proveedor de anuncios|No ad provider
Buscando un anuncio…|Looking for an ad…
No hay anuncios disponibles ahora|No ads available right now
Anuncio en curso|Ad playing
No se pudo conectar con los anuncios|Couldn't connect to the ads
Mejor arquero|Best keeper
Guante de Oro|Golden Glove
Más atajadas|Most saves
El Muro|The Wall
Mejor efectividad|Best save rate
La Diana|The Bullseye
Jugador revelación|Breakthrough player
Estrella Naciente|Rising Star
Rendir más que tus cinco rivales, con § de efectividad y ganar 6 de cada 10 partidos|Outperform your five rivals with a § save rate and win 6 out of 10 matches
Atajar más que tus rivales juntos y al menos § por partido|Make more saves than all your rivals together and at least § per match
El porcentaje más alto, desde § y con § tiros recibidos|The highest percentage, from § and with § shots faced
Ganar la copa la primera vez que la juegas, sin perder ningún partido|Win the cup the first time you play it without losing a match
El mejor rendimiento entre quienes llegan a semifinales, con § de efectividad|The best performance among the semi-finalists, with a § save rate
Sumar más atajadas que nadie y al menos § por partido|Make more saves than anyone and at least § per match
Llegar más lejos entre los arqueros que empezaron por debajo de la media, desde semifinales|Go furthest among the keepers who started below average, from the semi-finals on
¤ atajada en §|§ save in §
¤ atajadas en §|§ saves in §
§, § de § tiros|§, § of § shots
Cinco de cinco en su primera copa|Five out of five in a first cup
Te ganó un partido|Beat you in one match
Te ganó § partidos|Beat you in § matches
¤ partido ganado desde abajo|§ match won as an underdog
¤ partidos ganados desde abajo|§ matches won as an underdog
Promesa|Prospect
Todos empiezan aquí. Tu nombre todavía se aprende.|Everyone starts here. People are still learning your name.
Titular|Starter
El arco ya es tuyo.|The goal is yours now.
Figura|Key player
Los rivales preguntan cómo patearte.|Rivals ask how to shoot against you.
Estrella|Star
La gente va a la cancha por ti.|People go to the ground to see you.
Ídolo|Idol
Tu camiseta se ve en cada esquina.|Your shirt is on every corner.
Referente mundial|World icon
Los demás arqueros te estudian.|Other keepers study you.
Leyenda del fútbol|Football legend
Tu nombre queda para siempre.|Your name lives forever.
Victorias en torneos|Tournament wins
Campeonatos|Championships
Rendimiento en los partidos|Match performance
Premios individuales|Individual awards
Primera victoria|First win
Gana un partido de Carrera o Torneo|Win a Career or Tournament match
Gana § partidos sin recibir goles|Win § matches without conceding
Imbatible|Unbeatable
Haz § atajadas seguidas|Make § saves in a row
Cien atajadas|A hundred saves
Suma § atajadas|Make § saves
Manos de acero|Hands of steel
Detén un tiro de § km/h|Save a § km/h shot
Sangre fría|Cold blood
Gana un partido con gol de oro|Win a match with a golden goal
Premiado|Award winner
Gana tu primer premio individual|Win your first individual award
Gala completa|Full gala
Gana los cuatro premios de una competición|Win all four awards in one competition
Rey del cuadro|King of the bracket
Gana un torneo en difícil|Win a tournament on hard
Gana doce copas de la carrera|Win twelve career cups
Carrera perfecta|Perfect career
Gana las veinte copas de la carrera|Win all twenty career cups
Leyenda viva|Living legend
Llega a la última etapa de reputación|Reach the last reputation stage
Placa de los Ocho|Plate of the Eight
Copa de los Ocho|Cup of the Eight
Templo de los Ocho|Temple of the Eight
Torneo de los Ocho|Tournament of the Eight
Torneo en §|§ tournament
Carrera, §|Career, §
Modo Torneo, ocho arqueros|Tournament mode, eight keepers
Gana los § partidos de § en la Carrera|Win all § matches of the § in Career mode
Gana el modo Torneo en dificultad §|Win Tournament mode on § difficulty
Perfil|Profile
Trofeos|Trophies
Premios|Awards
Logros|Achievements
Logro|Achievement
Logros: §|Achievements: §
Logro: §|Achievement: §
Temporadas|Seasons
Todavía no has ganado ningún campeonato. El primero está a cinco partidos en la Carrera.|You haven't won a championship yet. The first one is five matches away in Career mode.
Una temporada es una copa de la Carrera o un Torneo jugados hasta el final. Aquí quedará cada una, con tus números y tus premios.|A season is a Career cup or a Tournament played to the end. Each one will be kept here, with your numbers and awards.
Antes del museo|Before the museum
Nivel §, media §|Level §, average §
Todavía sin carrera|No career yet
Reputación|Reputation
Reputación: §, § puntos. Ver el perfil|Reputation: §, § points. See profile
Tu perfil. Reputación: §, § puntos|Your profile. Reputation: §, § points
Faltan § para §|§ to go until §
Llegaste a lo más alto|You reached the very top
Partidos|Matches
Ganados|Won
La reputación sube con victorias, títulos, buenos partidos y premios de la Carrera y el Torneo. Una derrota resta un poco. Los duelos rápidos y repetir una copa ya ganada no suman.|Reputation grows with wins, titles, good matches and awards in Career and Tournament. A defeat takes a little away. Quick duels and replaying a cup you already won don't count.
¤ de ¤|§ of §
¤ premio|§ award
¤ premios|§ awards
¤ título|§ title
¤ títulos|§ titles
¤ temporada|§ season
¤ temporadas|§ seasons
§: por ganar|§: not won yet
Por ganar|Not won yet
En la Carrera: §.|In Career: §.
En el Torneo: §.|In Tournament: §.
Ganado|Won
Con|With
Veces|Times
§, la última el §|§, last on §
Campeón con §. §|Champion with §. §
Subcampeón con §. §|Runner-up with §. §
Semifinalista con §. §|Semi-finalist with §. §
Cuartos de final con §. §|Quarter-finals with §. §
§ de § ganados, goles §|§ of § won, goals §
§ de § ganados|§ of § won
Sin datos de atajadas|No save data
sin cambios|no change
Ahora eres §|You are now §
Te llevas los cuatro premios. Reputación|You take all four awards. Reputation
Te llevas §. Reputación|You take §. Reputation
Esta vez no hubo premio para ti. Reputación|No award for you this time. Reputation
Desierto|Not awarded
Nadie cumplió los requisitos|Nobody met the requirements
Tú: §|You: §
Gana § para desbloquearlo|Win the § to unlock it
¿Borrar carrera y trofeos?|Delete career and trophies?
Crea tu arquero, gana veinte torneos y llega a la Copa de Leyendas.|Create your keeper, win twenty tournaments and reach the Legends Cup.
§, partido § de § contra §.|§, match § of § vs. §.
§, partido § de §: §.|§, match § of §: §.
Partido a medias, §|Match in progress, §
Te espera la final|The final awaits
Siguiente partido|Next match
vs. §|vs. §
Crea tu arquero|Create your keeper
Entrar al modo carrera|Enter career mode
Nivel §|Level §
Media § de 100. Tienes § por gastar.|Average § out of 100. You have § to spend.
Media § de 100. Gana partidos para conseguir puntos.|Average § out of 100. Win matches to earn points.
§ de § torneos ganados.|§ of § tournaments won.
¤ trofeo en la vitrina.|§ trophy in the cabinet.
¤ trofeos en la vitrina.|§ trophies in the cabinet.
Tu primer trofeo está a cinco partidos.|Your first trophy is five matches away.
Reputación: §, §. Trofeos, premios, logros y temporadas.|Reputation: §, §. Trophies, awards, achievements and seasons.
¤ partido ganado, § perdido.|§ match won, § lost.
¤ partido ganado, § perdidos.|§ match won, § lost.
¤ partidos ganados, § perdido.|§ matches won, § lost.
¤ partidos ganados, § perdidos.|§ matches won, § lost.
Solo cambia el aspecto. Conservas atributos y progreso.|Only the look changes. You keep your attributes and progress.
Continuar torneo|Continue tournament
Mejorar arquero|Upgrade keeper
Vitrina|Trophies
punto disponible|point available
puntos disponibles|points available
Al máximo|Maxed out
Cuesta § punto|Costs § point
Cuesta § puntos|Costs § points
Cuesta §, queda §|Costs §, § left
Cuesta §, quedan §|Costs §, § left
Faltan puntos|Need points
ganado|won
disponible|available
bloqueado|locked
Gana § para abrirlo|Win the § to open it
Trofeo ganado. Repites el partido §|Trophy won. Replaying match §
Trofeo ganado. Puedes repetirlo|Trophy won. You can play it again
Partido § de §|Match § of §
Partido §|Match §
partido §|match §
Superado|Beaten
Sigue §|Resume §
Dificultad: §|Difficulty: §
Tu nivel. Gana el primero en § goles.|Your level. First to § goals wins.
Torneo ya ganado: cada victoria da § punto.|Tournament already won: each win gives § point.
Ir al partido §|Go to match §
Continuar §|Continue §
Jugar la final|Play the final
Mejorar (§)|Upgrade (§)
Victorias|Wins
Derrotas|Defeats
#hiL>V|W
#hiL>D|L
Todavía no has jugado ningún partido de la carrera.|You haven't played any career matches yet.
punto de mejora|upgrade point
puntos de mejora|upgrade points
Perdiste la final|You lost the final
Este resultado ya estaba guardado.|This result was already saved.
Conservas tus atributos, tus puntos y tu lugar en el torneo. Tienes § por gastar.|You keep your attributes, points and place in the tournament. You have § to spend.
Conservas tus atributos, tus puntos y tu lugar en el torneo. §|You keep your attributes, points and place in the tournament. §
Siguiente|Next
Mejorar jugador|Upgrade player
Reintentar|Try again
§ gana §|§ wins the §
Final: § contra §|Final: § vs. §
Se desbloquea|You unlock the
Ya tenías este trofeo en la vitrina|You already had this trophy in the cabinet
Ganaste los veinte torneos.|You won all twenty tournaments.
Eres una leyenda|You are a legend
Seguir|Continue
Mi colección|My collection
Mis cartas|My cards
Tu carrera|Your career
Disponible|Available
Comprado|Owned
Gratis|Free
Equipado|Equipped
No te alcanzan las monedas|You don't have enough coins
Ya lo tienes|You already have it
El precio cambió. Revísalo y confirma otra vez|The price changed. Check it and confirm again
No se pudo guardar en este navegador. No se cobró nada|Couldn't save in this browser. Nothing was charged
Todavía no lo tienes|You don't have it yet
No hay productos con estos filtros.|No items match these filters.
No se pudo cargar el modelo. Revisa la conexión.|Couldn't load the model. Check your connection.
Tu arquero de la carrera. La carta sube cuando mejoras sus atributos.|Your career keeper. The card goes up when you upgrade attributes.
Ver en grande|View full size
Ampliar|Enlarge
Comprar|Buy
Equipar|Equip
Quitar|Remove
§, ya lo tienes|§, already owned
No se pudo hacer|Couldn't do it
Equipada. Su +20 % se suma al de las demás|Equipped. Its +20% adds to the others
Vuelven las atajadas originales|Back to the original saves
Equipado. Lo verás en tu próximo partido|Equipped. You'll see it in your next match
Vuelve el diseño original|Back to the original design
¿Comprar §?|Buy §?
Cuesta|Costs
. Te quedarán §.|. You'll have § left.
Ya tienes § de § piezas: su parte está descontada.|You already have § of § pieces: their share is deducted.
Cancelar|Cancel
No se pudo comprar|Couldn't buy it
§: comprada y equipada|§: bought and equipped
§ ya es tuyo|§ is now yours
Te faltan § monedas|You need § more coins
Cómo ganar monedas|How to earn coins
Ganar un partido|Win a match
Ganar un torneo|Win a tournament
Cumplir un reto diario|Complete a daily challenge
Entrar cada día, hasta|Log in every day, up to
Metas del evento semanal, hasta|Weekly event goals, up to
Ver un anuncio completo, si quieres|Watch a full ad, if you want
Todo se puede conseguir jugando.|Everything can be earned by playing.
Entendido|Got it
Copa del Barrio|Street Cup
Copa de Hojalata|Tin Cup
Torneo de la Plaza|Town Square Tournament
Farol de Bronce|Bronze Lantern
Liga del Parque|Park League
Hoja de Cobre|Copper Leaf
Copa Primer Silbato|First Whistle Cup
Silbato de Bronce|Bronze Whistle
Copa Municipal|City Cup
Escudo de Plata|Silver Shield
Trofeo del Puerto|Harbor Trophy
Ancla de Plata|Silver Anchor
Liga del Valle|Valley League
Espiga de Plata|Silver Wheat
Copa de las Dos Orillas|Two Shores Cup
Puente de Plata|Silver Bridge
Copa Regional|Regional Cup
Corona Regional|Regional Crown
Torneo de la Montaña|Mountain Tournament
Cumbre de Plata|Silver Summit
Liga del Norte|Northern League
Aurora de Plata|Silver Aurora
Copa Capital|Capital Cup
Torre de Oro|Golden Tower
Primera Nacional|National First Division
Copa Nacional|National Cup
Copa Continental|Continental Cup
Esfera Continental|Continental Sphere
Supercopa|Super Cup
Supercopa de Oro|Golden Super Cup
Copa de Naciones|Nations Cup
Globo de Oro|Golden Globe
Liga de Campeones|Champions League
Orejas de Oro|Golden Ears
Copa Intercontinental|Intercontinental Cup
Alas de Oro|Golden Wings
Mundial de Arqueros|Keepers' World Cup
Copa del Mundo|World Cup
Copa de Leyendas|Legends Cup
Corona Eterna|Eternal Crown
Tachuela|Tack
Zapatón|Big Boot
Dudas|Doubts
Rosquita|Donut
El Vecino|Neighbor
Pelusa|Fluff
Trompo|Spinner
Apuro|Hurry
Ladrillo|Brick
Adivino|Guesser
Cañita|Little Cane
Farol|Lantern
Puntero|Pointer
Brinco|Hop
Guardián|Guardian
Rayo|Lightning
Caracol|Snail
Olfato|Good Nose
Bombardero|Bomber
Maestro|Maestro
Regla|Ruler
Portón|Big Gate
Liebre|Hare
Péndulo|Pendulum
Martillo|Hammer
Marea|Tide
Arpón|Harpoon
Remolino|Whirlpool
Vigía|Lookout
Capitán|Captain
Zorro|Fox
Roca|Rock
Chispa|Spark
Relojero|Watchmaker
Ancla|Anchor
Tiralíneas|Liner
Trueno|Thunder
Búmeran|Boomerang
Mago|Wizard
Flecha|Arrow
Compás|Compass
Sereno|Watchman
Toro|Bull
Serpentina|Streamer
Alud|Avalanche
Oso|Bear
Gamuza|Chamois
Niebla|Fog
Centinela|Sentinel
Hielo|Ice
Láser|Laser
Ventisca|Blizzard
Corona|Crown
Oráculo|Oracle
Sacacorchos|Corkscrew
Cirujano|Surgeon
Cañón|Cannon
Estatua|Statue
Vendaval|Gale
Ariete|Ram
Cerrojo|Deadbolt
Pincel|Paintbrush
Coloso|Colossus
Relámpago|Thunderbolt
Káiser|Kaiser
Misil|Missile
Profeta|Prophet
Témpano|Ice Floe
Francotirador|Sniper
Hechicero|Sorcerer
Fortaleza|Fortress
Cometa|Comet
Órbita|Orbit
Volcán|Volcano
Sombra|Shadow
Diamante|Diamond
Granito|Granite
Vértigo|Vertigo
Pantera|Panther
Paciencia|Patience
Meteoro|Meteor
Presagio|Omen
Escuadra|Set Square
Glaciar|Glacier
Emperador|Emperor
Huracán|Hurricane
Espiral|Spiral
Bastión|Bastion
Dinamita|Dynamite
Vidente|Seer
Infinito|Infinite
Pulso|Pulse
Montaña|Mountain
Leyenda|Legend
Paquetes|Bundles
Balones|Balls
Guantes|Gloves
Uniformes|Kits
Diseños de controles|Control designs
Guayos|Boots
Accesorios|Accessories
Celebraciones|Celebrations
Marcos|Frames
Estadios|Stadiums
Cabeza|Head
Brazos|Arms
Piernas|Legs
Compresión|Compression
Balón original|Original ball
El balón con el que empezó todo. Es tuyo desde el primer día.|The ball that started it all. Yours from day one.
Tiento 1950|Laced 1950
Dieciocho tiras de cuero curtido, cosidas a mano y cerradas con cordón.|Eighteen strips of tanned leather, hand-stitched and laced shut.
Fibra de carbono, costuras en zigzag y un rayo en relieve en cada panel.|Carbon fiber, zigzag seams and a raised lightning bolt on every panel.
Placas facetadas de hielo con escarcha en las juntas.|Faceted ice plates with frost in the joints.
Roca volcánica porosa partida por grietas que alumbran.|Porous volcanic rock split by glowing cracks.
Nebulosa|Nebula
Paneles en espiral pulidos con una galaxia dentro.|Polished spiral panels with a galaxy inside.
Balón de Oro|Golden Ball
Hexágonos de oro martillado y pentágonos de marfil con corona.|Hammered gold hexagons and ivory pentagons with a crown.
Cinco anillos inclinados cruzan los paneles, cada uno con su planeta.|Five tilted rings cross the panels, each with its own planet.
Treinta y dos paneles clásicos con ribete rojo cosido en cada unión.|Thirty-two classic panels with red trim stitched along every seam.
Mosaico|Mosaic
Cientos de teselas en tres tonos, con junta clara.|Hundreds of tiles in three shades, with light grout.
Trenza|Braid
Cintas anchas entretejidas: una por encima, la siguiente por debajo.|Wide woven ribbons: one over, the next one under.
Mareas|Tides
Olas azules con cresta de espuma que dan la vuelta entera.|Blue foam-crested waves that go all the way around.
Manchas en roseta sobre pelaje arena.|Rosette spots on sandy fur.
Prisma|Prism
Ciento ochenta triángulos, claros y oscuros, unidos por un hilo violeta.|A hundred and eighty light and dark triangles joined by a violet thread.
Pantallas con círculos concéntricos y barrido en paneles opuestos.|Screens with concentric circles and a sweep on opposite panels.
Estelas curvas que se cierran sobre un núcleo encendido.|Curved trails closing in on a burning core.
Cuarzo|Quartz
Cristales alargados de tonos claros, engastados en plomo oscuro.|Long crystals in light tones, set in dark lead.
Clásico 32|Classic 32
Treinta y dos paneles de cuero mate, cosidos como manda la tradición.|Thirty-two matte leather panels, stitched the traditional way.
Potrero|Sandlot
Crema y verde, gastado de tanto rebotar, con el pespunte a la vista.|Cream and green, worn from all that bouncing, with visible stitching.
Playa|Beach
Gajos anchos de colores, una ola que da la vuelta y salpicaduras de arena.|Wide colored segments, a wave all around and splashes of sand.
Alas|Wings
Seis paneles curvos que se abren como alas, soldados sin hilo.|Six curved panels that open like wings, bonded without thread.
Brisa|Breeze
Paneles en S con ranuras largas para que vuele derecho.|S-shaped panels with long grooves to fly straight.
Sala|Futsal
Rombos de fieltro y costura abierta, como los de bote bajo.|Felt diamonds and open seams, like low-bounce balls.
Nevada|Snowfall
De invierno: amarillo vivo para no perderlo en la nieve.|A winter ball: bright yellow so you don't lose it in the snow.
Tricolor|Tricolor
Estrellas de cinta en tres colores, una en cada cruce de paneles.|Ribbon stars in three colors, one at every panel crossing.
Nocturno|Nocturne
Oscuro y satinado, con filos que se leen bajo los focos.|Dark and satin, with edges that show under the lights.
Gran Copa|Grand Cup
El de las finales: medallones azules con sol dorado y costura de oro.|The one for finals: blue medallions with a golden sun and gold stitching.
Curtidor|Tanner
Cuero marrón, dedos acolchados y palma de goma con puntos.|Brown leather, padded fingers and a dotted rubber palm.
Voltio|Volt
Galones de goma en cada dedo y un rayo en relieve en el dorso.|Rubber chevrons on every finger and a raised bolt on the back.
Cristales de hielo tallados sobre los nudillos y látex blanco.|Carved ice crystals over the knuckles and white latex.
Placas de roca sobre malla encendida. Palma de látex naranja.|Rock plates over glowing mesh. Orange latex palm.
Órbitas de goma brillante y vivos que recorren los dedos.|Shiny rubber orbits and piping that runs along the fingers.
Corona Real|Royal Crown
Dorso acolchado en rombos, falanges doradas y corona de metal.|Diamond-quilted back, golden finger plates and a metal crown.
Duna|Dune
Curvas de nivel en marrón sobre arena y nudilleras de cuero.|Brown contour lines on sand and leather knuckle guards.
Bandas rojas quebradas sobre blanco y un latido en relieve.|Broken red bands on white and a raised heartbeat.
Selva|Jungle
Hojas de monte superpuestas, talladas sobre el dorso.|Overlapping forest leaves carved on the back.
Franjas curvas azul profundo que rompen en espuma.|Deep blue curved stripes breaking into foam.
Óxido|Rust
Bloques de cobre y grafito sobre chapa con pátina.|Copper and graphite blocks on weathered metal.
Ondas turquesa y violeta que alumbran como una aurora.|Turquoise and violet waves that glow like an aurora.
Circuito|Circuit
Pistas encendidas que llegan a un nodo en cada nudillo.|Glowing tracks leading to a node on each knuckle.
Facetas triangulares de siete colores, algunas en relieve.|Triangular facets in seven colors, some of them raised.
Titanio|Titanium
Placas de metal gris unidas con costuras negras.|Gray metal plates joined with black seams.
Un disco oscuro tapa el sol y deja ver su aro de luz.|A dark disc covers the sun and shows its ring of light.
Láminas de puño que siguen los nudillos y palma blanca de corte negativo.|Punch panels that follow the knuckles and a white negative-cut palm.
Felino|Feline
Rayas de tigre, garras en cada dedo y una huella en la palma.|Tiger stripes, claws on every finger and a paw print on the palm.
Aletas de goma curvas, como las de un alerón, sobre malla blanca.|Curved rubber fins, like a spoiler, over white mesh.
Un muro de ladrillos en relieve, doble cierre y palma de rollo.|A raised brick wall, double closure and a roll-finger palm.
Flechas de silicona, puño de punto sin velcro y palma de dos colores.|Silicone arrows, a strapless knit cuff and a two-color palm.
Acorazado|Battleship
Panal de caucho sobre cordura de camuflaje. Palma de tacos.|Rubber honeycomb on camouflage fabric. Studded palm.
Pliegues de papel con aristas vivas y puntas rosadas.|Paper folds with sharp edges and pink tips.
Telaraña|Spiderweb
Una red en relieve teje el dorso; la palma agarra en hexágonos.|A raised web covers the back; the palm grips in hexagons.
Dragón|Dragon
Escamas montadas unas sobre otras, con yemas doradas.|Overlapping scales with golden fingertips.
Samurái|Samurai
Láminas lacadas unidas con seda, blasón de oro y sol en la palma.|Lacquered plates tied with silk, a golden crest and a sun on the palm.
Uniforme original|Original kit
El uniforme propio de cada arquero. Siempre disponible.|Each keeper's own kit. Always available.
Tradición|Tradition
Lana acanalada, franja al pecho y hombreras acolchadas.|Ribbed wool, a chest stripe and padded shoulders.
Descargas amarillas que cruzan el carbono de lado a lado.|Yellow discharges crossing the carbon from side to side.
Astillas de hielo que suben desde la cintura.|Ice shards rising from the waist.
La roca se agrieta y deja ver la lava.|The rock cracks and shows the lava.
Una nebulosa con estrellas y un planeta con anillos en el pecho.|A nebula with stars and a ringed planet on the chest.
Gala Real|Royal Gala
Brocado con hilo de oro, tapeta granate y botones dorados.|Gold-thread brocade, a maroon placket and golden buttons.
Cebra|Zebra
Franjas verticales que se ensanchan, se parten y se juntan.|Vertical stripes that widen, split and merge.
Arena|Sand
Bloques desplazados en arena y carbón.|Offset blocks in sand and charcoal.
Monzón|Monsoon
Diagonal azul y blanca con la lluvia cayendo en el corte.|A blue and white diagonal with rain falling along the cut.
Galones que bajan del pecho a la cintura, cada vez más gruesos.|Chevrons running from chest to waist, thicker and thicker.
Hombros en pico, cuello contrastante y confeti geométrico.|Pointed shoulders, a contrast collar and geometric confetti.
Triángulo central y costados de otro color.|A central triangle and sides in another color.
Arlequín|Harlequin
Rombos grandes en granate, rosa y crema con filete dorado.|Large diamonds in maroon, pink and cream with gold trim.
Degradado frío cruzado por ondas de luz.|A cold gradient crossed by waves of light.
Cobre|Copper
Chapas de cobre pulido sobre verde oscuro.|Polished copper plates on dark green.
Eclipse solar|Solar eclipse
Un arco de fuego naranja sobre un cielo casi negro.|An arc of orange fire over an almost black sky.
Vieja Escuela|Old School
Cuero negro con franjas crema, siete pasadas de cordón y tacos cónicos.|Black leather with cream stripes, seven rows of laces and conical studs.
Cuchilla de Hielo|Ice Blade
Empeine tallado en facetas, cuello corto y tacos mixtos.|Faceted upper, short collar and mixed studs.
Pisada de Lava|Lava Step
Bota alta sin cordones con tacos de hoja encendidos.|Laceless high boot with glowing blade studs.
Gravedad Cero|Zero Gravity
Media integrada, piel de nebulosa y suela que brilla.|Built-in sock, nebula skin and a glowing sole.
Laurel|Laurel
Piel blanca con laureles, talón y suela de oro.|White leather with laurels, golden heel and sole.
Vértice|Vertex
Horma afilada y doble franja lateral que termina en punta.|A sharp shape and a double side stripe that ends in a point.
Bloques coral y crema, ligeros y con cordón fino.|Coral and cream blocks, light and with thin laces.
Cítrico|Citrus
Lima neón sin cordones, con una trama de puntos que oscurece el talón.|Laceless neon lime with a dot pattern that darkens the heel.
Sin cordones. Estelas diagonales y talón fucsia.|Laceless. Diagonal trails and a fuchsia heel.
Curvas de nivel verdes en relieve, de la punta al talón.|Raised green contour lines from toe to heel.
Un patrón escalonado que se deshace desde el talón.|A stepped pattern that breaks apart from the heel.
Bandas que recorren todo el largo y se juntan en la punta.|Bands that run the full length and meet at the toe.
Fénix|Phoenix
Plumas angulares rojas y naranjas que se abren hacia atrás.|Angular red and orange feathers that fan out backwards.
Obsidiana|Obsidian
Negro con paneles gris brillante, como cristal volcánico.|Black with shiny gray panels, like volcanic glass.
Cromo|Chrome
Chapas plateadas de espejo y suela azul.|Silver mirror plates and a blue sole.
Cuero acolchado, lengüeta plegada con flecos y seis tacos de aluminio.|Padded leather, a folded fringed tongue and six aluminum studs.
Barrio|Neighborhood
Gamuza con puntera en T, dos galones y multitaco de caucho.|Suede with a T-toe, two chevrons and rubber turf studs.
Trópico|Tropic
Hojas y flores estampadas sobre blanco, con tacos amarillos.|Printed leaves and flowers on white, with yellow studs.
Telar|Loom
Tejida de una pieza, con grecas de colores y media alta.|One-piece knit with colorful patterns and a high sock.
Plumaje en la capellada y alas de goma en el talón.|Plumage on the upper and rubber wings on the heel.
Colmena|Beehive
Celdas de resina color miel y tacos hexagonales.|Honey-colored resin cells and hexagonal studs.
Zarpa|Claw
Nervios de goma en el empeine y tacos triangulares.|Rubber ribs on the instep and triangular studs.
Exojaula|Exocage
Botín de malla sujeto por tirantes que suben de la suela.|A mesh bootie held by straps rising from the sole.
Víbora|Viper
Escamas talladas con el zigzag de la víbora en el lomo.|Carved scales with the viper's zigzag along the top.
Caña alta, correa de cierre, talón blindado y puntera reforzada.|High ankle, closing strap, armored heel and reinforced toe.
Cinta de Guerrero|Warrior Headband
Cinta de felpa anudada atrás, con las puntas al viento.|Terry headband tied at the back, with the ends in the wind.
Brazalete de Capitán|Captain's Armband
Banda elástica con la C bordada.|Elastic band with an embroidered C.
Braga Térmica|Neck Warmer
Cuello de lana con pliegues para las noches frías.|A pleated wool collar for cold nights.
Rodilleras Panal|Honeycomb Knee Pads
Almohadillas en panal que se doblan con la pierna.|Honeycomb pads that bend with the leg.
Gorra del Arco|Goalie Cap
Seis paneles, visera curva y corona bordada, como los de antes.|Six panels, a curved peak and an embroidered crown, like the old days.
Casco Acolchado|Padded Helmet
Bloques de espuma y barbuquejo. Solo por estilo: no protege más.|Foam blocks and a chin strap. Just for style: no extra protection.
Gomas Finas|Thin Hairbands
Tres gomas de colores con puntos de silicona que no resbalan.|Three colored bands with silicone dots that don't slip.
Visera Abierta|Open Visor
Sombra para los ojos y el pelo al aire.|Shade for the eyes and hair in the open.
Orejera Polar|Fleece Ear Warmer
Felpa estrecha en la frente y ancha sobre las orejas.|Fleece, narrow on the forehead and wide over the ears.
Pañoleta|Bandana
Estampado de cachemir y nudo atrás, con las puntas sueltas.|Paisley print with a knot at the back and loose ends.
Gorro de Lana|Wool Beanie
Tejido de ochos, vuelta doble y un pompón enorme.|Cable knit, double fold and a huge pom-pom.
Gafas Deportivas|Sports Goggles
Aro envolvente y lente de espejo, sujetas con correa.|Wraparound frame and mirror lens, held by a strap.
Máscara de Carbono|Carbon Mask
Protector facial moldeado, con el visor ribeteado en rojo.|Molded face guard with red trim around the visor.
Brazalete de Laurel|Laurel Armband
Tejido azul con laureles de oro y tres estrellas bordadas.|Blue fabric with golden laurels and three embroidered stars.
Pulsómetro|Heart Monitor
Banda elástica con pantalla: tu pulso, a la vista de todos.|Elastic band with a screen: your pulse, for all to see.
Pulseras Trenzadas|Braided Bracelets
Cinco cordones de la suerte, repartidos en los dos brazos.|Five lucky cords, shared between both arms.
Muñequeras de Felpa|Terry Wristbands
Felpa doble con franjas y una estrella bordada.|Double terry with stripes and an embroidered star.
Vendaje|Wrist Wrap
Venda en espiral sujeta con esparadrapo celeste.|A spiral bandage held with light blue tape.
Mangas de Compresión|Compression Sleeves
Del codo a la muñeca, con galones de silicona en relieve.|From elbow to wrist, with raised silicone chevrons.
Coderas Blindadas|Armored Elbow Pads
Láminas articuladas que se doblan con el codo.|Jointed plates that bend with the elbow.
Bufanda de Hincha|Fan Scarf
Vuelta al cuello y dos puntas con flecos sobre el pecho.|Wrapped around the neck with two fringed ends on the chest.
Medias de Aros|Hooped Socks
Aros anchos y puño doblado, como en los cromos antiguos.|Wide hoops and a folded cuff, like on old stickers.
Medias de Rombos|Argyle Socks
Argyle de tres colores cruzado por un hilo crema.|Three-color argyle crossed by a cream thread.
Calentadores|Leg Warmers
Lana gruesa arrugada sobre la media.|Thick wool scrunched over the sock.
Canilleras Vistas|Outer Shin Guards
Escudo moldeado con nervios, por fuera de la media.|A molded ribbed shield, worn outside the sock.
Muslera Cruzada|Crossed Thigh Wrap
Neopreno en el muslo derecho con cinta elástica en cruz.|Neoprene on the right thigh with a crossed elastic strap.
Camisa de Compresión Negra|Black Compression Shirt
Cuello alto y manga larga, ceñida por debajo de la camiseta.|High neck and long sleeves, tight under the jersey.
Licra Negra|Black Tights
Pantalón de compresión bajo el short, con panel en la rodilla.|Compression tights under the shorts, with a knee panel.
Mangas Deportivas Negras|Black Sports Sleeves
Del bíceps a la muñeca, con franja de malla y puño de silicona.|From biceps to wrist, with a mesh stripe and silicone cuff.
Latido|Heartbeat
Dos golpes al corazón y una mano al cielo.|Two taps on the heart and a hand to the sky.
Brazos cruzados y un no rotundo con la cabeza.|Crossed arms and a firm shake of the head.
Reverencia|Bow
Un paso atrás y una inclinación para la tribuna.|One step back and a bow to the stands.
Erupción|Eruption
Se agacha, tiembla y explota hacia arriba.|Crouches, shakes and bursts upwards.
Salto con un giro completo y aterrizaje en aspa.|A full-spin jump and a star landing.
Bailecito|Little Dance
Hombros, manos y cadera al ritmo de la tribuna.|Shoulders, hands and hips to the rhythm of the stands.
A callar|Hush
Un dedo en los labios y la mano en la oreja: no se oye a nadie.|A finger to the lips and a hand to the ear: not a sound to be heard.
Aquí mando yo|My Turf
Los dos índices al piso y la mirada abajo: esta cancha tiene dueño.|Both fingers to the ground, eyes down: this pitch has an owner.
Ni me inmuto|Unfazed
Da un paso al frente, se cruza de brazos y se queda mirando a la tribuna.|Steps forward, folds the arms and stares down the stands.
Escarcha|Frost
Copos y astillas alrededor del balón al atajar.|Flakes and shards around the ball when you save.
Llamarada|Blaze
Lenguas de fuego que se abren en círculo.|Tongues of fire opening in a circle.
Alto Voltaje|High Voltage
Descargas y chispas en cada atajada.|Discharges and sparks on every save.
Polvo Estelar|Stardust
Estrellas y planetas diminutos.|Tiny stars and planets.
Lluvia de Oro|Gold Rain
Monedas y serpentinas doradas.|Golden coins and streamers.
Originales|Originals
Todas las de siempre: con las manos, de pie, de puños y en estirada. Son tuyas.|All the usual ones: with the hands, standing, punching and diving. They're yours.
Vuelo Total|Full Flight
En plancha, de los guantes a las puntas. Sale al tirarte a un balón por el aire y lejos de ti.|Fully stretched, from gloves to toes. Happens when you dive for a ball in the air and far from you.
Escorpión|Scorpion
Taconazo por encima de la espalda. Sale con tiros al centro, a la altura de la cabeza.|A back-heel over your back. Happens with central shots at head height.
Mano Salvadora|Saving Hand
Una zancada y un solo brazo hasta el final. Sale si el balón pasa al costado, lejos de las dos manos.|One stride and one arm at full stretch. Happens when the ball passes to the side, out of reach of both hands.
Reflejos Extremos|Extreme Reflexes
Salta en aspa y tapa el ángulo de golpe. Sale ante disparos muy rápidos, cercanos o desviados.|A star jump that suddenly closes the angle. Happens with very fast, close or deflected shots.
Marco Volcánico|Volcanic Frame
Rocas partidas sobre un borde de lava.|Split rocks over a lava edge.
Marco Glacial|Glacial Frame
Una corona de carámbanos.|A crown of icicles.
Marco Orbital|Orbital Frame
Neones, estrellas y un planeta en órbita.|Neon, stars and an orbiting planet.
Marco Real|Royal Frame
Oro, perlas y una corona con gemas.|Gold, pearls and a jeweled crown.
Los botones de siempre, limpios y claros. Son tuyos.|The usual buttons, clean and clear. They're yours.
Espectral|Spectral
Fuego fantasma que flota alrededor de un aro translúcido.|Ghost fire floating around a translucent ring.
Cristales tallados, carámbanos y escarcha que avanza al tocar.|Carved crystals, icicles and frost that spreads when you tap.
Lava Magma|Magma Lava
Basalto partido: las grietas se encienden con cada toque.|Split basalt: the cracks light up with every tap.
Tormenta Eléctrica|Electric Storm
Marcos angulosos con relámpagos que saltan de las esquinas.|Angular frames with lightning leaping from the corners.
Oro|Gold
Escudo coronado, laureles en relieve y un brillo que lo recorre.|A crowned shield, raised laurels and a shine that runs across it.
Bahía Glaciar|Glacier Bay
Arco de hielo, cabañas de madera y montañas nevadas.|An ice arch, wooden cabins and snowy mountains.
Cráter|Crater
Volcanes activos, basalto y ríos de lava.|Active volcanoes, basalt and rivers of lava.
Palacio Real|Royal Palace
Columnatas, estandartes y una cúpula dorada.|Colonnades, banners and a golden dome.
Puerto Caribe|Caribbean Harbor
Cancha de playa frente al mar, con veleros, faro y casas de colores.|A beach pitch by the sea, with sailboats, a lighthouse and colorful houses.
La Catedral|The Cathedral
Cancha de barrio entre casas de ladrillo, árboles y la torre de la iglesia.|A neighborhood pitch among brick houses, trees and the church tower.
Arena Nova|Nova Arena
El único con tribunas llenas: dos pisos, anillo de luz, pantallas y la ciudad de noche.|The only one with full stands: two tiers, a ring of light, screens and the city at night.
Estación Orbital|Orbital Station
Una plataforma entre planetas y asteroides.|A platform among planets and asteroids.
Leyenda de Barrio|Street Legend
Cuero, lana y corazón: el equipo de los pioneros.|Leather, wool and heart: the pioneers' gear.
Carbono, rayos y chispas.|Carbon, lightning and sparks.
Nada pasa por una pared de hielo.|Nothing gets past a wall of ice.
Lava Infernal|Infernal Lava
Todo lo que arde, de los guantes a los tacos.|Everything that burns, from gloves to studs.
Una galaxia entera para defender el arco.|A whole galaxy to defend the goal.
La colección de la corona, con oro de verdad en los detalles.|The crown's collection, with real gold in the details.
Tiro más fuerte: §|Hardest shot: §
Desvío habitual en un tiro fuerte: §|Usual error on a hard shot: §
Curva máxima: §|Maximum curve: §
Tiempo con el balón: §|Time with the ball: §
Carrera: § m/s|Run: § m/s
Estirada: § m/s|Dive: § m/s
Distingues el tiro a los §|You read the shot in §
Agarre: §|Grip: §
De pie cubres § a cada lado|Standing, you cover § on each side
Cansancio por esfuerzo: §|Fatigue from effort: §
Al fondo|Far side
Al frente|Near side
Contra|Counter
de ¤|of §
Atajadas y patadas|Saves and kicks
Carrera larga|Long run-up
La patada de siempre: coge impulso desde atrás y acompaña el golpe con todo el cuerpo. Es tuya.|The usual kick: builds up speed from behind and follows through with the whole body. It's yours.
Paso firme|Steady step
Espera junto al balón, da un paso y le pega. Para penaltis y balones en el suelo. Solo cambia el gesto.|Waits by the ball, takes one step and strikes. For penalties and balls on the ground. Only the motion changes.
Salto y remate|Leap and strike
Llega de un salto junto al balón y remata con la pierna suelta. Para penaltis y balones en el suelo. Solo cambia el gesto.|Leaps in beside the ball and strikes with a loose leg. For penalties and balls on the ground. Only the motion changes.
Zurdazo|Left-foot strike
Llega trotando, clava el pie derecho y le pega con la zurda. Te vuelve zurdo también en la volea. Solo cambia el gesto.|Jogs in, plants the right foot and strikes with the left. Makes you left-footed on volleys too. Only the motion changes.
Con pausa|Slow walk-up
Camina despacio hacia el balón, arma la pierna atrás y remata cruzado. Para penaltis y balones en el suelo. Solo cambia el gesto.|Walks slowly up to the ball, draws the leg back and strikes across it. For penalties and balls on the ground. Only the motion changes.
Zurda a la carrera|Running left-footer
Arranca de parado, alarga la zancada y fusila con la zurda. Te vuelve zurdo también en la volea. Solo cambia el gesto.|Takes off from a standstill, lengthens the stride and blasts it with the left. Makes you left-footed on volleys too. Only the motion changes.
Derechazo|Right-foot strike
Dos pasos en diagonal, clava el pie izquierdo y suelta la derecha. Para penaltis y balones en el suelo. Solo cambia el gesto.|Two diagonal steps, plants the left foot and lets fly with the right. For penalties and balls on the ground. Only the motion changes.
Golpe seco|Snap shot
Espera de frente, da dos pasos y remata con un latigazo de la pierna. Para penaltis y balones en el suelo. Solo cambia el gesto.|Waits square on, takes two steps and whips the leg through. For penalties and balls on the ground. Only the motion changes.
Equipada. Así le pegarás al balón en el suelo|Equipped. This is how you'll strike a ball on the ground
Vuelve la patada original|Back to the original kick
Penaltis|Penalties
Tanda de penaltis|Penalty shootout
Tanda de penaltis: §|Penalty shootout: §
Cinco tiros por lado y, si hay empate, muerte súbita. Tú pateas y tú atajas.|Five kicks each and, if tied, sudden death. You shoot and you save.
Cinco tiros por lado y, si hay empate, muerte súbita. Mejor racha: ¤ tandas.|Five kicks each and, if tied, sudden death. Best streak: § shootouts.
Pateas:|You shoot:
arrastra desde el balón y elige dónde pegarle. Cuanto más fuerte, menos puntería.|drag from the ball and choose where to hit it. The harder the shot, the less accurate.
Atajas:|You save:
muévete por la línea y lánzate a un lado. Mira hacia dónde gira el cuerpo, y no dejes un lado libre.|move along the line and dive to a side. Watch which way the body turns, and don't leave a side open.
Rival:|Opponent:
. Ganaste|. You won
. Mejor racha:|. Best streak:
. Ganar da|. Winning gives
¤ monedas|§ coins
Tu primer penalti: arrastra desde el balón|Your first penalty: drag from the ball
Tu penalti|Your penalty
Ataja su penalti|Save the penalty
Muerte súbita|Sudden death
Súbita|Sudden
Siguen iguales: muerte súbita|Still level: sudden death
Gol del rival|Opponent scores
Te lo atajó|Saved by the keeper
¡Lo atajaste!|You saved it!
¡Al palo!|Off the post!
Se te desvió: tan fuerte es difícil apuntar|Off target: hard to aim at that power
¡Ganaste la tanda!|You won the shootout!
Tanda normal|Regular kicks
Penaltis atajados|Penalties saved
Tandas ganadas|Shootouts won
Otra tanda|Another shootout
¤ tiros|§ kicks
¤ tiro|§ kick
`;
