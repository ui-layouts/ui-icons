import webpack = require('webpack');
import path = require('node:path');
webpack({
  mode: 'production',
  entry: path.join(__dirname, 'collection-select.mjs'),
  output: {
    path: path.resolve(__dirname, '../../vendor'),
    filename: 'collection-select.js',
    library: { name: 'AtlasCollection', type: 'var' }
  }
}, (error, stats) => {
  if (error || !stats || stats.hasErrors()) {
    console.error(error || stats?.toString({ all: false, errors: true }));
    process.exitCode = 1;
  }
});
