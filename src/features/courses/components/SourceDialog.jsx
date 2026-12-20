import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/**
 * Popup with the verse or hadith of a source, loaded when it opens.
 *
 * @param {string} label Such as "Quran 2:112"
 * @param {Function} load Gives the content, see lessonSources.js. Must stay the same function while open
 * @param {{to: string, state: object, label: string}} link The place on the site
 */
export default function SourceDialog({ label, load, link, onClose }) {
	const dialogRef = useRef(null);
	const [attempt, setAttempt] = useState(0);
	const [result, setResult] = useState(null); // {content} or {error}

	useEffect(() => {
		if (!dialogRef.current.open) dialogRef.current.showModal();
	}, []);

	useEffect(() => {
		let ignore = false;
		load()
			.then(
				(content) => ({ content }),
				(error) => ({ error }),
			)
			.then((loaded) => {
				if (!ignore) setResult(loaded);
			});
		return () => {
			ignore = true;
		};
	}, [load, attempt]);

	const close = () => dialogRef.current.close(); // gives the focus back, then onClose
	const retry = () => {
		setResult(null);
		setAttempt(attempt + 1);
	};
	const content = result?.content;

	return (
		<dialog
			ref={dialogRef}
			className="source-dialog"
			aria-label={label}
			onClose={onClose}
			onClick={(event) => {
				if (event.target === dialogRef.current) close(); // beside the popup
			}}
		>
			<div className="source-dialog-box">
				<header>
					<div>
						<h2>{label}</h2>
						{content && (
							<small>{[content.place, content.grade].filter(Boolean).join(" · ")}</small>
						)}
					</div>
					<button type="button" onClick={close} aria-label="Close">
						<i className="bi bi-x-lg" aria-hidden="true"></i>
					</button>
				</header>

				<div className="source-dialog-body">
					{!result && (
						<div className="text-center py-4">
							<div className="spinner-border text-warning" role="status">
								<span className="visually-hidden">Loading...</span>
							</div>
						</div>
					)}

					{result?.error && (
						<div className="text-center py-3">
							<p className="text-muted" role="alert">
								{result.error.response?.status === 404
									? "This text is not on the site."
									: "The text could not be loaded."}
							</p>
							<button
								type="button"
								className="btn btn-desert-outline btn-sm"
								onClick={retry}
							>
								Try again
							</button>
						</div>
					)}

					{content?.texts.map(({ id, number, arabic, narrator, translation, lang }) => (
						<div key={id} className="source-dialog-text">
							{number && <small className="fw-bold">{number}</small>}
							<p className="source-dialog-arabic font-quranic" lang="ar" dir="rtl">
								{arabic}
							</p>
							{narrator && (
								<p className="fw-semibold mb-1" lang={lang}>
									{narrator}
								</p>
							)}
							{translation && (
								<p className="mb-0" lang={lang}>
									{translation}
								</p>
							)}
						</div>
					))}
					{content?.isMachine && (
						<small className="d-block text-muted mt-3">Translated by Google</small>
					)}
				</div>

				<div className="source-dialog-footer">
					<Link
						to={link.to}
						state={link.state}
						className="btn btn-desert-outline btn-sm"
					>
						{link.label}
						<i className="bi bi-arrow-right ms-2" aria-hidden="true"></i>
					</Link>
				</div>
			</div>
		</dialog>
	);
}
