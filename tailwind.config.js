/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        lavender: {
          50: "#FAF8FF",
          100: "#F3EFFE",
          200: "#E9E1FD",
          300: "#D7C9FB",
          400: "#BEA6F7",
          500: "#A480F2",
        },
        violet: {
          50: "#F5F3FF",
          100: "#EDE9FE",
          200: "#DDD6FE",
          300: "#C4B5FD",
          400: "#A78BFA",
          500: "#8B5CF6",
          600: "#6D28D9",
          700: "#5B21B6",
          800: "#4C1D95",
          900: "#3B1378",
          950: "#250B4E",
        },
        navy: {
          700: "#1E2949",
          800: "#17203A",
          850: "#121A31",
          900: "#0E1428",
          950: "#090D1B",
        },
      },
      boxShadow: {
        soft: "0 4px 24px -4px rgba(91, 33, 182, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)",
        card: "0 10px 35px -10px rgba(91, 33, 182, 0.12)",
        glow: "0 12px 30px -8px rgba(109, 40, 217, 0.45)",
      },
    },
  },
  plugins: [],
};
