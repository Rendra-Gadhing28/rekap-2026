# LAYOUT SPECIFICATION — THE DAYS WE KEEP · 2026

## 1. Global Layout Architecture

The website consists of 12 monthly memory pages.

Each page represents one month of 2026.

The overall experience is a continuous journey through the year.

### Global Structure

- Floating navigation bar.
- Fixed year pendant.
- Main monthly content.
- Scroll-driven interactions.
- Layered card-flip page transitions.
- Special December ending.

The global interface must remain consistent while the monthly content changes.

## 2. Navigation and Page Flow

Navigation uses two complementary mechanisms:

1. Scroll-based navigation.
2. Card-based page transitions.

The visitor should feel as though they are moving through a collection of physical memory pages.

### Page Transition Behavior

- Use layered card-flip transitions.
- Avoid blank screens.
- Preserve visual continuity between outgoing and incoming pages.
- Keep transition timing intentional.
- Support forward and backward navigation.

Browser back and forward behavior should remain functional even if it cannot reproduce the full visual transition.

## 3. Fixed Year Pendant

The pendant is positioned relative to the viewport.

It must:
- Remain fixed while scrolling.
- Stay visually consistent across all monthly pages.
- Display "20" and "26".
- Have subtle pendulum movement.
- Avoid obstructing important content.

The pendant is part of the global interface, not an individual page section.

## 4. Page 1 — Circular Memory Wheel

### Concept

The first page introduces the year through a large circular memory wheel.

The composition should feel like a collection of photographs arranged around a rotating memory mechanism.

### Initial Composition

- The wheel begins partially outside the visible composition.
- Approximately one-quarter of the wheel is visible initially.
- The wheel uses a circular mask.
- Photographs are placed inside skewed parallelogram-shaped frames.
- Frames on the left side are shorter.
- Frames on the right side are taller.

### Scroll Behavior

1. The heading and wheel appear through a subtle fade and downward movement.
2. The year pendant appears slightly later.
3. As the visitor scrolls, the circular mask reveals more of the wheel.
4. The wheel moves toward the center of the composition.
5. Continued scrolling rotates the wheel.

The movement should feel continuous and connected to scroll progress.

### Layout Requirements

- Target page height: approximately 600–1200px, adjusted according to actual composition.
- Maintain a clear visual hierarchy.
- Prevent the wheel from covering important text.
- Keep the wheel composition responsive.

## 5. Page 2 — Parallax Photostrip

### Concept

A photographic composition made from multiple horizontal strips.

The strips move at different vertical positions to create a layered parallax effect.

### Composition

- 3 rows.
- 6 photostrips per row.
- Zigzag arrangement.
- Different photographic compositions across rows.
- The year pendant remains fixed.

### Scroll Behavior

- The wheel from Page 1 completes a full 360-degree rotation before the page advances.
- Photostrips move vertically at approximately 0.3 times the scroll progress.
- Each row should have its own visual rhythm.
- Avoid uniform movement that makes the entire composition feel mechanical.

### Layout Requirements

- Maintain enough spacing between strips.
- Preserve image visibility.
- Prevent excessive overlap.
- Adapt the number and size of strips for mobile screens.

## 6. Page 3 — Stacked Memory Cards

### Concept

A collection of memory cards arranged in a vertical stack.

Each card contains:
- A photograph.
- A short personal quotation or memory.
- Optional date or contextual information.

### Interaction

- Use sticky positioning.
- Cards appear in sequence.
- The active card becomes visually prominent.
- Scaling should feel controlled and intentional.
- Previous cards should remain part of the visual composition where appropriate.

### Layout Requirements

- Keep the active card readable.
- Prevent excessive overlap.
- Avoid hiding important quotations.
- Ensure the stack remains usable on mobile.

## 7. Page 4 — Editorial Memory Table

### Concept

Photographs are arranged like Polaroids scattered across a personal memory table.

### Interaction

- Photographs can be dragged.
- Clicking or tapping a photograph flips it.
- The reverse side displays a short memory note.

### Layout Requirements

- Desktop: freeform table composition.
- Mobile: simplified sequential stack.
- Dragging must not interfere with normal page scrolling on touch devices.

### Technical Direction

GSAP Draggable may be used if compatible with the existing architecture.

