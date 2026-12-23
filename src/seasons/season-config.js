/* Cambia active a null para volver al diseño habitual. */
window.ManoleteSeasons = {
  mode: 'manual', // manual | auto (Colombia) | off
  active: 'diciembre',
  themes: {
    diciembre: {
      banner: [
        { title: 'Diciembre sabe a Manolete', src: 'assets/banner-navidad/19.mp3' },
        { title: "Vamos pa' Manolete", src: 'assets/banner-navidad/08.mp3' }
      ],
      name: 'Diciembre sabe a Manolete',
      palette: {
        ink: '#100f0c', yellow: '#ffbf24', gold: '#f5d287',
        pine: '#103f32', berry: '#b9162c', paper: '#fffbf1'
      },
      start: '12-01', end: '01-06',
      effects: {
        garland:true, lights:true, snow:true, ornaments:true, tree:true, holly:true,
        sparkles:true, sleigh:true, fireworks:true, countdown:true, transitions:true,
        cart:true, confetti:true, music:true, youtube:true
      },
      snowIntensity: 64, lightSeconds: 4.8, particles: 26, sleighSeconds: 68,
      slides: [
        { title: 'Diciembre sabe a', accent: 'Manolete', description: 'Esta Navidad nos encontramos en Piedecuesta. Elige tus favoritos para compartir en familia.' },
        { src: 'img/hero_section/manolete-fondo-hamburguesa.webp', title: 'Una noche de', accent: 'hamburguesas', description: 'Después de la novena, cada quien elige su hamburguesa. Las papas van al centro.' },
        { title: 'Perros para', accent: 'la novena', description: 'Queso, tocineta y tus salsas favoritas para cerrar la noche con amigos.' },
        { title: 'Papas locas', accent: 'en familia', description: 'Papas doradas y complementos para compartir mientras suenan los villancicos.' },
        { title: 'Una picada', accent: 'para brindar', description: 'Reúne a los tuyos alrededor de una picada y despide el año en Manolete.' }
      ],
      messages: {
        bag: '¡Felices fiestas! ¿Ya elegiste algo para compartir?',
        review: '¡Feliz Navidad! Revisa los detalles antes de enviar tu pedido por WhatsApp.'
      },
      album: { label: 'Escucha Diciembre sabe a Manolete en YouTube', video: 'HrhGC0KtjpE' }
    }
  }
};
