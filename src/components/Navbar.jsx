import { Link, useLocation } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { MAIN_LINKS, getScreen, isLinkActive } from "./appNavigation";

export default function Navbar() {
	const { pathname } = useLocation();
	const { title, backTo } = getScreen(pathname);

	return (
		<nav
			className={`navbar navbar-expand-lg navbar-desert sticky-top py-1 py-lg-2 ${title ? "" : "navbar-home"}`}
		>
			{/* App bar (phone, tablet): the links are in BottomNav */}
			<div className="app-bar d-lg-none">
				{backTo && (
					<Link to={backTo} className="app-icon-btn" aria-label="Back">
						<i className="bi bi-arrow-left"></i>
					</Link>
				)}
				{title ? (
					<span className="app-bar-title">{title}</span>
				) : (
					<Link to="/" className="text-decoration-none" aria-label="Home">
						<BrandLogo variant="nav" />
						<span className="brand-slogan">Islamic learning platform.</span>
					</Link>
				)}
			</div>

			{/* Desktop */}
			<div className="container d-none d-lg-flex">
				<Link
					to="/"
					className="navbar-brand d-flex flex-column align-items-center py-0 mt-2"
				>
					<BrandLogo variant="nav" />
					<span className="brand-slogan mt-2">Islamic learning platform.</span>
				</Link>

				<div className="collapse navbar-collapse">
					<ul className="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-3">
						{MAIN_LINKS.map((link) => (
							<li className="nav-item" key={link.path}>
								<Link
									to={link.path}
									className={`nav-link ${isLinkActive(link.path, pathname) ? "active" : ""}`}
								>
									<i className={`bi ${link.icon}`}></i>
									<span>{link.label}</span>
								</Link>
							</li>
						))}
					</ul>

					<style>{`
            @keyframes heartPulse {
              0% { transform: scale(1); }
              50% { transform: scale(1.15); }
              100% { transform: scale(1); }
            }
            .animate-pulse-heart {
              display: inline-block;
              animation: heartPulse 1.4s infinite ease-in-out;
            }
            
            /* Creative Navbar link items */
            .navbar-nav .nav-link {
              position: relative;
              padding: 0.5rem 0.8rem !important;
              transition: all 0.3s ease;
              display: inline-flex;
              align-items: center;
              gap: 6px;
              font-size: 0.92rem;
              font-weight: 500;
              color: var(--desert-night) !important;
            }
            .navbar-nav .nav-link i {
              font-size: 1rem;
              color: var(--desert-muted);
              transition: transform 0.2s ease, color 0.2s ease;
            }
            .navbar-nav .nav-link::after {
              content: '';
              position: absolute;
              bottom: -2px;
              left: 50%;
              transform: translateX(-50%) scaleX(0);
              width: 16px;
              height: 3px;
              border-radius: 2px;
              background-color: var(--desert-terracotta);
              transition: transform 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
            }
            .navbar-nav .nav-link:hover {
              color: var(--desert-terracotta) !important;
            }
            .navbar-nav .nav-link:hover i {
              transform: translateY(-1px);
              color: var(--desert-terracotta);
            }
            .navbar-nav .nav-link.active {
              color: var(--desert-terracotta) !important;
              font-weight: 700;
            }
            .navbar-nav .nav-link.active i {
              color: var(--desert-terracotta);
            }
            .navbar-nav .nav-link.active::after {
              transform: translateX(-50%) scaleX(1);
            }
            .lang-dropdown-menu {
              left: 0 !important;
              right: auto !important;
            }
            @media (min-width: 992px) {
              .lang-dropdown-menu {
                left: auto !important;
                right: 0 !important;
              }
            }
          `}</style>

					<div className="d-flex align-items-center gap-2 flex-wrap">
						{/* Sadaqah & Donate Button */}
						<Link
							to="/donate"
							className="btn d-flex align-items-center gap-2 px-3 py-2 rounded-pill shadow-sm text-decoration-none"
							style={{
								background:
									"linear-gradient(135deg, var(--desert-terracotta) 0%, #A04A36 100%)",
								color: "#ffffff",
								fontWeight: "700",
								fontSize: "0.85rem",
								letterSpacing: "0.5px",
								border: "none",
								transition: "all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)",
								boxShadow: "0 4px 12px rgba(184, 84, 60, 0.2)",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = "translateY(-2px)";
								e.currentTarget.style.boxShadow =
									"0 6px 16px rgba(184, 84, 60, 0.35)";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = "none";
								e.currentTarget.style.boxShadow =
									"0 4px 12px rgba(184, 84, 60, 0.2)";
							}}
						>
							<span
								className="d-inline-flex align-items-center justify-content-center bg-white bg-opacity-20 rounded-circle"
								style={{ width: "22px", height: "22px" }}
							>
								<i
									className="bi bi-heart-fill animate-pulse-heart"
									style={{ fontSize: "0.75rem", color: "var(--desert-terracotta)" }}
								></i>
							</span>
							<span>Sadaqah & Donate</span>
						</Link>
					</div>
				</div>
			</div>
		</nav>
	);
}
