export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Wrong input or a problem with the computer, not with the page
export function fail(message: string): never {
  console.error(message);
  process.exit(2);
}
