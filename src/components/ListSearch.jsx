import { useRef } from "react";

/**
 * Search field of a list on phones and tablets, shown in the app bar next to the title.
 * Place it outside the sticky filter bar, or that bar traps it in its own layer.
 * On desktop each list has its own field in the banner or filter bar.
 *
 * @param {boolean} [withBack] The app bar has a back arrow, so there is less room
 */
export default function ListSearch({ value, onChange, placeholder, label, withBack = false }) {
	const inputRef = useRef(null);

	const clear = () => {
		onChange("");
		inputRef.current?.focus();
	};

	return (
		<div className={`app-search d-lg-none ${withBack ? "app-search-with-back" : ""}`}>
			<i className="bi bi-search" aria-hidden="true"></i>
			<input
				ref={inputRef}
				type="text"
				enterKeyHint="search"
				autoComplete="off"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				aria-label={label || placeholder}
			/>
			{value && (
				<button type="button" onClick={clear} aria-label="Clear search">
					<i className="bi bi-x-circle-fill"></i>
				</button>
			)}
		</div>
	);
}
