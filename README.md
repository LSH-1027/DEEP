# DEEP website

Static GitHub Pages site. Upload the contents of this folder to the root of a GitHub repository, then enable Pages under Settings → Pages → Deploy from a branch → / (root).

The HTML, CSS, JavaScript bundle and SVG are ready to publish. No Unity project or Node installation is needed on Pages. WebGL is used for the live city scene. A static illustration is used when WebGL is unavailable or reduced motion is enabled.

## Development

Run `npm ci` and `npm run build` after editing `deep-world.js`. Commit the updated `deep-world.bundle.js` with the source. Open `index.html` or serve this folder with a local static server.

The Windows option downloads a shortcut to the web experience. A native Unity build is not included in this website.
