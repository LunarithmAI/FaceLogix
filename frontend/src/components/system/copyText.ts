/**
 * Copy text, also on plain-HTTP installs where the async clipboard API is missing.
 * `container` must be inside the open dialog, if any: everything outside it is inert.
 */
export async function copyText(text: string, container: HTMLElement = document.body): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const previousFocus = document.activeElement as HTMLElement | null;
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.className = 'fixed left-0 top-0 h-px w-px opacity-0';
    container.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    field.remove();
    previousFocus?.focus();
    return copied;
  }
}
