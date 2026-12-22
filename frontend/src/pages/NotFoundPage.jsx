import { Link } from "react-router";
import { ArrowLeft, Home, LogIn } from "lucide-react";
import BorderAnimatedContainer from "../components/BorderAnimatedContainer";
import BrandLogo from "../components/BrandLogo";
import useAuthStore from "../store/useAuthStore";

function NotFoundPage() {
  const { authUser } = useAuthStore();

  return (
    <div className="relative w-full max-w-lg">
      <BorderAnimatedContainer className="min-h-0">
        <div className="w-full px-5 py-10 text-center sm:px-12">
          <BrandLogo className="mb-8" />

          <p className="select-none bg-gradient-to-br from-cyan-200 via-cyan-400 to-blue-500 bg-clip-text text-6xl font-extrabold leading-none tracking-tight text-transparent drop-shadow-[0_0_28px_rgba(34,211,238,0.35)] sm:text-8xl">
            404
          </p>

          <h1 className="mt-4 text-2xl font-bold text-slate-200 sm:text-3xl">
            This chat went off the grid
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-400 sm:text-base">
            We couldn&apos;t find the page you&apos;re looking for. It may have been moved, or the
            link might be broken.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-2.5 font-medium text-white transition-colors hover:bg-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 sm:w-auto"
            >
              <ArrowLeft className="size-4" />
              Back to Home
            </Link>

            {authUser ? (
              <Link
                to="/chat"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500/10 px-6 py-2.5 font-medium text-cyan-400 transition-colors hover:bg-cyan-500/20 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500 sm:w-auto"
              >
                <Home className="size-4" />
                Open Chats
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500/10 px-6 py-2.5 font-medium text-cyan-400 transition-colors hover:bg-cyan-500/20 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500 sm:w-auto"
              >
                <LogIn className="size-4" />
                Log in
              </Link>
            )}
          </div>
        </div>
      </BorderAnimatedContainer>
    </div>
  );
}

export default NotFoundPage;
