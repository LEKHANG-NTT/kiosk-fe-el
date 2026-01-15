/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Định nghĩa bảng màu Dark Theme đồng nhất
        primary: "#0f111a",
        secondary: "#161926",
        accent: "#1c2030",
        brandBlue: "#2563eb",
      },
    },
  },
  plugins: [],
}