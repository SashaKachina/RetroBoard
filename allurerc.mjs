import { defineConfig } from "allure";

export default defineConfig({
  name: "QA Retro Board Release Report",
  output: "./allure-report",
  hideLabels: ["host", "thread", "language", "framework", /^_/],
  plugins: {
    awesome: {
      options: {
        singleFile: true,
        reportLanguage: "ru",
      },
    },
  },
});
