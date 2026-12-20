/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#143C35",
          primary: "#1B5749",
          hover: "#15463B",
          muted: "#3E6F64",
          border: "#C7DDD5",
          soft: "#D3E9E1",
          tint: "#EDF6F2",
          bg: "#F3F7F5",
          text: "#15312E",
          warnBg: "#FAEFE3",
          warnAccent: "#AE4812",
        },
      },
    },
  },
  plugins: [],
};
