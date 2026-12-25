export function cleanName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function nameKeyFor(value: string) {
  const key = cleanName(value).replace(/\p{Cf}/gu, "").toLowerCase();
  return key === "nimandya" ? "nimadhya" : key;
}

export function validName(name: string) {
  return name.length <= 40 && /^\p{L}[\p{L}\p{M}\p{N} .’'\u200c\u200d-]*$/u.test(name);
}
