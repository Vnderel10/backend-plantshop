export const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
