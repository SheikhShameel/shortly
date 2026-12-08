const API_KEY_STORAGE = "shortly.apiKey";
const LINKS_STORAGE = "shortly.links";

export const getApiKey = () => localStorage.getItem(API_KEY_STORAGE) || "";
export const saveApiKey = (v) => localStorage.setItem(API_KEY_STORAGE, v);
export const removeApiKey = () => localStorage.removeItem(API_KEY_STORAGE);

export function getLinks() {
  try {
    return JSON.parse(localStorage.getItem(LINKS_STORAGE)) || [];
  } catch {
    return [];
  }
}

export function addLink(link) {
  const next = [link, ...getLinks().filter((l) => l.shortCode !== link.shortCode)].slice(0, 50);
  localStorage.setItem(LINKS_STORAGE, JSON.stringify(next));
  return next;
}
