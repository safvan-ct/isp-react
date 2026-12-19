import { useState } from "react";

/**
 * State for a number that is remembered in the browser, such as a text size.
 * A missing or invalid saved value gives the default.
 *
 * @param {string} key - localStorage key
 * @param {number} defaultValue
 * @param {number} min
 * @param {number} max
 * @returns {[number, (value: number) => void]}
 */
export default function useSavedNumber(key, defaultValue, min, max) {
	const [value, setValue] = useState(() => {
		try {
			const saved = parseInt(localStorage.getItem(key), 10);
			return saved >= min && saved <= max ? saved : defaultValue;
		} catch {
			return defaultValue;
		}
	});

	const saveValue = (newValue) => {
		setValue(newValue);
		try {
			localStorage.setItem(key, String(newValue));
		} catch {
			// Storage is blocked or full: the choice lasts until the page is left
		}
	};

	return [value, saveValue];
}
