/**
 * Turns a Google Form link into the version that can be shown inside our own
 * page. Returns null for anything that isn't a full docs.google.com form link.
 *
 * Short forms.gle links return null: the redirect drops the `embedded=true`
 * that tells Google the form is being shown on another site.
 */
export function toGoogleFormEmbedUrl(raw: string | undefined): string | null {
  let url: URL;
  try {
    url = new URL((raw ?? "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "docs.google.com") return null;

  // Matches both the share link (/forms/d/e/<id>/...) and the editor link (/forms/d/<id>/...).
  const form = url.pathname.match(/^\/forms\/(?:u\/\d+\/)?d\/(e\/)?([\w-]+)/);
  if (!form) return null;

  url.pathname = `/forms/d/${form[1] ?? ""}${form[2]}/viewform`;
  url.hash = "";
  url.searchParams.delete("usp");
  url.searchParams.set("embedded", "true");
  return url.toString();
}
