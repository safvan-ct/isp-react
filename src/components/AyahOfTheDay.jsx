import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { play, togglePlay } from "../services/audioPlayer";

/** The whole verse; the card shows only its last words. */
const AYAH = { chapterId: 20, verse: 114, lastVerse: 114, name: "Taha", path: "/" };

/** Card on the home page. Its verse plays in the player of the site. */
export default function AyahOfTheDay() {
	const { track, isPlaying: isPlayerPlaying, hasError } = useAudioPlayer();
	const isOpen = track?.path === AYAH.path;
	const isPlaying = isOpen && isPlayerPlaying;

	return (
		<div className="verse-card p-4 p-md-5 shadow-lg">
			<div className="d-flex justify-content-between align-items-center mb-4">
				<span className="text-warning small text-uppercase tracking-wider fw-bold">
					<i className="bi bi-bookmark-star me-1"></i> Ayah of the Day
				</span>
				<span className="badge bg-dark border border-secondary text-light">
					Surah Taha: 114
				</span>
			</div>

			{/* Arabic Calligraphy Text */}
			<p
				className="font-quranic fs-2 text-end text-light lh-lg mb-4"
				dir="rtl"
				style={{ fontFamily: "var(--font-quranic)" }}
			>
				رَّبِّ زِدْنِي عِلْمًا
			</p>

			<blockquote className="blockquote text-light fs-6 fst-italic mb-3 opacity-75">
				"And say: 'My Lord, increase me in knowledge.'"
			</blockquote>

			<div className="pt-3 border-top border-secondary d-flex justify-content-between align-items-center gap-3">
				<small className="text-light opacity-75" role="status">
					{isOpen && hasError
						? "The audio failed to load. Please try again."
						: "Recitation by Mishary Rashid"}
				</small>
				<button
					type="button"
					className={`btn btn-sm flex-shrink-0 ${isPlaying ? "btn-warning text-dark" : "btn-outline-warning"} rounded-pill px-3`}
					onClick={() => (isOpen ? togglePlay() : play(AYAH))}
				>
					<i
						className={`bi ${isPlaying ? "bi-pause-fill" : "bi-volume-up-fill"} me-1`}
					></i>
					{isPlaying ? "Pause" : "Listen"}
				</button>
			</div>
		</div>
	);
}
