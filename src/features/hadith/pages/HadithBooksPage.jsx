import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import ListSearch from "../../../components/ListSearch";
import HadithListCard from "../components/HadithListCard";
import { useHadithCollectionBooks } from "../hooks/useHadith";

/** The books of one collection. */
export default function HadithBooksPage() {
	const { type, collectionSlug } = useParams();
	const { collection, books, loading, error } = useHadithCollectionBooks(
		type,
		collectionSlug,
	);
	const [searchTerm, setSearchTerm] = useState("");

	if (loading) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<div className="spinner-border text-warning mt-5" role="status">
					<span className="visually-hidden">Loading books...</span>
				</div>
			</div>
		);
	}

	if (error || !collection) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<div className="alert alert-danger" role="alert">
					<i className="bi bi-exclamation-triangle-fill me-2"></i>
					{error
						? "Failed to load the books of this collection."
						: "This collection was not found."}
				</div>
				<Link to="/hadith" className="btn btn-desert-primary mt-3">
					All collections
				</Link>
			</div>
		);
	}

	const term = searchTerm.trim().toLowerCase();
	const shown = books.filter(
		(book) =>
			book.number === term ||
			`${book.name} ${book.originalName}`.toLowerCase().includes(term),
	);
	const totals = `${books.length} ${books.length === 1 ? "Book" : "Books"} · ${collection.hadithCount.toLocaleString()} Ahadith`;

	return (
		<div style={{ backgroundColor: "var(--desert-sand)", minHeight: "80vh" }}>
			<main className="container py-4 text-start">
				<ListSearch
					value={searchTerm}
					onChange={setSearchTerm}
					placeholder="Search book"
					label="Search book by name or number"
					withBack
				/>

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
						<li className="breadcrumb-item active" aria-current="page">
							{collection.name}
						</li>
					</ol>
				</nav>

				{/* Phone, tablet */}
				<header className="collection-heading d-lg-none">
					<h1 className="collection-heading-name">{collection.name}</h1>
					{collection.writer && (
						<p className="collection-heading-info">{collection.writer}</p>
					)}
					<p className="collection-heading-info">{totals}</p>
				</header>

				{/* Desktop */}
				<section className="hadith-header-banner mb-4 shadow-sm d-none d-lg-block">
					<div className="row align-items-center g-4">
						<div className="col-lg-7">
							<h1 className="display-6 fw-bold mb-2">{collection.name}</h1>
							{collection.writer && <p className="mb-1">{collection.writer}</p>}
							<p className="mb-2 small">{totals}</p>
							{collection.description && (
								<p className="mb-0 opacity-75 small">{collection.description}</p>
							)}
						</div>
						<div className="col-lg-5">
							<div className="search-input-group d-flex align-items-center">
								<i className="bi bi-search text-muted ms-2"></i>
								<input
									type="text"
									className="form-control border-0 shadow-none bg-transparent"
									placeholder="Search book name or number..."
									aria-label="Search book by name or number"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
								/>
							</div>
						</div>
					</div>
				</section>

				{shown.length === 0 && (
					<p className="text-center text-muted py-5">
						{books.length === 0
							? "This collection has no books yet."
							: "No books match your search."}
					</p>
				)}

				<div className="row g-2 g-lg-3">
					{shown.map((book) => (
						<div key={book.id} className="col-md-6 col-lg-4">
							<HadithListCard
								to={`/hadith/${book.slug}`}
								badge={book.number.length <= 3 ? book.number : null}
								title={book.name}
								info={
									(book.chapterCount
										? `${book.chapterCount} ${book.chapterCount === 1 ? "Chapter" : "Chapters"} · `
										: "") + `${book.hadithCount.toLocaleString()} Ahadith`
								}
							/>
						</div>
					))}
				</div>
			</main>
		</div>
	);
}
