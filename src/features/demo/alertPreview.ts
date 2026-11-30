// Host and presenter controls live in different parts of the tab tree.
const listeners = new Set<(shopId: string) => void>();

export function previewDemoAlert(shopId: string): void {
  for (const listener of listeners) listener(shopId);
}

export function subscribeToDemoAlert(listener: (shopId: string) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
