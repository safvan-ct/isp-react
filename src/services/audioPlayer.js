/**
 * The one player of the site. It lives outside React, so that the recitation goes on
 * when the visitor opens another page. Components read it through useAudioPlayer.js.
 *
 * A track is {chapterId, verse, lastVerse, name, path}: it plays from `verse` to `lastVerse`.
 * `path` is the page where it plays, `name` the surah as the bar shows it.
 */

/** Folder 1 = Mishary Rashid. */
const getUrl = ({ chapterId, verse }) =>
	`https://the-quran-project.github.io/Quran-Audio/Data/1/${chapterId}_${verse}.mp3`;

const SPEEDS = [1, 1.25, 1.5, 2];

let state = {
	track: null,
	isPlaying: false,
	hasError: false,
	playbackRate: 1,
	isRepeat: false,
};
// Apart from the state, because it changes several times per second
let progress = { time: 0, duration: 0 };

const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

const setState = (changes) => {
	state = { ...state, ...changes };
	notify();
};

const setProgress = (changes) => {
	progress = { ...progress, ...changes };
	notify();
};

export const subscribe = (listener) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};
export const getState = () => state;
export const getProgress = () => progress;

// One element for all verses: phones allow the next verse only on an element that the visitor has started
let audio = null;

const getAudio = () => {
	if (audio) return audio;
	audio = new Audio();
	audio.onplay = () => setState({ isPlaying: true });
	audio.onpause = () => {
		if (audio.paused && !audio.ended) setState({ isPlaying: false });
	};
	audio.onended = () => {
		const { track } = state;
		if (track && track.verse < track.lastVerse) {
			play({ ...track, verse: track.verse + 1 });
		} else {
			close();
		}
	};
	audio.onerror = () => {
		if (state.track) setState({ isPlaying: false, hasError: true });
	};
	audio.ontimeupdate = () => setProgress({ time: audio.currentTime });
	audio.onloadedmetadata = () => setProgress({ duration: audio.duration || 0 });
	return audio;
};

const start = () => {
	const { track } = state;
	getAudio()
		.play()
		.catch((err) => {
			// AbortError: paused, closed or replaced before it had loaded
			if (err.name === "AbortError" || state.track !== track) return;
			console.error("Audio playback failed:", err);
			setState({ isPlaying: false, hasError: true });
		});
};

/** Play a track from its start, in place of the one that is open. */
export function play(track) {
	const element = getAudio();
	setState({ track, isPlaying: true, hasError: false });
	setProgress({ time: 0, duration: 0 });
	element.src = getUrl(track);
	element.defaultPlaybackRate = state.playbackRate; // a new src goes back to this one
	element.playbackRate = state.playbackRate;
	element.loop = state.isRepeat;
	start();
}

/** Pause or go on. After an error it loads the verse again. */
export const togglePlay = () => {
	if (!state.track) return;
	if (state.hasError) play(state.track);
	else if (state.isPlaying) audio.pause();
	else start();
};

export function close() {
	setState({ track: null, isPlaying: false, hasError: false });
	setProgress({ time: 0, duration: 0 });
	audio?.pause();
	audio?.removeAttribute("src");
	audio?.load(); // stops the download
}

export const seek = (time) => {
	if (!state.track) return;
	audio.currentTime = time;
	setProgress({ time });
};

export const changeSpeed = () => {
	const playbackRate = SPEEDS[(SPEEDS.indexOf(state.playbackRate) + 1) % SPEEDS.length];
	setState({ playbackRate });
	if (audio) audio.playbackRate = playbackRate;
};

/** Repeat the verse that plays. */
export const toggleRepeat = () => {
	const isRepeat = !state.isRepeat;
	setState({ isRepeat });
	if (audio) audio.loop = isRepeat;
};
