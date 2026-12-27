import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'Underwrite',
      shortName: 'Underwrite',
      description: 'A card counts only while another stands behind it.',
      bar: '#56602a',
      paper: '#faf9f5',
    }),
  ],
})
