# Design, motion and copywriting

Use these guidelines across digital products, interfaces and written material. Apply techniques where they improve the result. Let the audience, purpose and content determine the tone and level of detail.

## Design patterns to question

1. Decorative tags, badges and pills.
2. Clipped wording that sacrifices clarity.
3. Instrument Serif or any fashionable typeface used without a reason.
4. Excessively tight letter spacing.
5. Elaborate details that compete with core functionality.
6. Repeated dividers between content that spacing can separate.
7. Near-identical colours, tints and opacity levels with unclear roles.
8. Nested cards, boxes and borders around ordinary content.
9. Diagrams with more detail than the explanation needs.
10. Verbose, repetitive or redundant interface text.
11. Decorative breadcrumbs, paths or code-like labels.
12. Unnecessary section numbering.
13. Eyebrows or overlines above every heading.
14. Dithering used as a default texture.
15. ASCII art used as filler.
16. Generic sparkles and decorative icons.
17. Monospace outside contexts where it helps.
18. All-caps subtitles that compete with the hierarchy.
19. Gradients with no visual or functional purpose.
20. Full stops added to short headings purely for style.

## Practical design techniques

1. For concentric rounded corners with even padding, subtract the padding from the outer radius and clamp the inner radius at zero.
2. Try translucent borders where a border needs to blend across different surfaces. Check contrast when the boundary conveys meaning.
3. Use OKLCH when adjusting perceived lightness and chroma across a palette.
4. Try OKLCH interpolation if a gradient looks muddy. Choose the hue path deliberately and check gamut and contrast.
5. Match icon stroke weight to the visual weight of adjacent lettering.
6. Use an edge mask on a carousel when it helps show that content continues. Keep controls, text and focus indicators visible.
7. Try a small amount of blur during an icon swap. Keep it brief.
8. Use lighter surfaces for depth in dark mode where shadows are hard to see.
9. Use `svh` when a layout needs a stable small viewport and `dvh` when it should follow changing browser chrome. Provide a fallback where needed.
10. Try `mix-blend-mode: multiply` for white-backed product photographs on suitable light backgrounds. Use transparent assets when colour fidelity matters.

## Calm motion

Motion can show cause and effect, give feedback, or help someone track an object between states. Treat the timings below as starting points.

1. Try ease-in-out for entrances that benefit from a smooth start and finish.
2. Keep ordinary dropdown transitions around 150–250 ms.
3. Stagger list rows by roughly 30 ms when sequence helps someone read them.
4. Scale a button towards 0.97 while pressed for subtle feedback.
5. Try stretching a moving knob by about 12% in its direction of travel where appropriate.
6. Offset secondary details slightly as the primary element settles.
7. Use gentle arcs when they suit an object's movement.
8. Use a brief, restrained pulse to confirm an action when it adds clarity.
9. Try ease-in-out for objects moving between positions on screen.
10. Start popovers around scale 0.95 and animate towards their resting size.
11. Set the entrance origin at the triggering control.
12. Return exits towards their trigger and keep their origin consistent.
13. Reserve spring bounce for interactions that benefit from expressive physics.
14. Preserve the timing and irregularity of hand-animated motion.
15. Try exits around 20% shorter than entrances.
16. Overlap outgoing and incoming states when it makes the change easier to follow.
17. Use masks for reveals and colour changes where they clarify the transition.
18. Cross-transition icons with slight scale and blur if an abrupt swap feels jarring.
19. Use controlled resistance beyond drag limits when it helps show the boundary.
20. Give a shared object a stable identity across layouts so it can move continuously between views.

Honour reduced-motion preferences and keep content, controls and feedback available immediately. Prefer transforms and opacity for frequent animation. Test masks, filters and moving layouts on the devices people will use.

## Copywriting

Write in natural, professional British English. Adapt tone and vocabulary to the reader, subject and format. Write with the confidence and accuracy of someone familiar with the subject.

1. Use recognisable headings that describe what follows.
2. Cut filler, asides, redundant summaries and remarks that add no useful information.
3. Let the context determine how friendly, formal, technical or expressive the writing needs to be.
4. Vary sentence length naturally. Keep ordinary information together where it belongs.
5. Give readers the information they need. Leave them to judge how easy, awkward or exciting something is.
6. Explain genuine complexity at the level the reader needs. Trust them with the obvious parts.
7. Use concrete facts and substantiated benefits. Remove generic sales language and exaggerated claims.
8. Use established terminology. Explain a technical term when the intended reader may need help with it.
9. Choose familiar, precise words. Introduce a new term only when it makes a distinction the reader needs.
10. Match the structure to the material. Add subtitles, introductions, lists and conclusions when they help someone read or act.
11. Show experience through accurate details and relevant information.
12. Use ordinary punctuation and sentence structure. Avoid em dashes.

Question familiar formulas such as “No jargon. No fuss. Just results.”, “The best part?” and “Here is where the magic happens.” Read the sentence in context and keep it only if it earns its place. Avoid inventing facts, anecdotes or personality to make the writing feel more distinctive.

## Final review

- Can someone recognise the purpose and find what they need?
- Does each visual, motion or piece of copy do a clear job?
- Is the writing natural for this audience, with accurate claims and familiar terminology?
- Do the layout, copy and controls work at smaller sizes, with a keyboard and with reduced motion?
