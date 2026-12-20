require('esbuild').buildSync({
  entryPoints:['src/checkout/checkout.jsx'],
  outfile:'src/checkout/checkout.bundle.js',
  bundle:true,minify:true,format:'iife',
  define:{'process.env.NODE_ENV':JSON.stringify('production')}
});
