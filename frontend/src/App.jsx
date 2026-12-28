import { Navigate, Route, Routes, useLocation } from "react-router";
import ChatPage from "./pages/ChatPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import NotFoundPage from "./pages/NotFoundPage";
import useAuthStore from "./store/useAuthStore";
import { useEffect } from "react";
import PageLoader from "./components/PageLoader";

import { Toaster } from "react-hot-toast";

function CenteredLayout({ children }) {
  return (
    <div className="relative z-10 flex min-h-[100dvh] items-center justify-center p-2 sm:p-4">
      {children}
    </div>
  );
}

// The chat fills the viewport exactly and never scrolls the page itself.
function ChatLayout({ children }) {
  return (
    <div className="relative z-10 h-[100dvh] w-full overflow-hidden">
      <div className="flex h-full w-full items-center justify-center p-2 sm:p-4">{children}</div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  const { checkAuth, isCheckingAuth, authUser } = useAuthStore();
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isCheckingAuth) return <PageLoader />;

  return (
    <div className="min-h-[100dvh] bg-slate-900 relative overflow-x-hidden">
      <ScrollToTop />

      {/* DECORATORS - GRID BG & GLOW SHAPES (the home page has its own surface) */}
      {!isHome && (
        <>
          <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px]" />
          <div className="pointer-events-none fixed top-0 -left-4 size-96 bg-pink-500 opacity-20 blur-[100px]" />
          <div className="pointer-events-none fixed bottom-0 -right-4 size-96 bg-cyan-500 opacity-20 blur-[100px]" />
        </>
      )}

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/chat"
          element={
            authUser ? (
              <ChatLayout>
                <ChatPage />
              </ChatLayout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/login"
          element={
            !authUser ? (
              <CenteredLayout>
                <LoginPage />
              </CenteredLayout>
            ) : (
              <Navigate to="/chat" replace />
            )
          }
        />
        <Route
          path="/signup"
          element={
            !authUser ? (
              <CenteredLayout>
                <SignUpPage />
              </CenteredLayout>
            ) : (
              <Navigate to="/chat" replace />
            )
          }
        />
        <Route
          path="*"
          element={
            <CenteredLayout>
              <NotFoundPage />
            </CenteredLayout>
          }
        />
      </Routes>

      <Toaster />
    </div>
  );
}
export default App;
