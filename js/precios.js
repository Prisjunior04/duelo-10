// Economía de la tienda. TODOS los precios y las recompensas se cambian aquí y en ningún otro sitio. Son monedas del juego: no se compran con dinero.
/** lo que se gana */
export const PREMIOS = { victoria: 50, campeonato: 250, anuncio: 100 };
/** lo que cuesta cada producto (de 150 a 3000) */
export const PRECIOS = {
  // accesorios
  acc_cinta: 150, acc_capitan: 200, acc_braga: 220, acc_rodilleras: 280, acc_gorra: 320, acc_casco: 400,
  // tarjetas de jugador
  tarjeta_lava: 350, tarjeta_hielo: 350, tarjeta_cosmos: 450, tarjeta_real: 600,
  // celebraciones
  fest_latido: 300, fest_muralla: 350, fest_reverencia: 450, fest_erupcion: 550, fest_orbita: 700,
  // efectos de atajada
  efecto_escarcha: 450, efecto_llamas: 500, efecto_voltaje: 550, efecto_estelar: 650, efecto_oro: 750,
  // guayos
  bota_retro: 450, bota_hielo: 600, bota_lava: 700, bota_cosmos: 750, bota_real: 900,
  // guantes
  guante_clasico: 450, guante_voltio: 600, guante_glaciar: 700, guante_magma: 750, guante_cosmos: 800, guante_real: 950,
  // balones
  balon_retro: 400, balon_rayo: 550, balon_hielo: 650, balon_lava: 700, balon_galaxia: 800, balon_oro: 1000,
  // uniformes
  kit_clasico: 500, kit_voltio: 650, kit_glaciar: 750, kit_magma: 800, kit_cosmos: 850, kit_real: 1100,
  // diseños de controles
  mandos_espectral: 600, mandos_hielo: 700, mandos_lava: 800, mandos_tormenta: 900, mandos_oro: 1200,
  // estadios
  estadio_glaciar: 1200, estadio_volcan: 1300, estadio_palacio: 1500, estadio_orbital: 1800,
  // paquetes: precio completo. Si ya tienes piezas, se descuenta su parte
  pack_leyenda: 1600, pack_tormenta: 1900, pack_hielo: 2400, pack_lava: 2600, pack_cosmos: 2900, pack_real: 3000
};
