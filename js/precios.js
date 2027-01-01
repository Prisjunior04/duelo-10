// Economía de la tienda. TODOS los precios y las recompensas se cambian aquí y en ningún otro sitio. Son monedas del juego: no se compran con dinero.
/** true: toda la tienda está abierta y se equipa sin pagar. false: vuelven los precios de abajo; cada uno conserva sus monedas y solo lo que compró de verdad */
export const GRATIS = { todo: true };
/** lo que se gana */
export const PREMIOS = { victoria: 50, campeonato: 250, reto: 60, anuncio: 100 };
/** regalos: el tutorial (una vez), la entrada de cada día según los días seguidos y las tres metas del evento de la semana */
export const REGALOS = { tutorial: 200, dia1: 20, dia2: 30, dia3: 40, dia4: 50, dia5: 60, dia6: 80, dia7: 150, evento1: 80, evento2: 120, evento3: 200 };
/** lo que cuesta cada producto (de 150 a 3000) */
export const PRECIOS = {
  // accesorios
  acc_cinta: 150, acc_capitan: 200, acc_braga: 220, acc_rodilleras: 280, acc_gorra: 320, acc_casco: 400,
  acc_banda: 150, acc_pulseras: 150, acc_munequeras: 180, acc_vendas: 180, acc_visera: 200, acc_orejera: 200, acc_aros: 220, acc_rombos: 240, acc_calentadores: 240, acc_laurel: 260, acc_muslera: 260, acc_mangas: 280, acc_deportivas: 280, acc_licra: 300, acc_camiseta: 320, acc_bufanda: 280, acc_panuelo: 300, acc_sensor: 300, acc_gafas: 320, acc_gorro: 340, acc_coderas: 360, acc_espinilleras: 380, acc_mascara: 400,
  // atajadas especiales
  atajada_vuelo: 3000, atajada_escorpion: 3000, atajada_mano: 3000, atajada_reflejos: 3000,
  // patadas con el balón en el suelo
  patada_corta: 900, patada_firme: 900, patada_salto: 900, patada_zurda: 900, patada_pausa: 900, patada_zancada: 900, patada_derecha: 900,
  // tarjetas de jugador
  tarjeta_lava: 350, tarjeta_hielo: 350, tarjeta_cosmos: 450, tarjeta_real: 600,
  // celebraciones
  fest_latido: 300, fest_muralla: 350, fest_reverencia: 450, fest_erupcion: 550, fest_orbita: 700, fest_baile: 600, fest_silencio: 600, fest_aqui: 600, fest_calma: 600,
  // efectos de atajada
  efecto_escarcha: 450, efecto_llamas: 500, efecto_voltaje: 550, efecto_estelar: 650, efecto_oro: 750,
  // guayos
  bota_retro: 450, bota_hielo: 600, bota_lava: 700, bota_cosmos: 750, bota_real: 900,
  bota_vertice: 450, bota_coral: 500, bota_citrico: 500, bota_vapor: 600, bota_atlas: 600, bota_pixel: 650, bota_turbo: 700, bota_fenix: 800, bota_obsidiana: 800, bota_cromo: 850,
  bota_maestro: 450, bota_barrio: 450, bota_tropico: 500, bota_telar: 600, bota_halcon: 650, bota_colmena: 650, bota_zarpa: 750, bota_jaula: 800, bota_serpiente: 800, bota_titan: 900,
  // guantes
  guante_clasico: 450, guante_voltio: 600, guante_glaciar: 700, guante_magma: 750, guante_cosmos: 800, guante_real: 950,
  guante_duna: 450, guante_pulso: 500, guante_selva: 500, guante_marea: 600, guante_oxido: 650, guante_boreal: 700, guante_circuito: 750, guante_prisma: 800, guante_titanio: 850, guante_eclipse: 950,
  guante_centinela: 450, guante_felino: 500, guante_vendaval: 500, guante_bastion: 600, guante_flash: 650, guante_acorazado: 650, guante_origami: 700, guante_telarana: 800, guante_dragon: 850, guante_samurai: 950,
  // balones
  balon_retro: 400, balon_rayo: 550, balon_hielo: 650, balon_lava: 700, balon_galaxia: 800, balon_oro: 1000,
  balon_orbita: 400, balon_ribetes: 450, balon_mosaico: 500, balon_trenza: 550, balon_mareas: 600, balon_jaguar: 600, balon_prisma: 650, balon_radar: 750, balon_cometa: 800, balon_cuarzo: 850,
  balon_clasico: 400, balon_potrero: 400, balon_playa: 450, balon_alas: 550, balon_brisa: 550, balon_sala: 600, balon_nevada: 600, balon_tricolor: 650, balon_nocturno: 800, balon_copa: 950,
  // uniformes
  kit_clasico: 500, kit_voltio: 650, kit_glaciar: 750, kit_magma: 800, kit_cosmos: 850, kit_real: 1100,
  kit_cebra: 500, kit_arena: 550, kit_monzon: 600, kit_vector: 650, kit_retro90: 700, kit_delta: 700, kit_arlequin: 750, kit_aurora: 800, kit_cobre: 850, kit_eclipse: 1000,
  // diseños de controles
  mandos_espectral: 600, mandos_hielo: 700, mandos_lava: 800, mandos_tormenta: 900, mandos_oro: 500,
  // estadios
  estadio_glaciar: 1200, estadio_volcan: 1300, estadio_palacio: 1500, estadio_puerto: 1400, estadio_catedral: 1600, estadio_nova: 1800, estadio_orbital: 1800,
  // paquetes: precio completo. Si ya tienes piezas, se descuenta su parte
  pack_leyenda: 1600, pack_tormenta: 1900, pack_hielo: 2400, pack_lava: 2600, pack_cosmos: 2900, pack_real: 3000
};
