import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'The Fourth Bell',
      shortName: 'Fourth Bell',
      description: 'Pair thieves and decoys to work the fair before the last bell.',
      bar: '#162849',
      paper: '#fff6e1',
    }),
  ],
})
