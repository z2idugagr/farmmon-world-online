# FARMMON WORLD ONLINE — Zero Cost Edition

This is the **free hosting version** of the game idea.

It uses:
- Static HTML/CSS/JS
- Optional Firebase Spark free plan
- Local offline save fallback
- Netlify / GitHub Pages ready

## Features in this build

- English mobile UI
- iPhone / WeChat browser friendly
- Farm: chickens, feed, wheat, eggs
- Pets: 30 monster definitions
- Hatch eggs
- Capture monsters
- Pokémon-like battle prototype
- Basic skill FX/audio placeholders
- Marriage prototype
- Share button
- Local save
- Optional Firebase cloud save / presence / chat / leaderboard

## Free deployment

### Option A: Netlify
1. Unzip this folder.
2. Go to Netlify Drop.
3. Upload the unzipped folder.
4. Share the generated `.netlify.app` link.

### Option B: GitHub Pages
1. Create a GitHub repository.
2. Upload all files in this folder.
3. Go to Settings → Pages.
4. Deploy from branch `main` / root.

## Enable online free cloud features

1. Create a Firebase project.
2. Add a Web App.
3. Enable Authentication:
   - Anonymous
   - Google, optional
4. Enable Firestore.
5. Paste your config into `firebase-config.js`.
6. Change:
   ```js
   export const USE_FIREBASE = true;
   ```

For early private testing only, Firestore test rules can be used. Before public release, secure your rules.

## Important

This is the **zero-cost architecture**, so it is not a full 100-player MMO server.
It is designed for small social online gameplay under free-tier limits.
