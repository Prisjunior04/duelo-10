// Productos de la tienda. Los precios están en precios.js; los modelos, texturas y miniaturas salen de blender/tienda/.
import { PRECIOS } from './precios.js';
/** categoría: [clave, nombre] en el orden de la columna */
export const CATEGORIAS = [['pack', 'Paquetes'], ['balon', 'Balones'], ['guante', 'Guantes'], ['kit', 'Uniformes'], ['mandos', 'Diseños de controles'], ['bota', 'Guayos'], ['acc', 'Accesorios'], ['fest', 'Celebraciones'], ['efecto', 'Efectos'], ['tarjeta', 'Tarjetas'], ['estadio', 'Estadios']];
export const RAREZAS = ['Común', 'Rara', 'Épica', 'Legendaria'];
/** [id, nombre, rareza, descripción, extra] */
const L = [
  ['balon_original', 'Balón original', 0, 'El balón con el que empezó todo. Es tuyo desde el primer día.', { gratis: true }],
  ['balon_retro', 'Tiento 1950', 0, 'Dieciocho tiras de cuero curtido, cosidas a mano y cerradas con cordón.'],
  ['balon_rayo', 'Relámpago', 1, 'Fibra de carbono, costuras en zigzag y un rayo en relieve en cada panel.'],
  ['balon_hielo', 'Témpano', 1, 'Placas facetadas de hielo con escarcha en las juntas.'],
  ['balon_lava', 'Magma', 2, 'Roca volcánica porosa partida por grietas que alumbran.'],
  ['balon_galaxia', 'Nebulosa', 2, 'Paneles en espiral pulidos con una galaxia dentro.'],
  ['balon_oro', 'Balón de Oro', 3, 'Hexágonos de oro martillado y pentágonos de marfil con corona.'],
  ['guante_clasico', 'Curtidor', 0, 'Cuero marrón, dedos acolchados y palma de goma con puntos.'],
  ['guante_voltio', 'Voltio', 1, 'Galones de goma en cada dedo y un rayo en relieve en el dorso.'],
  ['guante_glaciar', 'Glaciar', 1, 'Cristales de hielo tallados sobre los nudillos y látex blanco.'],
  ['guante_magma', 'Magma', 2, 'Placas de roca sobre malla encendida. Palma de látex naranja.'],
  ['guante_cosmos', 'Cosmos', 2, 'Órbitas de goma brillante y vivos que recorren los dedos.'],
  ['guante_real', 'Corona Real', 3, 'Dorso acolchado en rombos, falanges doradas y corona de metal.'],
  ['kit_original', 'Uniforme original', 0, 'El uniforme propio de cada arquero. Siempre disponible.', { gratis: true }],
  ['kit_clasico', 'Tradición', 0, 'Lana acanalada, franja al pecho y hombreras acolchadas.'],
  ['kit_voltio', 'Tormenta', 1, 'Descargas amarillas que cruzan el carbono de lado a lado.'],
  ['kit_glaciar', 'Glaciar', 1, 'Astillas de hielo que suben desde la cintura.'],
  ['kit_magma', 'Magma', 2, 'La roca se agrieta y deja ver la lava.'],
  ['kit_cosmos', 'Cosmos', 2, 'Una nebulosa con estrellas y un planeta con anillos en el pecho.'],
  ['kit_real', 'Gala Real', 3, 'Brocado con hilo de oro, tapeta granate y botones dorados.'],
  ['bota_retro', 'Vieja Escuela', 0, 'Cuero negro con franjas crema, siete pasadas de cordón y tacos cónicos.'],
  ['bota_hielo', 'Cuchilla de Hielo', 1, 'Empeine tallado en facetas, cuello corto y tacos mixtos.'],
  ['bota_lava', 'Pisada de Lava', 2, 'Bota alta sin cordones con tacos de hoja encendidos.'],
  ['bota_cosmos', 'Gravedad Cero', 2, 'Media integrada, piel de nebulosa y suela que brilla.'],
  ['bota_real', 'Laurel', 3, 'Piel blanca con laureles, talón y suela de oro.'],
  ['acc_cinta', 'Cinta de Guerrero', 0, 'Cinta de felpa anudada atrás, con las puntas al viento.', { sitio: 'cabeza' }],
  ['acc_capitan', 'Brazalete de Capitán', 0, 'Banda elástica con la C bordada.', { sitio: 'brazo' }],
  ['acc_braga', 'Braga Térmica', 0, 'Cuello de lana con pliegues para las noches frías.', { sitio: 'cuello' }],
  ['acc_rodilleras', 'Rodilleras Panal', 1, 'Almohadillas en panal que se doblan con la pierna.', { sitio: 'piernas' }],
  ['acc_gorra', 'Gorra del Arco', 1, 'Seis paneles, visera curva y corona bordada, como los de antes.', { sitio: 'cabeza' }],
  ['acc_casco', 'Casco Acolchado', 2, 'Bloques de espuma y barbuquejo. Solo por estilo: no protege más.', { sitio: 'cabeza' }],
  ['fest_latido', 'Latido', 0, 'Dos golpes al corazón y una mano al cielo.'],
  ['fest_muralla', 'Muralla', 1, 'Brazos cruzados y un no rotundo con la cabeza.'],
  ['fest_reverencia', 'Reverencia', 1, 'Un paso atrás y una inclinación para la tribuna.'],
  ['fest_erupcion', 'Erupción', 2, 'Se agacha, tiembla y explota hacia arriba.'],
  ['fest_orbita', 'Órbita', 3, 'Salto con un giro completo y aterrizaje en aspa.'],
  ['efecto_escarcha', 'Escarcha', 1, 'Copos y astillas alrededor del balón al atajar.'],
  ['efecto_llamas', 'Llamarada', 1, 'Lenguas de fuego que se abren en círculo.'],
  ['efecto_voltaje', 'Alto Voltaje', 2, 'Descargas y chispas en cada atajada.'],
  ['efecto_estelar', 'Polvo Estelar', 2, 'Estrellas y planetas diminutos.'],
  ['efecto_oro', 'Lluvia de Oro', 3, 'Monedas y serpentinas doradas.'],
  ['tarjeta_lava', 'Marco Volcánico', 1, 'Rocas partidas sobre un borde de lava.'],
  ['tarjeta_hielo', 'Marco Glacial', 1, 'Una corona de carámbanos.'],
  ['tarjeta_cosmos', 'Marco Orbital', 2, 'Neones, estrellas y un planeta en órbita.'],
  ['tarjeta_real', 'Marco Real', 3, 'Oro, perlas y una corona con gemas.'],
  ['mandos_original', 'Originales', 0, 'Los botones de siempre, limpios y claros. Son tuyos.', { gratis: true }],
  ['mandos_espectral', 'Espectral', 1, 'Fuego fantasma que flota alrededor de un aro translúcido.'],
  ['mandos_hielo', 'Hielo', 1, 'Cristales tallados, carámbanos y escarcha que avanza al tocar.'],
  ['mandos_lava', 'Lava Magma', 2, 'Basalto partido: las grietas se encienden con cada toque.'],
  ['mandos_tormenta', 'Tormenta Eléctrica', 2, 'Marcos angulosos con relámpagos que saltan de las esquinas.'],
  ['mandos_oro', 'Oro', 3, 'Escudo coronado, laureles en relieve y un brillo que lo recorre.'],
  ['estadio_glaciar', 'Bahía Glaciar', 2, 'Arcos de hielo, cristales y montañas nevadas.'],
  ['estadio_volcan', 'Cráter', 2, 'Volcanes activos, basalto y charcos de lava.'],
  ['estadio_palacio', 'Palacio Real', 2, 'Columnatas, estandartes y una cúpula dorada.'],
  ['estadio_orbital', 'Estación Orbital', 3, 'Una plataforma entre planetas y asteroides.'],
  ['pack_leyenda', 'Leyenda de Barrio', 1, 'Cuero, lana y corazón: el equipo de los pioneros.', { piezas: ['kit_clasico', 'guante_clasico', 'bota_retro', 'balon_retro', 'fest_latido'] }],
  ['pack_tormenta', 'Tormenta Eléctrica', 1, 'Carbono, rayos y chispas.', { piezas: ['kit_voltio', 'guante_voltio', 'balon_rayo', 'efecto_voltaje', 'acc_capitan'] }],
  ['pack_hielo', 'Frozen Wall', 2, 'Nada pasa por una pared de hielo.', { piezas: ['kit_glaciar', 'guante_glaciar', 'bota_hielo', 'balon_hielo', 'efecto_escarcha', 'tarjeta_hielo'] }],
  ['pack_lava', 'Lava Infernal', 2, 'Todo lo que arde, de los guantes a los tacos.', { piezas: ['kit_magma', 'guante_magma', 'bota_lava', 'balon_lava', 'efecto_llamas', 'tarjeta_lava'] }],
  ['pack_cosmos', 'Cosmic Keeper', 3, 'Una galaxia entera para defender el arco.', { piezas: ['kit_cosmos', 'guante_cosmos', 'bota_cosmos', 'balon_galaxia', 'efecto_estelar', 'tarjeta_cosmos'] }],
  ['pack_real', 'Royal Gold', 3, 'La colección de la corona, con oro de verdad en los detalles.', { piezas: ['kit_real', 'guante_real', 'bota_real', 'balon_oro', 'efecto_oro', 'tarjeta_real'] }]
];
/** { id, cat, nombre, rareza 0..3, desc, precio, mini, sitio, gratis?, piezas? } · `sitio`: hueco que ocupa al equiparlo */
export const PRODUCTOS = L.map(([id, nombre, rareza, desc, x = {}]) => { const cat = id.split('_')[0]; return { id, cat, clave: id.slice(cat.length + 1), nombre, rareza, desc, precio: x.gratis ? 0 : PRECIOS[id], mini: `assets/tienda/mini/${id}.webp`, sitio: cat === 'pack' ? null : x.sitio || cat, ...x }; });
const IX = new Map(PRODUCTOS.map(p => [p.id, p]));
export const producto = id => IX.get(id) || null;
export const SITIOS = [...new Set(PRODUCTOS.map(p => p.sitio).filter(Boolean))];
