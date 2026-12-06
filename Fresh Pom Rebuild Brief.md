# Fresh Pom interactive storefront brief

## Outcome

Build a full-width desktop storefront for Fresh Pom. A visitor arriving cold can identify the drink, inspect the bottle, compare real sizes and find an order or visit route in the first screen. The live hero leads into a reversible orchard sequence, then product information, delivery and store directions continue in the same page. Use the pacing and hierarchy of MANA as a reference for how commerce and play support each other. Create Fresh Pom's own layout, artwork and interaction details.

## Verified content

- Fresh Pom's public catalogue lists one pomegranate juice in 250 ml, 500 ml and 1 litre sizes. Its prices at capture were £5.99, £7.99 and £11.99. Use the catalogue as the source of those indicative prices and show that platforms may differ.
- The brand describes the juice as 100% cold-pressed pomegranate, without additives, preservatives or concentrates. The published story traces the idea to a glass of freshly pressed juice in a market outside Beirut and describes Mediterranean fruit sourcing. Use those facts in original copy. Reserve “Liquid ruby, delivered daily” for the delivery section.
- The business lists Kilburn (277 Kilburn High Road, NW6 7JG), Birmingham (299 Soho Road, B21 9SA) and Southall (11 South Road, UB1 1SU). Link each location to its published map. Use the first-party address if a delivery directory disagrees.
- The verified public ordering option is the Fresh Pom London Uber Eats listing. Link to it openly so visitors can check availability by postcode. A cart or subscription implies a service the prototype needs a verified fulfilment route to support. A transactional checkout, accounts, translation and subscription can be scoped when the business provides these capabilities. Link franchise interest to the existing Fresh Pom enquiry page.
- The small catalogue photo shows arils despite its juice listing. Use the supplied brand bottle for the chooser. The 500 ml product photo has clear, consistent branding and works as an editorial image. Confirm each physical bottle's geometry before presenting the live model as individually measured packaging.

## Art direction and copy

Use a single identifiable Fresh Pom bottle in a rich ruby and leaf-green palette, warm paper for editorial sections, and fruit photography from the existing project and business website. Keep the wordmark, bottle label and cap recognizable. Build the hero to the viewport edges and give the bottle room to sit alongside readable copy. Design a coherent campaign composition with intentional fruit scale and layering. Use asset generation for a bespoke orchard or pressing study only when real imagery cannot carry the beat. Open with playful Fresh Pom lettering alongside the already visible product. Let each letter travel from a different position and settle once. Hovering or focusing an individual letter makes it hop. Introduce the illustrated orchard on scroll, with sun, flying creatures, grass and fruit trees entering on their own timings.

Lead with “Fresh pomegranate juice.” Immediately explain what it tastes like and what it is made from. Follow with cold pressing and the Beirut story, then real store locations. Every beat should supply new information about the juice or an action the reader can take. Use an actual fruit or product photo when its detail supports that beat.

## Interaction

1. **Hero and shop**. Show the bottle at the first paint on a branded poster, then match it with a live Three.js product scene as the GLB is ready. Provide genuine clickable navigation and an immediately visible three-size picker. A selection changes the displayed size, price, short use case and the bottle preview scale. A shop link jumps to the picker and order action. “Find us” goes straight to the locations.
2. **Inspect**. Allow intentional drag to turn the bottle and a reset to restore the composed angle. Add real shaded lighting for the glass, cap, label and juice, including the back. Avoid passing a camera-projected render off as a rotatable texture. Keep scroll, text selection and navigation responsive while the user inspects.
3. **Product path**. Use measurable scroll chapter positions and an interpolated camera/bottle path. Keep the real-time hero bottle stable until the visitor interacts. Hand off to the full-bleed orchard scene, where the actual Blender shot carries the shaken fruit through its turn, split, aril funnel, rising juice, cap and final pack shot. Remove baked title lettering from the orchard clip. Keep the chapter copy as readable HTML and introduce it at the relevant beats outside the bottle action. Use reversible scroll scrubbing and preserve the existing 60 fps fill and foam. Continue to normal reading and shopping after the bottle settles.
4. **Find and order**. Provide an order link, each store's real directions and the verified franchise destination. Continue commerce below the fold with a catalogue and editorial information that visitors can browse independently of the 3D stage.
5. **Accessibility and performance**. Ship local scripts and assets. First paint displays product copy, poster and links without waiting for GPU resources. Cap device pixel ratio and pause rendering away from the stage. Respect reduced motion, keep the picker and direct links keyboard accessible, and use a static fallback when WebGL is unavailable. Desktop first for the current review.

## Review gates

- Verify the opening has no white rails at 1440×900 and 1920×1080. On load, the product, a real offer and a next action are immediately visible.
- Verify each size with mouse and keyboard and check that the matching price, copy and 3D scale update. Verify ordering and every directions link.
- Drag through a full turn and reset. Scroll forward and backward through the orchard entrance, fruit release, pour and capped bottle. Check that scene text follows the correct beats, the media covers its stage, and a quick reversal settles on the requested frame. Check that each opening letter animates individually.
- Confirm the poster, reduced-motion mode and WebGL fallback keep product facts and all actions usable. Confirm the local preview and WordPress source serve the same page. Preserve the prior Blender-led prototype for comparison.

## Sources

- [Fresh Pom home and stores](https://www.freshpom.co.uk/)
- [Fresh Pom About](https://www.freshpom.co.uk/about)
- [Fresh Pom public catalogue](https://www.freshpom.co.uk/api/products)
- [Fresh Pom public store data](https://www.freshpom.co.uk/api/locations)
- [Fresh Pom franchise enquiry](https://www.freshpom.co.uk/franchise)
- [Fresh Pom London delivery](https://www.ubereats.com/gb/store/fresh-pom/H71E91IOR2mo69rdAOF5pw)
- [MANA interaction and commerce reference](https://en.manayerbamate.com/)

