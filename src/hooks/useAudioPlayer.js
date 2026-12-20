import { useSyncExternalStore } from "react";
import { getProgress, getState, subscribe } from "../services/audioPlayer";

/** What the player of the site is doing: {track, isPlaying, hasError, playbackRate, isRepeat}. `track` is null when it is closed. */
export const useAudioPlayer = () => useSyncExternalStore(subscribe, getState);

/** {time, duration} in seconds. Draws the component again several times per second. */
export const useAudioProgress = () => useSyncExternalStore(subscribe, getProgress);
