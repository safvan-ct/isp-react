/** "12 weeks", "1 chapter"; an empty text for none or an unknown number. */
export const countOf = (number, unit) =>
	number > 0 ? `${number} ${unit}${number === 1 ? "" : "s"}` : "";
