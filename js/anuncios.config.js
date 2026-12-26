// Anuncios recompensados. Con `proveedor: null` el juego no carga nada de terceros y la tienda dice que no hay anuncios.
export default {
  proveedor: null,          // null | 'h5games' (Google H5 Games Ads, Ad Placement API)
  cliente: '',              // tu identificador de editor, 'ca-pub-0000000000000000'
  prueba: false,            // true: anuncios de prueba de Google mientras integras; en producción, false
  // Público: el juego puede llegar a menores, así que por defecto se pide el trato más protector. Cámbialo solo con asesoría sobre COPPA y RGPD.
  infantil: true,           // etiqueta de contenido dirigido a niños
  menorConsentimiento: true,          // usuarios por debajo de la edad de consentimiento
  personalizados: false,    // sin anuncios personalizados
  frecuencia: '60s'
};
