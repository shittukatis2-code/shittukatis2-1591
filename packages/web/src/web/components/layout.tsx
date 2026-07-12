import { Link, useLocation } from "wouter";
import { GraduationCap } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navLink = (to: string, label: string) => {
    const active = location === to;
    return (
      <Link
        to={to}
        className={`relative px-3 py-2 text-sm font-medium transition-colors ${
          active ? "text-[#0B2545]" : "text-[#5B6472] hover:text-[#0B2545]"
        }`}
      >
        {label}
        {active && <span className="absolute left-2 right-2 -bottom-[1px] h-[3px] rounded-full bg-[#D4A94B]" />}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-black/5">
        <div className="max-w-[1120px] mx-auto px-6 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-lg bg-[#0B2545] flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-[#D4A94B]" />
            </span>
            <span className="font-bold text-lg tracking-tight text-[#0B2545]">
              KATIS <span className="text-[#D4A94B]">EXAMS</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            {navLink("/", "Exams")}
            {navLink("/upload", "Upload Exam")}
            {navLink("/history", "History")}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-black/5 py-6 text-center text-xs text-[#5B6472]">
        Katis University Exam Portal
      </footer>
    </div>
  );
}
