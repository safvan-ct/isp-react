import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getState } from "../services/audioPlayer";
import { checkForUpdate, loadUpdate } from "../services/siteUpdate";

/** After this time the visitor is reading: the new version waits for the next page. */
const START_TIME = 5000;

const loadUnlessPlaying = () => {
	if (!getState().track) loadUpdate();
};

/**
 * Brings a new version of the site to the visitor: at once when the site has just been
 * opened, otherwise at the next page change. Never while a recitation is open.
 */
export default function useSiteUpdate() {
	const { pathname } = useLocation();

	useEffect(() => {
		if (!import.meta.env.PROD) return; // the dev server has no built files

		checkForUpdate().then(() => {
			if (performance.now() < START_TIME) loadUnlessPlaying();
		});

		const handleVisibility = () => {
			if (document.visibilityState === "visible") checkForUpdate();
		};
		document.addEventListener("visibilitychange", handleVisibility);
		return () => document.removeEventListener("visibilitychange", handleVisibility);
	}, []);

	useEffect(() => {
		loadUnlessPlaying();
	}, [pathname]);
}
