// Rutas relativas a index.html. Agrega archivos en assets/music/ y activa los que quieras.
window.ManoleteMusic = {
  autoplay: true,
  volume: 0.32,  // Entre 0 y 1
  shuffle: false,
  tracks: [
    { title: 'Navidad colombiana', src: 'assets/music/navidad-colombiana-original.wav', enabled: true },
    { title: 'Mi próxima canción', src: 'assets/music/mi-cancion.mp3', enabled: false }
  ]
};
