/** Machine translation in the browser, through the free Google Translate address. */

const cache = new Map();

/** Split text into chunks of at most maxLen characters, at the end of a sentence where possible. */
const chunkText = (text, maxLen = 400) => {
	const chunks = [];
	let remaining = text;
	while (remaining.length > maxLen) {
		let cut = remaining.lastIndexOf(". ", maxLen);
		if (cut <= 0) cut = remaining.lastIndexOf(" ", maxLen);
		if (cut <= 0) cut = maxLen;
		chunks.push(remaining.slice(0, cut + 1).trim());
		remaining = remaining.slice(cut + 1).trim();
	}
	if (remaining.length > 0) chunks.push(remaining);
	return chunks;
};

const translateChunk = async (text, from, to) => {
	const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
	const res = await fetch(url);
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	const data = await res.json();
	return data[0]?.map((part) => part[0]).join("") || text;
};

/** Gives the text back unchanged when it is in that language already, or when the translation fails. */
export const translateText = async (text, from, to) => {
	if (!text || from === to) return text;
	const key = `${from}:${to}::${text}`;
	if (cache.has(key)) return cache.get(key);
	try {
		const parts = await Promise.all(
			chunkText(text).map((chunk) => translateChunk(chunk, from, to)),
		);
		const translated = parts.join(" ");
		cache.set(key, translated);
		return translated;
	} catch {
		return text;
	}
};
