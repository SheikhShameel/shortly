import { useMemo, useSyncExternalStore } from "react";

const API_KEY_STORAGE = "shortly.apiKey";
const LINKS_STORAGE = "shortly.links";
const CHANGE_EVENT = "shortly:change";

const emit = () => window.dispatchEvent(new Event(CHANGE_EVENT));

function subscribe(callback) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export const getApiKey = () => localStorage.getItem(API_KEY_STORAGE) || "";
export const saveApiKey = (v) => {
  localStorage.setItem(API_KEY_STORAGE, v);
  emit();
};
export const removeApiKey = () => {
  localStorage.removeItem(API_KEY_STORAGE);
  emit();
};

export function getLinks() {
  try {
    return JSON.parse(localStorage.getItem(LINKS_STORAGE)) || [];
  } catch {
    return [];
  }
}

function writeLinks(links) {
  localStorage.setItem(LINKS_STORAGE, JSON.stringify(links));
  emit();
}

export function addLink(link) {
  const next = [link, ...getLinks().filter((l) => l.shortCode !== link.shortCode)].slice(0, 50);
  writeLinks(next);
  return next;
}

export function updateLink(shortCode, patch) {
  writeLinks(getLinks().map((l) => (l.shortCode === shortCode ? { ...l, ...patch } : l)));
}

export function addSampleLinks(sample) {
  const real = getLinks().filter((l) => !l.sample);
  writeLinks([...real, ...sample].slice(0, 50));
}

export function removeSampleLinks() {
  writeLinks(getLinks().filter((l) => !l.sample));
}

/* Reactive hooks: every page stays in sync when storage changes */
export function useApiKey() {
  return useSyncExternalStore(subscribe, getApiKey, () => "");
}

export function useLinks() {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(LINKS_STORAGE) || "[]",
    () => "[]"
  );
  return useMemo(() => {
    try {
      return JSON.parse(raw) || [];
    } catch {
      return [];
    }
  }, [raw]);
}
