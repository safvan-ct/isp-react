import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MAIN_LINKS, isLinkActive } from "./appNavigation";
import {
	SITE_LANGUAGES,
	getSiteLanguage,
	setSiteLanguage,
} from "../services/siteLanguage";
import { getSiteVersion } from "../services/siteVersion";

/** Tab bar at the bottom of phones and tablets, with the "More" sheet. */
export default function BottomNav() {
	const { pathname } = useLocation();
	// The page on which the sheet was opened: going to another page closes it
	const [sheetPath, setSheetPath] = useState(null);
	const moreButtonRef = useRef(null);
	const isSheetOpen = sheetPath === pathname;
	const currentLang = getSiteLanguage();

	const closeSheet = () => setSheetPath(null);

	useEffect(() => {
		if (!isSheetOpen) return;

		const moreButton = moreButtonRef.current;
		const previousOverflow = document.body.style.overflow;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setSheetPath(null);
		};

		document.body.style.overflow = "hidden";
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", handleKeyDown);
			moreButton?.focus({ preventScroll: true });
		};
	}, [isSheetOpen]);

	return (
		<div className="d-lg-none">
			<nav className="app-tab-bar" aria-label="Main navigation">
				<div className="app-tab-bar-inner">
					{MAIN_LINKS.map((link) => {
						const isActive = isLinkActive(link.path, pathname);
						return (
							<Link
								key={link.path}
								to={link.path}
								className={`app-tab ${isActive ? "active" : ""}`}
								aria-current={isActive ? "page" : undefined}
							>
								<i className={`bi ${link.icon}`} aria-hidden="true"></i>
								<span>{link.label}</span>
							</Link>
						);
					})}
					<button
						ref={moreButtonRef}
						type="button"
						className="app-tab"
						onClick={() => setSheetPath(pathname)}
						aria-haspopup="dialog"
						aria-expanded={isSheetOpen}
					>
						<i className="bi bi-three-dots" aria-hidden="true"></i>
						<span>More</span>
					</button>
				</div>
			</nav>

			{isSheetOpen && (
				<>
					<div
						className="app-sheet-backdrop"
						onClick={closeSheet}
						aria-hidden="true"
					></div>
					<div
						className="app-sheet text-start"
						role="dialog"
						aria-modal="true"
						aria-label="More"
					>
						<div className="d-flex align-items-center justify-content-between mb-2">
							<span className="fw-bold fs-5">More</span>
							<button
								type="button"
								className="app-icon-btn"
								onClick={closeSheet}
								aria-label="Close"
								autoFocus
							>
								<i className="bi bi-x-lg"></i>
							</button>
						</div>

						<div className="d-flex align-items-center justify-content-between gap-3">
							<span className="small fw-semibold">Site Language</span>
							<div className="lang-pills" role="group" aria-label="Site Language">
								{SITE_LANGUAGES.map((lang) => {
									const isSelected = lang.code === currentLang;
									return (
										<button
											key={lang.code}
											type="button"
											className={isSelected ? "active" : ""}
											aria-label={lang.name}
											aria-pressed={isSelected}
											onClick={() =>
												isSelected ? closeSheet() : setSiteLanguage(lang.code)
											}
										>
											{lang.label}
										</button>
									);
								})}
							</div>
						</div>

						<Link
							to="/donate"
							className="btn btn-desert-primary w-100 mt-3 py-2"
							onClick={closeSheet}
						>
							<i className="bi bi-heart-fill me-2"></i>Sadaqah & Donate
						</Link>

						<p className="site-version text-center mt-3 mb-0">{getSiteVersion()}</p>
					</div>
				</>
			)}
		</div>
	);
}
