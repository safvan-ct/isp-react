/** The main areas of the site, shown in the navbar (desktop) and the tab bar (phone, tablet). */
export const MAIN_LINKS = [
	{ path: "/", label: "Home", icon: "bi-house-door" },
	{ path: "/courses", label: "Courses", icon: "bi-mortarboard" },
	{ path: "/quran", label: "Quran", icon: "bi-book-half" },
	{ path: "/hadith", label: "Hadees", icon: "bi-chat-left-quote" },
];

/** True when the page at `pathname` belongs to the main link `path`. */
export const isLinkActive = (path, pathname) => {
	if (path === "/") return pathname === "/";
	if (path === "/courses") {
		return pathname.startsWith("/course") || pathname.startsWith("/learn");
	}
	return pathname.startsWith(path);
};

/**
 * Title and parent page for the app bar on phones and tablets.
 * Keep in step with the routes in AppRouter.jsx.
 *
 * @param {string} pathname
 * @returns {{title: string|null, backTo: string|null}} No title on the home page
 */
export const getScreen = (pathname) => {
	const [area, first, second] = pathname.split("/").filter(Boolean);

	switch (area) {
		case "quran":
			return { title: "Quran", backTo: first ? "/quran" : null };
		case "hadith":
			if (second) return { title: "Hadees", backTo: `/hadith/${first}` };
			return { title: "Hadees", backTo: first ? "/hadith" : null };
		case "courses":
			return { title: "Courses", backTo: first ? "/courses" : null };
		case "course":
			if (second) return { title: "Lesson", backTo: `/course/${first}` };
			return { title: "Courses", backTo: "/courses" };
		case "learn":
			return { title: "Lesson", backTo: `/course/${first}` };
		default:
			return { title: null, backTo: null };
	}
};
