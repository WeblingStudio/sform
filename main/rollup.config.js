import babel from '@rollup/plugin-babel'
import resolve from '@rollup/plugin-node-resolve'
import dts from 'rollup-plugin-dts'

const external = ['react', 'react-dom', 'react/jsx-runtime']

export default [
  {
    input: 'src/index.ts',
    output: [
      { file: 'dist/index.mjs', format: 'esm' },
      { file: 'dist/index.cjs', format: 'cjs' }
    ],
    external,
    plugins: [
      resolve({ extensions: ['.ts', '.tsx'] }),
      babel({
        babelHelpers: 'bundled',
        extensions: ['.ts', '.tsx'],
        presets: ['@babel/preset-typescript', ['@babel/preset-react', { runtime: 'automatic' }]]
      })
    ]
  },
  {
    input: 'src/index.ts',
    output: [
      { file: 'dist/index.d.ts', format: 'esm' },
      { file: 'dist/index.d.mts', format: 'esm' }
    ],
    external,
    plugins: [dts({ tsconfig: './tsconfig.declarations.json' })]
  }
];