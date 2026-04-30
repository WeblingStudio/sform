import babel from '@rollup/plugin-babel'
import resolve from '@rollup/plugin-node-resolve'

export default {
  input: 'src/index.ts',
  output: [
    { file: 'dist/index.mjs', format: 'esm' },
    { file: 'dist/index.cjs', format: 'cjs' }
  ],
  external: ['react', 'react-dom'],
  plugins: [
    resolve({ extensions: ['.ts', '.tsx'] }),
    babel({
      babelHelpers: 'bundled',
      extensions: ['.ts', '.tsx'],
      presets: ['@babel/preset-typescript', '@babel/preset-react']
    })
  ]
};