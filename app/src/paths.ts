// The portable edition embeds the exact same bytes in the HTML.
export function asset(name: string) {
  const packed = (window as Window & { neonFiles?: Record<string, string> })
    .neonFiles;
  return packed?.[name] ?? "/" + name;
}
