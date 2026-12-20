/**
 * Finds out whether a newer build of the site is online. An installed app can stay open
 * for days, and has no reload button.
 *
 * There is no version number: each build gives its script and style file new names,
 * and index.html names them.
 */

const CHECK_INTERVAL = 5 * 60 * 1000;
const TRIED_KEY = "site_update_tried"; // sessionStorage

const getAssets = (html) => html.match(/\/assets\/[^"']+\.(?:js|css)/g) || [];

let lastCheck = -Infinity;
let newVersion = null;

/** Asks the server, at most every 5 minutes. Never throws: without internet there is no update. */
export const checkForUpdate = async () => {
	if (newVersion || Date.now() - lastCheck < CHECK_INTERVAL) return;
	lastCheck = Date.now();
	try {
		const response = await fetch("/index.html", { cache: "no-store" });
		if (!response.ok) return;
		const online = getAssets(await response.text());
		const running = getAssets(document.head.innerHTML);
		const version = online.join();
		if (
			online.some((name) => !running.includes(name)) &&
			// Loaded before and still not running: do not reload again and again
			sessionStorage.getItem(TRIED_KEY) !== version
		) {
			newVersion = version;
		}
	} catch {
		// Try again at the next check
	}
};

/** Reloads the page when a newer version was found. */
export const loadUpdate = () => {
	if (!newVersion) return;
	sessionStorage.setItem(TRIED_KEY, newVersion);
	window.location.reload();
};
