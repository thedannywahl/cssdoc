// CSS-in-JS interpolation with a dynamic selector. The scanner doesn't evaluate `size`, so
// cssdoc records wildcard families instead of inventing a concrete modifier or part.
//
// TRY:
//   - Hover `.tile--size-${size}` to see the documented modifier family.
//   - In index.html, hover `tile--size-compact` or use Go to Definition.
//   - Change it to `tile--color-red` to see an unknown-modifier diagnostic.
//   - Remove the `.tile__item-${size}` rule to see a surface-not-found diagnostic.

/** CSS template tag recognized by the embedded-CSS scanner. */
const css = String.raw;

/** Styles for a tile whose size is selected at runtime. */
export function tileStyles(size: string): string {
  return css`
    /**
     * @component tile - A compact content tile.
     * @modifier tile--size-* - A runtime-selected tile size.
     * @part .tile__item-* - An item named for the selected size.
     */
    .tile {
      display: grid;
      gap: 0.5rem;
    }
    .tile--size-${size} {
      padding: 1rem;
    }
    .tile__item-${size} {
      min-width: 0;
    }
  `;
}
