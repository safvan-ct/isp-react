import { useState } from "react";
import ListSearch from "../../../components/ListSearch";
import HadithListCard from "../components/HadithListCard";
import { useHadithCollections } from "../hooks/useHadith";

/** The same work can come from more than one source, so each card names its source. */
const SOURCES = [
	{ type: "sunnah", label: "Sunnah.com" },
	{ type: "hadith", label: "HadithAPI" },
	{ type: "other", label: "Other" },
];

const getSourceLabel = (type) =>
	SOURCES.find((source) => source.type === type)?.label;

export default function HadithCollectionsPage() {
	const { collections, loading, error } = useHadithCollections();
	const [searchTerm, setSearchTerm] = useState("");
	const [activeType, setActiveType] = useState("all");

	const filters = [
		{ type: "all", label: "All", count: collections.length },
		...SOURCES.map((source) => ({
			...source,
			count: collections.filter((c) => c.type === source.type).length,
		})).filter((source) => source.count > 0),
	];
	const hasManySources = filters.length > 2;

	const term = searchTerm.trim().toLowerCase();
	const shown = collections.filter(
		(c) =>
			(activeType === "all" || c.type === activeType) &&
			`${c.name} ${c.originalName} ${c.writer}`.toLowerCase().includes(term),
	);

	return (
		<div style={{ backgroundColor: "var(--desert-sand)", minHeight: "80vh" }}>
			<main className="container py-4 text-start">
				<h1 className="visually-hidden d-lg-none">Hadith Collections</h1>
				<ListSearch
					value={searchTerm}
					onChange={setSearchTerm}
					placeholder="Search collection"
					label="Search collection by name or writer"
				/>

				<section className="hadith-header-banner mb-4 shadow-sm d-none d-lg-block">
					<div className="row align-items-center g-4">
						<div className="col-lg-7">
							<h1 className="display-6 fw-bold mb-2">Hadith Collections</h1>
							<p className="mb-0 opacity-75 small">
								Choose a collection to see its books.
							</p>
						</div>
						<div className="col-lg-5">
							<div className="search-input-group d-flex align-items-center">
								<i className="bi bi-search text-muted ms-2"></i>
								<input
									type="text"
									className="form-control border-0 shadow-none bg-transparent"
									placeholder="Search collection or writer..."
									aria-label="Search collection by name or writer"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
								/>
							</div>
						</div>
					</div>
				</section>

				{hasManySources && (
					<div className="app-list-bar sticky-filter-bar mb-4 py-2 px-2">
						<div
							className="d-flex align-items-center gap-2 overflow-auto no-scrollbar py-1"
							style={{ scrollbarWidth: "none" }}
						>
							{filters.map((filter) => (
								<button
									key={filter.type}
									type="button"
									className={`filter-btn ${activeType === filter.type ? "active" : ""}`}
									aria-pressed={activeType === filter.type}
									onClick={() => setActiveType(filter.type)}
								>
									{filter.label} ({filter.count})
								</button>
							))}
						</div>
					</div>
				)}

				{loading && (
					<div className="text-center py-5">
						<div className="spinner-border text-warning" role="status">
							<span className="visually-hidden">Loading collections...</span>
						</div>
					</div>
				)}

				{error && (
					<div className="alert alert-danger text-center" role="alert">
						<i className="bi bi-exclamation-triangle-fill me-2"></i>
						Failed to load the hadith collections.
					</div>
				)}

				{!loading && !error && shown.length === 0 && (
					<p className="text-center text-muted py-5">
						{collections.length === 0
							? "No collections yet."
							: "No collections match your search."}
					</p>
				)}

				<div className="row g-2 g-lg-3">
					{shown.map((collection) => (
						<div key={collection.id} className="col-md-6 col-lg-4">
							<HadithListCard
								to={`/hadith/collection/${collection.type}/${collection.slug}`}
								title={collection.name}
								subtitle={collection.writer}
								info={`${collection.bookCount} ${collection.bookCount === 1 ? "Book" : "Books"} · ${collection.hadithCount.toLocaleString()} Ahadith`}
								source={hasManySources ? getSourceLabel(collection.type) : null}
							/>
						</div>
					))}
				</div>
			</main>
		</div>
	);
}
