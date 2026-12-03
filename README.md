# Iris
Open iris.html in a WebGL 2 browser. The full 145-frame optical sequence loops on a single black presentation page at 1.5× speed (3.22 seconds per loop). The small right-edge button reveals Full screen and Copy HTML. The copied page works offline.

Edit template.html, style.css and app.js for the interface, or scene.js for the Three.js geometry and shaders. poses.js and measurements.js supply the fitted animation parameters.

Run python3 build.py to rebuild the offline page with the included renderer.js. After editing scene.js, run npm install and npm run build to recompile the renderer and assemble the page.

## Share the page
Send iris.html as a file attachment. Recipients can download it and open it directly in a desktop browser with WebGL 2 enabled. The renderer and animation data are embedded; no installation or internet connection is needed. The right-hand button offers Full screen and Copy HTML. To share a website link instead, upload iris.html to your own static web host as index.html.

## Symbols
Open Iris-symbols.html for original-frame examples. symbols.json contains the per-frame label readings, pixel boxes, and printed coordinates. Labels are visible in the presentation. The original film is not needed to run or rebuild the page.

## License

The original Iris code and documentation are available under the [MIT License](LICENSE). Three.js is bundled under its own [MIT notice](THREE-LICENSE.txt). The reference-film crops in the symbol index retain their original rights and are excluded from the project license.
