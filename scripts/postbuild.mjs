// Après la compilation : une page index.html par fiche gîte (pour un hébergement statique) et une page 404.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs"
const content = JSON.parse(readFileSync("src/data/content.json", "utf8"))
const html = readFileSync("dist/index.html", "utf8")
for (const g of content.gites) {
    mkdirSync("dist/gites/" + g.slug, { recursive: true })
    const page = html
        .replace(/<title>[^<]*<\/title>/, "<title>Gîte " + g.name + " · Gîtes de Neaufles, Normandie</title>")
        .replace(/<meta name="description" content="[^"]*"/, '<meta name="description" content="' + g.name + " : " + g.tagline + ', à Neaufles-Auvergny (27250), pays d’Ouche, Normandie."')
    writeFileSync("dist/gites/" + g.slug + "/index.html", page)
}
copyFileSync("dist/index.html", "dist/404.html")
writeFileSync("dist/.nojekyll", "")
console.log("Pages créées :", content.gites.map((g) => "/gites/" + g.slug).join(", "), "+ 404.html")
