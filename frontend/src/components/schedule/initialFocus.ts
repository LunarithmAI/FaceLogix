/**
 * Ref for the field that should have focus when a Modal opens. Modal focuses the first
 * focusable element, its close button, so this moves focus on once that has happened.
 */
export function initialFocus(element: HTMLElement | null) {
  if (element !== null) requestAnimationFrame(() => element.focus());
}