## 8. Page 5 — Horizontal Film Roll

### Concept

A horizontal film roll containing photographs from the month.

### Interaction

- Vertical scrolling moves the film horizontally.
- Dates are displayed along the film edge.
- Each photograph occupies a clear film frame.

### Layout Requirements

- Desktop: horizontal film composition.
- Mobile: one frame per screen or a simplified horizontal sequence.
- Maintain readable date labels.

### Technical Direction

Use ScrollTrigger pinning and horizontal translation where appropriate.

## 9. Page 6 — Year Mosaic

### Concept

A photograph initially appears as a large focal image.

As the visitor scrolls, the composition zooms out and reveals that the image is one piece of a larger mosaic representing the first half of the year.

### Interaction

- Start with a single dominant photograph.
- Scale outward from the selected image.
- Reveal the larger mosaic progressively.
- Keep the transition visually connected.

### Layout Requirements

- Desktop: expansive mosaic composition.
- Mobile: approximately four columns where practical.
- Ensure individual images remain recognizable.

## 10. Page 7–11 — Template Reuse

These pages reuse the six primary layout concepts with deliberate variations.

| Page | Month | Template | Variation |
|---|---|---|---|
| 7 | July | Page 1 | Wheel rotates in the opposite direction and appears on the right |
| 8 | August | Page 2 | Two rows with larger photostrips |
| 9 | September | Page 3 | Cards enter with subtle angled positioning |
| 10 | October | Page 4 | Textured fabric-inspired background |
| 11 | November | Page 5 | Film moves from right to left |

Templates should receive structured data rather than duplicating entire page implementations.

Potential template inputs:
- Photos.
- Heading.
- Stories.
- Background.
- Dates.
- Direction.
- Layout-specific configuration.

## 11. Page 12 — December Ending

### Concept

December is the special ending of the entire year.

It should not feel like an ordinary monthly page.

The composition uses a year mosaic and a closing message.

### Interaction

- Reveal a mosaic representing the entire year.
- Create a gradual sense of completion.
- Present a final personal message.
- End the experience with a calm and meaningful visual moment.

Do not invent the final message. Use a placeholder until the actual text is supplied.

## 12. Layout and Animation Rules

### Layout Stability

- Avoid unnecessary layout shifts.
- Keep image frames stable during image zoom.
- Use appropriate aspect ratios.
- Prevent overlapping interface elements.
- Ensure the floating navbar and pendant do not block content.

### Scroll Behavior

- Use Lenis for smooth scrolling.
- Integrate Lenis with GSAP ScrollTrigger.
- Ensure scroll-linked animation remains synchronized.
- Avoid unnecessary pinned sections.
- Provide sensible mobile alternatives.

### Animation Lifecycle

- Clean up GSAP timelines and ScrollTriggers.
- Avoid duplicate animation instances.
- Avoid unnecessary global event listeners.
- Keep page transitions and page-specific animations isolated.

## 13. Responsive Layout

Desktop and mobile may use different compositions.

Do not force complex desktop interactions onto touch devices.

Examples:
- Drag-and-flip Polaroids may become sequential cards.
- Horizontal film may become one frame per screen.
- Dense photo arrangements may reduce the number of columns.
- Circular compositions may adjust their dimensions and visible area.

The content and emotional meaning must remain intact.

## 14. Implementation Constraints

- Use Next.js App Router and TypeScript.
- Use GSAP and ScrollTrigger for animation.
- Use @gsap/react where appropriate.
- Use Lenis for smooth scrolling.
- Keep page-specific components modular.
- Keep reusable templates data-driven.
- Preserve correct server/client component boundaries.
- Do not turn the entire application into a Client Component without a technical reason.
- Avoid premature abstraction.
- Do not invent real memory content.

## 15. Acceptance Criteria

A page is ready when:

1. Its composition matches its approved concept.
2. Its signature interaction works as intended.
3. Its photographs remain the primary visual focus.
4. Its layout remains stable during animation.
5. Its content remains readable.
6. Its desktop and mobile layouts are considered.
7. Its animations clean up correctly.
8. TypeScript, lint, and production build checks pass.
9. The user has completed manual browser verification.

The coding agent must not claim that visual browser testing has passed unless the user has actually performed and reported that test.