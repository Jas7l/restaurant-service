/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#1c6d25",
        "on-primary": "#eaffe2",
        "secondary": "#845500",
        "on-secondary": "#fff7f3",
        "on-surface-variant": "#5a6062",
        "background": "#f8f9fa",
        "surface": "#f8f9fa",
        "on-surface": "#2d3335",
        "outline": "#767c7e",
        "surface-container-low": "#f1f4f5",
        "surface-container-high": "#e5e9eb",
        "surface-container-highest": "#dee3e6",
        "surface-container-lowest": "#ffffff",
        "error": "#a73b21",
        "on-error": "#fff7f6",
        "error-container": "#fd795a",
        "on-error-container": "#6e1400",
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px",
      },
      fontFamily: {
        headline: ["Manrope"],
        body: ["Inter"],
        label: ["Inter"],
      },
    },
  },
  plugins: [],
}