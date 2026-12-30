import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'Ahead of the Wire',
      shortName: 'Ahead of the Wire',
      description: 'Recruit grifters on a night train. Set up plays and make the nut by the fourth town.',
      bar: '#162849',
      paper: '#fff6e1',
    }),
  ],
})
