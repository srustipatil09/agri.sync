/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'forest-green': '#2E7D32',
        'forest-dark': '#0D631B',
        'light-green': '#A5D6A7',
        cream: '#FFF8E1',
        'coffee': '#4E342E',
        'light-primary': '#0D631B',
        'light-on-primary': '#FFFFFF',
        'light-secondary-container': '#BDEFBE',
        'light-warning': '#855300',
        'light-warning-container': '#FFDDB8',
        'light-error': '#BA1A1A',
        'light-error-container': '#FFDAD6',
        'light-background': '#F5FBF4',
        'light-on-surface': '#171D19',
        'light-surface-low': '#EFF5EE',
        'light-surface': '#E9EFE9',
        'light-surface-high': '#E4EAE3',
        'light-outline': '#707A6C',
        'light-outline-variant': '#BFCABA',
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
