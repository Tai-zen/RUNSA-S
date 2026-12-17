import { Link, useLocation } from 'react-router-dom';

export function Footer() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <footer className="bg-[#071F4A] text-white mt-auto">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="font-semibold text-[14px] text-white">
          Redeemer’s University Students’ Association (RUNSA)
        </p>

        <div className="flex flex-wrap items-center gap-6">
          <p className="font-medium text-[12px] text-[#C8D7F0]">
            Ede, Osun State, Nigeria · Running with the Vision
          </p>
          <Link
            to="/about"
            className="font-medium text-[12px] text-[#C8D7F0] hover:text-white transition"
          >
            About RUNSA
          </Link>
          {isAdminRoute ? (
            <Link
              to="/"
              className="font-semibold text-[13px] text-[#F2D16B] hover:text-white transition whitespace-nowrap"
            >
              Student hub ↗
            </Link>
          ) : (
            <Link
              to="/admin"
              className="font-semibold text-[13px] text-[#F2D16B] hover:text-white transition whitespace-nowrap"
            >
              Admin workspace ↗
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
