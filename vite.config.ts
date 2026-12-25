import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath } from "node:url"

// « framer » pointe vers une petite pièce de remplacement : le code des composants Framer reste identique.
export default defineConfig({
    // Sous-dossier du site en ligne (GitHub Pages) : BASE=/gites-de-neaufles/ npm run build
    base: process.env.BASE || "/",
    plugins: [react()],
    resolve: { alias: { framer: fileURLToPath(new URL("./src/framer-shim.tsx", import.meta.url)) } },
})
