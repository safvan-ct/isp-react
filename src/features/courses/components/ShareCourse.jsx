import { useState } from "react";

/** Buttons to share the page of a course. */
export default function ShareCourse({ title }) {
	const [copied, setCopied] = useState(false);

	const url = window.location.href;
	const text = `Learn ${title} on Al-Athar`;
	const query = `url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
	const links = [
		{
			name: "WhatsApp",
			icon: "bi-whatsapp",
			href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}: ${url}`)}`,
		},
		{ name: "Telegram", icon: "bi-telegram", href: `https://t.me/share/url?${query}` },
		{ name: "X", icon: "bi-twitter-x", href: `https://twitter.com/intent/tweet?${query}` },
	];

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (error) {
			console.error("Could not copy the link:", error);
		}
	};

	return (
		<div className="share-course">
			<span>Share this course</span>
			{links.map(({ name, icon, href }) => (
				<a
					key={name}
					href={href}
					target="_blank"
					rel="noreferrer"
					title={`Share on ${name}`}
					aria-label={`Share on ${name}`}
				>
					<i className={`bi ${icon}`} aria-hidden="true"></i>
				</a>
			))}
			<button
				type="button"
				onClick={copyLink}
				title={copied ? "Link copied" : "Copy link"}
				aria-label={copied ? "Link copied" : "Copy link"}
			>
				<i
					className={`bi ${copied ? "bi-check2 text-success" : "bi-link-45deg"}`}
					aria-hidden="true"
				></i>
			</button>
		</div>
	);
}
