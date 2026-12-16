type TransportKey = Pick<KeyboardEvent, "key"> & Partial<Pick<KeyboardEvent,
  "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "repeat" | "isComposing" | "defaultPrevented"
>>;

export function transportShortcut(event: TransportKey): "toggle" | "back" | "forward" | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.repeat || event.isComposing || event.defaultPrevented) return null;
  if (event.key === " ") return "toggle";
  if (event.key === "ArrowLeft") return "back";
  if (event.key === "ArrowRight") return "forward";
  return null;
}
