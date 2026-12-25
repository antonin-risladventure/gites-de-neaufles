#!/bin/sh
# Envoie le dossier dist/ sur la branche gh-pages (celle que GitHub Pages affiche).
set -e
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Mise en ligne du site"
git push -q -f https://github.com/antonin-risladventure/gites-de-neaufles.git gh-pages
rm -rf .git
echo "En ligne : https://antonin-risladventure.github.io/gites-de-neaufles/"
