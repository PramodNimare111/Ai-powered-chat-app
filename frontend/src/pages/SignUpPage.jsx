import { useEffect, useState } from "react";
import useAuthStore from "../store/useAuthStore";
import BorderAnimatedContainer from "../components/BorderAnimatedContainer";
import BrandLogo from "../components/BrandLogo";
import {
  LockIcon,
  MailIcon,
  UserIcon,
  LoaderIcon,
  ShieldCheckIcon,
  ArrowLeftIcon,
  RotateCcwIcon,
} from "lucide-react";
import { Link } from "react-router";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignUpPage() {
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "" });
  const [step, setStep] = useState("details"); // "details" | "otp"
  const [otp, setOtp] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [formError, setFormError] = useState("");
  const [devMode, setDevMode] = useState(false);

  const { sendSignupOtp, verifySignupOtp, isSendingOtp, isVerifyingOtp } = useAuthStore();

  // resend countdown
  useEffect(() => {
    if (step !== "otp" || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearTimeout(timer);
  }, [step, resendIn]);

  const updateField = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (formError) setFormError("");
  };

  const validateDetails = () => {
    if (!formData.fullName.trim()) return "Please enter your full name";
    if (!EMAIL_REGEX.test(formData.email.trim())) return "Please enter a valid email address";
    if (formData.password.length < 6) return "Password must be at least 6 characters";
    return "";
  };

  // step 1: validate details and request an OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    const error = validateDetails();
    if (error) {
      setFormError(error);
      return;
    }

    setFormError("");
    const result = await sendSignupOtp({
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      password: formData.password,
    });

    if (result.success) {
      setOtpEmail(result.data?.email || formData.email.trim());
      setOtp("");
      setDevMode(Boolean(result.data?.devMode));
      setResendIn(result.data?.resendAfterSeconds ?? 60);
      setStep("otp");
    } else {
      setFormError(result.message || "Could not send verification code");
      if (result.retryAfter) setResendIn(result.retryAfter);
    }
  };

  // resend the OTP for the same details
  const handleResend = async () => {
    if (resendIn > 0 || isSendingOtp) return;

    setFormError("");
    const result = await sendSignupOtp({
      fullName: formData.fullName.trim(),
      email: otpEmail,
      password: formData.password,
    });

    if (result.success) {
      setOtp("");
      setDevMode(Boolean(result.data?.devMode));
      setResendIn(result.data?.resendAfterSeconds ?? 60);
    } else {
      setFormError(result.message || "Could not resend verification code");
      if (result.retryAfter) setResendIn(result.retryAfter);
    }
  };

  // step 2: verify the code and create the account
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setFormError("Enter the 6-digit code from your email");
      return;
    }

    setFormError("");
    const result = await verifySignupOtp({
      fullName: formData.fullName.trim(),
      email: otpEmail,
      password: formData.password,
      otp,
    });

    // on success authUser is set and App redirects to the chat
    if (!result.success && result.message) {
      setFormError(result.message);
    }
  };

  const handleOtpChange = (e) => {
    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
    if (formError) setFormError("");
  };

  const handleBackToDetails = () => {
    setStep("details");
    setOtp("");
    setFormError("");
  };

  return (
    <div className="flex w-full items-center justify-center p-0 sm:p-4">
      <div className="relative w-full max-w-6xl">
        <BorderAnimatedContainer className="min-h-0 md:min-h-[730px]">
          <div className="w-full flex flex-col md:flex-row">
            {/* FORM COLUMN - LEFT SIDE */}
            <div className="flex items-center justify-center border-slate-600/30 p-5 sm:p-8 md:w-1/2 md:border-r">
              <div className="w-full max-w-md">
                {/* BRAND + HEADING */}
                <div className="text-center mb-7">
                  <BrandLogo className="mb-6" />

                  <h2 className="text-2xl font-bold text-slate-200 sm:text-3xl">
                    {step === "details" ? "Create Account" : "Verify Your Email"}
                  </h2>

                  <p className="text-slate-400 mt-2">
                    {step === "details"
                      ? "Sign up with email verification"
                      : "Enter the 6-digit code we emailed you"}
                  </p>
                </div>

                {step === "details" ? (
                  <form onSubmit={handleSendOtp} className="space-y-6" noValidate>
                    {/* FULL NAME */}
                    <div>
                      <label htmlFor="signup-fullname" className="auth-input-label">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="auth-input-icon" />

                        <input
                          id="signup-fullname"
                          type="text"
                          name="name"
                          autoComplete="name"
                          value={formData.fullName}
                          onChange={updateField("fullName")}
                          className="input"
                          placeholder="Enter your full name"
                        />
                      </div>
                    </div>

                    {/* EMAIL INPUT */}
                    <div>
                      <label htmlFor="signup-email" className="auth-input-label">
                        Email
                      </label>
                      <div className="relative">
                        <MailIcon className="auth-input-icon" />

                        <input
                          id="signup-email"
                          type="email"
                          name="email"
                          autoComplete="email"
                          value={formData.email}
                          onChange={updateField("email")}
                          className="input"
                          placeholder="Enter your email address"
                        />
                      </div>
                    </div>

                    {/* PASSWORD INPUT */}
                    <div>
                      <label htmlFor="signup-password" className="auth-input-label">
                        Password
                      </label>
                      <div className="relative">
                        <LockIcon className="auth-input-icon" />

                        <input
                          id="signup-password"
                          type="password"
                          name="new-password"
                          autoComplete="new-password"
                          value={formData.password}
                          onChange={updateField("password")}
                          className="input"
                          placeholder="Create a password (min. 6 characters)"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p role="alert" className="text-sm text-rose-400">
                        {formError}
                      </p>
                    )}

                    {/* SEND OTP BUTTON */}
                    <button
                      className="auth-btn flex items-center justify-center gap-2"
                      type="submit"
                      disabled={isSendingOtp}
                    >
                      {isSendingOtp ? (
                        <>
                          <LoaderIcon className="size-5 animate-spin" />
                          Sending code...
                        </>
                      ) : (
                        "Send Verification Code"
                      )}
                    </button>

                    <p className="text-center text-xs text-slate-500">
                      We&apos;ll email you a 6-digit code to verify your email address.
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-6" noValidate>
                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-center">
                      <p className="text-sm text-slate-300">
                        We sent a 6-digit verification code to
                      </p>
                      <p className="mt-1 truncate text-sm font-semibold text-cyan-300" title={otpEmail}>
                        {otpEmail}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Check your spam folder if you don&apos;t see it.
                      </p>
                      {devMode && (
                        <p className="mt-2 rounded-lg bg-amber-500/10 px-2 py-1.5 text-xs text-amber-300">
                          Development mode: the code was printed in the backend console.
                        </p>
                      )}
                    </div>

                    {/* OTP INPUT */}
                    <div>
                      <label htmlFor="signup-otp" className="auth-input-label">
                        Verification Code
                      </label>
                      <div className="relative">
                        <ShieldCheckIcon className="auth-input-icon" />

                        <input
                          id="signup-otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]*"
                          maxLength={6}
                          autoFocus
                          value={otp}
                          onChange={handleOtpChange}
                          className="input pl-10 text-center text-lg font-semibold tracking-[0.45em] placeholder:tracking-normal placeholder:font-normal"
                          placeholder="6-digit code"
                          aria-label="6-digit verification code"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p role="alert" className="text-sm text-rose-400">
                        {formError}
                      </p>
                    )}

                    {/* VERIFY BUTTON */}
                    <button
                      className="auth-btn flex items-center justify-center gap-2"
                      type="submit"
                      disabled={isVerifyingOtp || otp.length !== 6}
                    >
                      {isVerifyingOtp ? (
                        <>
                          <LoaderIcon className="size-5 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        "Verify & Create Account"
                      )}
                    </button>

                    <div className="flex items-center justify-between gap-2 text-sm">
                      <button
                        type="button"
                        onClick={handleBackToDetails}
                        disabled={isVerifyingOtp}
                        className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50"
                      >
                        <ArrowLeftIcon className="size-3.5" />
                        Change details
                      </button>

                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={resendIn > 0 || isSendingOtp}
                        className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors disabled:text-slate-500 disabled:cursor-not-allowed"
                      >
                        <RotateCcwIcon className="size-3.5" />
                        {isSendingOtp
                          ? "Sending..."
                          : resendIn > 0
                            ? `Resend in ${resendIn}s`
                            : "Resend code"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-6 text-center">
                  <Link to="/login" className="auth-link">
                    Already have an account? Login
                  </Link>
                </div>

                <div className="mt-3 text-center">
                  <Link
                    to="/"
                    className="text-xs font-medium text-slate-500 transition-colors hover:text-cyan-300"
                  >
                    ← Back to home
                  </Link>
                </div>
              </div>
            </div>

            {/* FORM ILLUSTRATION - RIGHT SIDE */}
            <div className="hidden md:w-1/2 md:flex items-center justify-center p-6 bg-gradient-to-bl from-slate-800/20 to-transparent">
              <div>
                <img
                  src="/signup.png"
                  alt="People using mobile devices"
                  className="w-full h-auto object-contain"
                />
                <div className="mt-6 text-center">
                  <h3 className="text-xl font-medium text-cyan-400">Start Your Journey Today</h3>

                  <div className="mt-4 flex justify-center gap-4">
                    <span className="auth-badge">Free</span>
                    <span className="auth-badge">Secure</span>
                    <span className="auth-badge">Private</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </BorderAnimatedContainer>
      </div>
    </div>
  );
}
export default SignUpPage;
