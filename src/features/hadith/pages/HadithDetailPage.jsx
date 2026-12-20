import { useEffect, useRef, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import useSavedNumber from "../../../hooks/useSavedNumber";
import { getSiteLanguage } from "../../../services/siteLanguage";
import BookArrow from "../components/BookArrow";
import ChapterHeading from "../components/ChapterHeading";
import ChapterSheet from "../components/ChapterSheet";
import FindHadith from "../components/FindHadith";
import HadithCard from "../components/HadithCard";
import HadithSettings from "../components/HadithSettings";
import {
	useBookHadiths,
	useBookNeighbours,
	useHadithChapters,
} from "../hooks/useHadith";

/** Transparent layer behind an open dropdown or sheet: a tap closes it. */
function TapOutside({ onClose }) {
	return (
		<div
			className="position-fixed top-0 start-0 w-100 h-100"
			style={{ zIndex: -1 }}
			onClick={onClose}
		/>
	);
}

/**
 * All hadiths of a book in one list, with the chapter names as headings.
 * With a chapter in the address it opens at that chapter; with `hadithId` in the
 * router state, at that hadith.
 */
export default function HadithDetailPage() {
	const { bookSlug, chapterSlug } = useParams();
	const location = useLocation();
	const navigate = useNavigate();
	const chapters = useHadithChapters(bookSlug);
	const {
		hadiths,
		book,
		hasMore,
		error,
		loading,
		loadingMore,
		loadUntil,
		loadMore,
	} = useBookHadiths(bookSlug);
	const neighbours = useBookNeighbours(book);

	const [openPanel, setOpenPanel] = useState(null); // "chapters" | "find" | "settings"
	const [target, setTarget] = useState(null); // the hadith to scroll to
	const [jumpError, setJumpError] = useState(false);

	// Reader options
	const [arabicSize, setArabicSize] = useSavedNumber("hadith_arabic_size", 20, 20, 48);
	const [translationSize, setTranslationSize] = useSavedNumber("hadith_translation_size", 14, 12, 24);
	const [showTranslation, setShowTranslation] = useState(true);
	const [isSideBySide, setIsSideBySide] = useState(false);
	const [lang, setLang] = useState(getSiteLanguage);

	/** Go to the first hadith that passes the test, also when it is not loaded yet. */
	const jumpTo = async (test, isHighlighted = false) => {
		setOpenPanel(null);
		setJumpError(false);
		try {
			const hadith = await loadUntil(test);
			if (hadith) setTarget({ id: hadith.id, isHighlighted });
		} catch {
			setJumpError(true);
		}
	};

	useEffect(() => {
		if (!target) return;
		document
			.getElementById(`hadith-${target.id}`)
			?.scrollIntoView({ block: "start", behavior: "instant" });
	}, [target]);

	// The chapter in the address, once its id is known
	const startChapterId = chapters.find((c) => c.slug === chapterSlug)?.id;
	const startedAtRef = useRef(null);
	useEffect(() => {
		if (!startChapterId || startedAtRef.current === startChapterId) return;
		startedAtRef.current = startChapterId;
		jumpTo((h) => h.chapterId === startChapterId);
	});

	// The hadith that "Find" was looking for, in a book that it has just opened
	const startHadithId = location.state?.hadithId;
	const startKeyRef = useRef(null);
	useEffect(() => {
		if (!startHadithId || loading || startKeyRef.current === location.key) return;
		startKeyRef.current = location.key;
		jumpTo((h) => h.id === startHadithId, true);
	});

	const openHadith = (hadith) => {
		if (hadith.bookSlug === bookSlug) {
			jumpTo((h) => h.id === hadith.id, true);
			return;
		}
		setOpenPanel(null);
		navigate(`/hadith/${hadith.bookSlug}`, { state: { hadithId: hadith.id } });
	};

	const closeForNextBook = () => {
		setOpenPanel(null);
		setJumpError(false);
	};

	// Load more near the end of the list
	const endRef = useRef(null);
	const canLoadMore = hasMore && !loadingMore && !error;
	useEffect(() => {
		if (!canLoadMore) return;
		const observer = new IntersectionObserver(
			([entry]) => entry.isIntersecting && loadMore(),
			{ rootMargin: "600px 0px" },
		);
		observer.observe(endRef.current);
		return () => observer.disconnect();
	});

	if (loading) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<div className="spinner-border text-warning mt-5" role="status">
					<span className="visually-hidden">Loading hadiths...</span>
				</div>
			</div>
		);
	}

	if (!book) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<div className="alert alert-danger" role="alert">
					<i className="bi bi-exclamation-triangle-fill me-2"></i>
					This book was not found or failed to load.
				</div>
				<Link to="/hadith" className="btn btn-desert-primary mt-3">
					All collections
				</Link>
			</div>
		);
	}

	const { collection } = book;
	const collectionPath = collection
		? `/hadith/collection/${collection.type}/${collection.slug}`
		: "/hadith";
	const title = /^\d/.test(book.number) ? `${book.number}. ${book.name}` : book.name;
	const totals = [
		book.chapterCount > 0 &&
			`${book.chapterCount} ${book.chapterCount === 1 ? "Chapter" : "Chapters"}`,
		`${book.hadithCount.toLocaleString()} Ahadith`,
	]
		.filter(Boolean)
		.join(" · ");
	// The CMS has few translations of hadiths: the visitor should know when it is not one of them
	const isMachineTranslated =
		showTranslation && hadiths.some((h) => h.translation && h.lang !== lang);
	const chapterById = new Map(chapters.map((c) => [c.id, c]));
	const togglePanel = (panel) =>
		setOpenPanel((current) => (current === panel ? null : panel));

	return (
		<div
			className="hadith-reader reader-page"
			style={{ backgroundColor: "var(--desert-sand)", minHeight: "80vh" }}
		>
			<div className="sticky-reader-bar py-2">
				<div className="container d-flex align-items-center justify-content-between gap-2">
					<div className="book-switch">
						{neighbours.isAvailable && (
							<BookArrow
								direction="previous"
								book={neighbours.previous}
								onOpen={closeForNextBook}
							/>
						)}
						<div className="reader-title text-truncate">{title}</div>
						{neighbours.isAvailable && (
							<BookArrow
								direction="next"
								book={neighbours.next}
								onOpen={closeForNextBook}
							/>
						)}
					</div>

					<div className="d-flex align-items-center gap-lg-2 flex-shrink-0">
						{chapters.length > 0 && (
							<div className="position-relative" style={{ zIndex: 1050 }}>
								{openPanel === "chapters" && (
									<TapOutside onClose={() => setOpenPanel(null)} />
								)}
								<button
									type="button"
									className="reader-btn"
									aria-label="Chapters"
									aria-expanded={openPanel === "chapters"}
									onClick={() => togglePanel("chapters")}
								>
									<i className="bi bi-list-ul me-1"></i>
									<span>Chapters</span>
								</button>
								{openPanel === "chapters" && (
									<ChapterSheet
										chapters={chapters}
										onSelect={(chapter) =>
											jumpTo((h) => h.chapterId === chapter.id)
										}
									/>
								)}
							</div>
						)}

						<div className="position-relative" style={{ zIndex: 1050 }}>
							{openPanel === "find" && (
								<TapOutside onClose={() => setOpenPanel(null)} />
							)}
							<button
								type="button"
								className="reader-btn"
								aria-label="Find hadith by number"
								aria-expanded={openPanel === "find"}
								onClick={() => togglePanel("find")}
							>
								<i className="bi bi-search me-1"></i>
								<span>Find</span>
							</button>
							{openPanel === "find" && (
								<FindHadith book={book} onFound={openHadith} />
							)}
						</div>

						<div className="position-relative" style={{ zIndex: 1050 }}>
							{openPanel === "settings" && (
								<TapOutside onClose={() => setOpenPanel(null)} />
							)}
							<button
								type="button"
								className="reader-btn"
								aria-label="Reader settings"
								aria-expanded={openPanel === "settings"}
								onClick={() => togglePanel("settings")}
							>
								<i className="bi bi-gear-fill me-1"></i>
								<span>Reader View</span>
							</button>
							{openPanel === "settings" && (
								<HadithSettings
									showTranslation={showTranslation}
									onShowTranslation={setShowTranslation}
									isSideBySide={isSideBySide}
									onSideBySide={setIsSideBySide}
									lang={lang}
									onLang={setLang}
									arabicSize={arabicSize}
									onArabicSize={setArabicSize}
									translationSize={translationSize}
									onTranslationSize={setTranslationSize}
								/>
							)}
						</div>
					</div>
				</div>
			</div>

			<main className="container py-4 text-start">
				<nav aria-label="breadcrumb" className="mb-3 d-none d-lg-block">
					<ol className="breadcrumb small m-0">
						<li className="breadcrumb-item">
							<Link to="/" className="text-decoration-none">
								Home
							</Link>
						</li>
						<li className="breadcrumb-item">
							<Link to="/hadith" className="text-decoration-none">
								Hadith Collections
							</Link>
						</li>
						{collection && (
							<li className="breadcrumb-item">
								<Link to={collectionPath} className="text-decoration-none">
									{collection.name}
								</Link>
							</li>
						)}
						<li className="breadcrumb-item active" aria-current="page">
							{book.name}
						</li>
					</ol>
				</nav>

				{/* Phone, tablet */}
				<header className="collection-heading d-lg-none">
					<h1 className="collection-heading-name">{book.name}</h1>
					{book.arabicName && (
						<div className="book-arabic-name font-quranic" dir="rtl" lang="ar">
							{book.arabicName}
						</div>
					)}
					{collection && (
						<p className="collection-heading-info">{collection.name}</p>
					)}
					<p className="collection-heading-info">{totals}</p>
					{isMachineTranslated && (
						<p className="collection-heading-info">
							<i className="bi bi-translate me-1"></i>Translated by Google
						</p>
					)}
				</header>

				{/* Desktop */}
				<section className="chapter-banner mb-4 shadow-sm d-none d-lg-block">
					<div className="d-flex align-items-center justify-content-between gap-5">
						<div>
							{collection && (
								<span className="badge bg-warning text-dark px-3 py-1 mb-2 fw-bold">
									{collection.name}
								</span>
							)}
							<h1 className="fw-bold display-6 mb-1 text-white">{title}</h1>
							<p className="mb-0 opacity-75 small">{totals}</p>
							{isMachineTranslated && (
								<p className="mb-0 mt-1 opacity-75 small">
									<i className="bi bi-translate me-1"></i>Translated by Google
								</p>
							)}
						</div>
						{book.arabicName && (
							<div className="book-arabic-name font-quranic" dir="rtl" lang="ar">
								{book.arabicName}
							</div>
						)}
					</div>
				</section>

				{hadiths.length === 0 && (
					<p className="text-center text-muted py-5">
						This book has no hadiths yet.
					</p>
				)}

				{hadiths.map((hadith, index) => {
					const isChapterStart =
						hadith.chapterId && hadith.chapterId !== hadiths[index - 1]?.chapterId;
					const chapter = chapterById.get(hadith.chapterId);

					return (
						<div key={hadith.id} id={`hadith-${hadith.id}`} className="hadith-entry">
							{isChapterStart && (
								<ChapterHeading
									number={chapter?.number || hadith.chapterNumber}
									chapter={chapter}
									lang={lang}
									showTranslation={showTranslation}
									arabicSize={arabicSize}
									translationSize={translationSize}
								/>
							)}
							<HadithCard
								hadith={hadith}
								lang={lang}
								showTranslation={showTranslation}
								isSideBySide={isSideBySide}
								arabicSize={arabicSize}
								translationSize={translationSize}
								isHighlighted={target?.isHighlighted && target.id === hadith.id}
							/>
						</div>
					);
				})}

				<div ref={endRef} />

				{error && (
					<div className="text-center py-4">
						<p className="text-muted small mb-2" role="alert">
							The next hadiths failed to load.
						</p>
						<button
							type="button"
							className="btn btn-desert-outline btn-sm"
							onClick={loadMore}
						>
							Try again
						</button>
					</div>
				)}
				{!hasMore && hadiths.length > 0 && (
					<p className="text-center text-muted small mt-4 mb-0">End of {book.name}</p>
				)}
			</main>

			{/* Over the page: a jump can load while the reader is at the top */}
			{(loadingMore || jumpError) && (
				<div className="reader-status" role="status">
					{jumpError ? (
						<button type="button" onClick={() => setJumpError(false)}>
							Failed to load that part. <i className="bi bi-x-lg ms-1"></i>
						</button>
					) : (
						<>
							<span className="spinner-border spinner-border-sm me-2"></span>
							Loading hadiths...
						</>
					)}
				</div>
			)}
		</div>
	);
}
