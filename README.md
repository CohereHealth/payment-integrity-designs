# Payment Integrity Design Workbench

Clickable design prototypes for payment integrity, published with GitHub Pages: https://coherehealth.github.io/payment-integrity-designs/

All data in these designs is synthetic. Never add real patient, member or provider data.

## Add a design

1. Add a folder with an `index.html` at the top level of this repo (for example `my-design/index.html`).
2. Optional: add `my-design/README.md` with a heading and one plain sentence. The sentence becomes the card description.
3. Run `node scripts/build-index.mjs`. It rebuilds the home page `index.html`.
4. Commit the new folder and the updated `index.html`, then merge to `main`. The site updates in a minute or two.

Every top-level folder with an `index.html` gets a card automatically. To take a design off the site, delete its folder and run step 3 again.
