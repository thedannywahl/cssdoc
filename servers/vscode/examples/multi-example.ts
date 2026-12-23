// A comprehensive demonstration of cssdoc's multi-example feature with labeled examples.
// Example labels use positional metadata: `@example basic - description`.
// When configured with render.exampleFilters, output surfaces can render different subsets.
//
// FEATURES TO TRY:
//   - Hover .alert .............................. See examples selected by the hover filter
//   - Add a bare `@example -` tag .............. "empty-prose" diagnostic appears
//   - Add an unlabelled example ................. Labels are optional
//   - Modify render.exampleFilters .............. See which examples render per surface

/** CSS template tag used by the embedded-CSS example. */
const css = String.raw;

/** Alert stylesheet demonstrating labeled examples and modifiers. */
export const alertComponent: string = css`
  /**
   * @component alert - A dismissable notification message.
   * @modifier alert--success — Positive confirmation or success message.
   * @modifier alert--warning — Cautionary message requiring user attention.
   * @modifier alert--error — Error or critical state requiring action.
   * @modifier alert--info — Neutral informational message.
   * @part .alert__icon - The leading icon.
   * @part .alert__close - The dismiss button.
   * @example basic - Default informational alert
   * <div class="alert">
   *   <p>This is an informational alert.</p>
   * </div>
   * @example success - Positive confirmation
   * <div class="alert alert--success">
   *   <p>✓ Operation completed successfully!</p>
   * </div>
   * @example warning - Cautionary state
   * <div class="alert alert--warning">
   *   <p>⚠ This action cannot be undone.</p>
   * </div>
   * @example error - Critical state
   * <div class="alert alert--error">
   *   <p>✗ Unable to process your request.</p>
   * </div>
   * @example with-icon - Alert with leading icon
   * <div class="alert alert--warning">
   *   <span class="alert__icon">⚠</span>
   *   <p>Warning: Please review before continuing.</p>
   * </div>
   * @example with-close-button - Dismissable variant
   * <div class="alert alert--info">
   *   <p>Notification message</p>
   *   <button class="alert__close" aria-label="Close alert">×</button>
   * </div>
   * @example compact - Minimal space usage
   * <div class="alert alert--success" data-compact="true">
   *   <p>Saved!</p>
   * </div>
   * @example full-width - Spans entire container
   * <div class="alert alert--error" style="width: 100%;">
   *   <p>Critical: System error detected.</p>
   * </div>
   */
  .alert {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: 0.375rem;
    background-color: #e0e7ff;
    border: 1px solid #c7d2fe;
    color: #312e81;
    font-size: 0.875rem;
  }

  .alert--success {
    background-color: #dcfce7;
    border-color: #bbf7d0;
    color: #166534;
  }

  .alert--warning {
    background-color: #fef08a;
    border-color: #fde047;
    color: #713f12;
  }

  .alert--error {
    background-color: #fee2e2;
    border-color: #fecaca;
    color: #991b1b;
  }

  .alert--info {
    background-color: #cffafe;
    border-color: #a5f3fc;
    color: #164e63;
  }

  .alert__icon {
    flex-shrink: 0;
    width: 1.25rem;
    text-align: center;
    line-height: 1.5rem;
  }

  .alert__close {
    flex-shrink: 0;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    font-size: 1.25rem;
    color: inherit;
  }

  .alert__close:hover {
    opacity: 0.7;
  }
`;

/** Badge stylesheet demonstrating labeled examples and modifiers. */
export const badgeComponent: string = css`
  /**
   * @component badge - A small inline label for status, tags, or categories.
   * @modifier badge--primary — Primary brand color badge.
   * @modifier badge--secondary — Secondary neutral badge.
   * @modifier badge--success — Positive/success state badge.
   * @modifier badge--warning — Warning/caution state badge.
   * @modifier badge--error — Error/critical state badge.
   * @example tag - Default neutral badge
   * <span class="badge">New</span>
   * @example primary - Brand-colored badge
   * <span class="badge badge--primary">Featured</span>
   * @example status - Status indicator badge
   * <span class="badge badge--success">Active</span>
   * @example with-count - Numerical badge (like notification count)
   * <span class="badge badge--error">5</span>
   * @example category - Multiple badges for categorization
   * <span class="badge badge--primary">CSS</span>
   * <span class="badge badge--primary">Components</span>
   * <span class="badge badge--primary">Docs</span>
   * @example outlined - Subtle badge styling
   * <span class="badge badge--secondary">Optional</span>
   * @example large - Prominent badge
   * <span class="badge badge--warning" data-size="lg">Warning</span>
   */
  .badge {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    background-color: #e5e7eb;
    color: #374151;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .badge--primary {
    background-color: #3b82f6;
    color: #ffffff;
  }

  .badge--secondary {
    background-color: #d1d5db;
    color: #374151;
  }

  .badge--success {
    background-color: #10b981;
    color: #ffffff;
  }

  .badge--warning {
    background-color: #f59e0b;
    color: #ffffff;
  }

  .badge--error {
    background-color: #ef4444;
    color: #ffffff;
  }
`;

/** Button stylesheet demonstrating labeled examples and modifiers. */
export const buttonComponent: string = css`
  /**
   * @component button - A clickable button for user interactions.
   * @modifier button--primary — Primary action button.
   * @modifier button--secondary — Secondary action button.
   * @modifier button--large — Large button for prominence.
   * @modifier button--small — Small button for compact layouts.
   * @modifier button--disabled — Disabled state button.
   * @part .button__icon - The leading icon.
   * @part .button__spinner - The loading indicator.
   * @cssstate :disabled - The button can't be activated.
   * @keyframes spin - Rotates the loading indicator.
   * @example primary-action - Default primary button
   * <button class="button button--primary">Click me</button>
   * @example secondary-action - Alternative action button
   * <button class="button button--secondary">Learn more</button>
   * @example size-variants - Different sizes
   * <button class="button button--small">Small</button>
   * <button class="button">Regular</button>
   * <button class="button button--large">Large</button>
   * @example with-icon - Button with leading icon
   * <button class="button button--primary">
   *   <span class="button__icon">→</span>
   *   Next
   * </button>
   * @example group - Multiple buttons in context
   * <div class="button-group">
   *   <button class="button button--secondary">Cancel</button>
   *   <button class="button button--primary">Submit</button>
   * </div>
   * @example loading-state - Disabled with spinner
   * <button class="button button--primary" disabled>
   *   <span class="button__spinner"></span>
   *   Loading...
   * </button>
   * @example link-style - Semantic button styled as link
   * <button class="button button--link">Forgot password?</button>
   */
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 0.375rem;
    background-color: #6b7280;
    color: #ffffff;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .button:hover {
    background-color: #4b5563;
  }

  .button--primary {
    background-color: #3b82f6;
  }

  .button--primary:hover {
    background-color: #2563eb;
  }

  .button--secondary {
    background-color: #e5e7eb;
    color: #374151;
  }

  .button--secondary:hover {
    background-color: #d1d5db;
  }

  .button--large {
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
  }

  .button--small {
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
  }

  .button--disabled,
  .button:disabled {
    background-color: #d1d5db;
    color: #9ca3af;
    cursor: not-allowed;
  }

  .button__icon {
    display: inline-block;
    width: 1em;
    height: 1em;
  }

  .button__spinner {
    display: inline-block;
    width: 1em;
    height: 1em;
    border: 2px solid currentColor;
    border-radius: 50%;
    border-right-color: transparent;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;
