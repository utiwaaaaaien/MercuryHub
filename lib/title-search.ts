// Public search links only. No background requests, result scraping or logging.
const routes: Record<string, (encoded: string) => string> = {
  mini4k: q => `https://mini4k.io/search?text=${q}`,
  rb4k: q => `https://rb4k.cn/vod/search.html?wd=${q}`,
  animes: q => `https://animes.garden/resources/1?search=${q}`,
  pomo: q => `https://pomo.mom/?keyword=${q}`,
  easyoo: q => `https://www.easyoo.cn/?s=${q}&type=post`,
  bilibili: q => `https://search.bilibili.com/all?keyword=${q}`,
  // Xiuno uses escaped bytes separated by underscores in a path segment.
  suenen: q => `https://www.suenen.com/search-${q.replace(/[-_]/g, c => c === "-" ? "%2d" : "%5f").replaceAll("%", "_")}.htm`,
};

export function titleUrl(id: string, input: string): string | null {
  const title = input.trim();
  if (!title || !Object.hasOwn(routes, id)) return null;
  // The forum strips some punctuation when decoding. Offer only reliable queries.
  if (id === "suenen" && !/^[\p{L}\p{N} _：:-]+$/u.test(title)) return null;
  try {
    return routes[id](encodeURIComponent(title));
  } catch {
    return null;
  }
}
export const searchableCount = Object.keys(routes).length;
