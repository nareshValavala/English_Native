import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Record", end: true },
  { to: "/history", label: "History" },
  { to: "/lessons", label: "Lessons" },
  { to: "/shadowing", label: "Shadowing" },
  { to: "/practice", label: "Practice" },
  { to: "/sounds", label: "Sounds" },
  { to: "/progress", label: "Progress" },
  { to: "/profile", label: "Profile" },
];

export function NavBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex w-full max-w-3xl items-center gap-1 overflow-x-auto px-4 py-3 sm:px-6">
        <span className="mr-4 shrink-0 text-sm font-semibold text-slate-900">
          American Accent Coach
        </span>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
