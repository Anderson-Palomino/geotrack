/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg:       '#1a1f1e',
        bg2:      '#1f2624',
        bg3:      '#242c2a',
        surface:  '#2a3330',
        card:     '#2f3b38',
        border:   '#3a4f48',
        border2:  '#4a6b60',
        em:       '#2d8c6e',
        em2:      '#3aaa85',
        em3:      '#4ecba0',
        gold:     '#c9a84c',
        gold2:    '#e8c46a',
        tx:       '#ddeee8',
        tx2:      '#8db5a8',
        tx3:      '#4d7068',
      },
      fontFamily: {
        sans: ['Segoe UI', 'Helvetica Neue', 'sans-serif'],
        mono: ['Consolas', 'Courier New', 'monospace'],
      },
    },
  },
  plugins: [],
}

