#!/bin/sh
# Start of the test website on Render (render.yaml): tables, admin account, sample menu, then the website
set -e
# Render says what the public address is
export APP_ORIGIN="${APP_ORIGIN:-$RENDER_EXTERNAL_URL}"
npm run db:deploy -w api
node api/dist/seed.js
# Does nothing when the menu already has items
node api/dist/starter-menu.js
exec node api/dist/main.js
