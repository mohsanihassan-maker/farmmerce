/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#013f31", // Deep Forest Green
          light: "#014f3d",
        },
        accent: {
          DEFAULT: "#d4ffa6", // Pale Lime
          hover: "#bfee8aff",
        },
        secondary: {
          DEFAULT: "#f6c744", // Gold
          light: "#f9d889",   // Light Gold
        },
        earthy: {
          russet: "#a85b43",
          peach: "#e5a695",
        },
        brand: {
          pink: "#ffc0e7",
          maroon: "#81295c",
          red: "#b51b0b",
          coral: "#ff6f64",
        }
      },
      fontFamily: {
        sans: ['"Neue Montreal"', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      }
    },
  },
  plugins: [],
}
