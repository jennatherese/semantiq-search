/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Elegant teal/navy palette from reference
        primary: {
          50: '#e0f2f7',
          100: '#b3dfe8',
          200: '#80cbd8',
          300: '#4db6c8',
          400: '#26a6bc',
          500: '#1f95af',  // Main teal
          600: '#1a7d99',
          700: '#14647a',
          800: '#0f4b5b',
          900: '#0a323d'
        },
        ocean: {
          50: '#e6f4f7',
          100: '#c0e3ea',
          200: '#97d1dc',
          300: '#6ebfce',
          400: '#4fb1c4',
          500: '#30a3ba',  // Soft blue
          600: '#2b95ad',
          700: '#24839b',
          800: '#1d7189',
          900: '#10516a'
        },
        navy: {
          50: '#e3e9ed',
          100: '#b9c8d2',
          200: '#8ba3b4',
          300: '#5c7e96',
          400: '#396280',
          500: '#1f4959',  // Deep navy (main dark)
          600: '#1c4251',
          700: '#183947',
          800: '#14303d',
          900: '#0c1f2b'
        },
        dark: {
          50: '#e0e3e5',
          100: '#b3b9be',
          200: '#808b93',
          300: '#4d5c68',
          400: '#263948',
          500: '#011425',  // Darkest navy
          600: '#011221',
          700: '#010e1b',
          800: '#010b16',
          900: '#00060d'
        },
        accent: {
          50: '#fef9ed',
          100: '#fcefd1',
          200: '#f9e5b3',
          300: '#f6da94',
          400: '#f4d27d',
          500: '#f2ca66',  // Warm gold
          600: '#f0c55e',
          700: '#eebd53',
          800: '#ecb749',
          900: '#e8ab38'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace']
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' }
        },
        glow: {
          '0%': { boxShadow: '0 0 20px rgba(31, 149, 175, 0.4)' },
          '100%': { boxShadow: '0 0 40px rgba(31, 149, 175, 0.8)' }
        }
      },
      backgroundImage: {
        'gradient-ocean': 'linear-gradient(135deg, #1f4959 0%, #011425 100%)',
        'gradient-teal': 'linear-gradient(135deg, #1f95af 0%, #30a3ba 100%)',
        'gradient-dark': 'linear-gradient(180deg, #011425 0%, #0c1f2b 100%)'
      }
    },
  },
  plugins: [],
}