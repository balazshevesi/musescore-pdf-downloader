import { defineConfig } from "wxt";
import tailwind from "@tailwindcss/vite";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({ plugins: [tailwind()] }),
  manifest: {
    name: "Score Print",
    description: "Print the pages of an open MuseScore score as one PDF.",
    action: { default_title: "Save score as PDF" },
  },
});
