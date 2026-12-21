/**
 * When this build was made, so that an installed app can be compared with the website.
 * `__BUILD_TIME__` comes from vite.config.js: an ISO time, empty on the development server.
 */
export const getSiteVersion = () => {
	const time = __BUILD_TIME__;
	if (!time) return "Version: development";
	const date = new Date(time).toLocaleString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
	return `Version ${date}`;
};
