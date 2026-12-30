import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'Ahead of the Wire',
      shortName: 'Ahead of the Wire',
      description: 'Run a crew of grifters aboard an 1885 Mississippi steamboat. Make the nut by New Orleans.',
      bar: '#162849',
      paper: '#fff6e1',
    }),
  ],
})
