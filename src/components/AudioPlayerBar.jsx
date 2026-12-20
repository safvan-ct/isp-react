import { Link } from "react-router-dom";
import { useAudioPlayer, useAudioProgress } from "../hooks/useAudioPlayer";
import {
	changeSpeed,
	close,
	seek,
	togglePlay,
	toggleRepeat,
} from "../services/audioPlayer";

const formatTime = (secs) => {
	if (isNaN(secs)) return "0:00";
	const minutes = Math.floor(secs / 60);
	const seconds = Math.floor(secs % 60);
	return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
};

/** Bar at the bottom of every page, from "play" until it is closed or the surah ends. */
export default function AudioPlayerBar() {
	const { track, isPlaying, hasError, playbackRate, isRepeat } = useAudioPlayer();
	const { time, duration } = useAudioProgress();

	if (!track) return null;

	return (
		<div className="audio-player-bar text-start">
			<div className="container d-flex align-items-center justify-content-between gap-3">
				{/* Currently Playing Info */}
				<div className="d-flex align-items-center gap-3 audio-player-title">
					<button
						type="button"
						className="btn-play-main border-0"
						aria-label={isPlaying ? "Pause" : "Play"}
						onClick={togglePlay}
						style={{ cursor: "pointer" }}
					>
						<i
							className={`bi ${isPlaying ? "bi-pause-fill" : "bi-play-fill"}`}
						></i>
					</button>
					<div className="audio-player-title small">
						<Link
							to={track.path}
							className="d-block fw-bold text-white text-truncate text-decoration-none"
						>
							{track.name} • Verse {track.verse}
						</Link>
						{hasError && (
							<div className="text-warning" role="status">
								Failed to load. Tap play to try again.
							</div>
						)}
					</div>
				</div>

				{/* Playback Progress Bar (Hidden on small screens) */}
				<div
					className="d-none d-md-flex align-items-center gap-2 flex-grow-1 mx-4"
					style={{ maxWidth: "400px" }}
				>
					<span
						className="small text-white-50"
						style={{ fontSize: "0.75rem", minWidth: "30px" }}
					>
						{formatTime(time)}
					</span>
					<input
						type="range"
						aria-label="Position"
						className="form-range progress-slider flex-grow-1"
						min="0"
						max={duration || 100}
						value={time}
						onChange={(e) => seek(parseFloat(e.target.value))}
						style={{
							height: "6px",
							cursor: "pointer",
							accentColor: "var(--desert-gold)",
							backgroundColor: "rgba(255,255,255,0.15)",
							borderRadius: "3px",
						}}
					/>
					<span
						className="small text-white-50"
						style={{ fontSize: "0.75rem", minWidth: "30px" }}
					>
						{formatTime(duration)}
					</span>
				</div>

				{/* Quick Audio Controls */}
				<div className="d-flex align-items-center gap-2 flex-shrink-0 text-white">
					<button
						type="button"
						className="btn btn-sm text-white-50 p-1 border-0 bg-transparent"
						title="Playback Speed"
						onClick={changeSpeed}
						style={{ cursor: "pointer" }}
					>
						<span className="badge bg-secondary">
							{playbackRate.toFixed(2)}x
						</span>
					</button>
					<button
						type="button"
						className="btn btn-sm text-white-50 p-1 border-0 bg-transparent"
						title="Repeat Toggle"
						aria-pressed={isRepeat}
						onClick={toggleRepeat}
						style={{ cursor: "pointer" }}
					>
						<i
							className={`bi bi-repeat fs-5 ${isRepeat ? "text-warning" : "text-white-50"}`}
						></i>
					</button>
					<button
						type="button"
						className="btn btn-sm text-white-50 p-1 border-0 bg-transparent"
						title="Close Player"
						onClick={close}
						style={{ cursor: "pointer" }}
					>
						<i className="bi bi-x-lg fs-5 text-white"></i>
					</button>
				</div>
			</div>
		</div>
	);
}
