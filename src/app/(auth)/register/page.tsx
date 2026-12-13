"use client";
import LanguageSwitch from "@/components/common/LanguageSwitch";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Moon, Phone, ShoppingBag, Sun, Tractor, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  clearPendingEnrollment,
  enrollDomainUser,
  mapWishedRoleToDomainRole,
  savePendingEnrollment,
  validateRegistrationInput,
} from "@/features/auth-users";
import toast from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import Image from "next/image";

type UserRole = "farmer" | "buyer";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("farmora-theme");
    const shouldUseDark = storedTheme
      ? storedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;

    document.documentElement.classList.toggle("dark", shouldUseDark);
    document.documentElement.dataset.theme = shouldUseDark ? "dark" : "light";
    const animationFrame = window.requestAnimationFrame(() =>
      setIsDark(shouldUseDark)
    );

    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  const toggleTheme = () => {
    const nextIsDark = !isDark;
    setIsDark(nextIsDark);
    document.documentElement.classList.toggle("dark", nextIsDark);
    document.documentElement.dataset.theme = nextIsDark ? "dark" : "light";
    window.localStorage.setItem("farmora-theme", nextIsDark ? "dark" : "light");
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");

    const validationError = validateRegistrationInput({
      name,
      email,
      phone,
      password,
      role,
      agreeTerms,
    });

    if (validationError || !role) {
      setErrorMessage(validationError || "Please fill in all required fields.");
      return;
    }

    const domainRole = mapWishedRoleToDomainRole(role) ?? "CUSTOMER";
    const trimmedPhone = phone.trim();
    savePendingEnrollment({ role: domainRole, phone: trimmedPhone });

    setIsLoading(true);

    try {
      await authClient.signUp.email(
        {
          name: name.trim(),
          email: email.trim(),
          password: password,
          wished_role: role,
          callbackURL: "/dashboard",
        },
        {
          onError: (ctx) => {
            setErrorMessage(ctx.error.message || "Failed to create account.");
            toast.error(ctx.error.message || "Registration failed");
          },
          onSuccess: async () => {
            try {
              await enrollDomainUser({
                role: domainRole,
                phone: trimmedPhone,
              });
              clearPendingEnrollment();
            } catch {
              // Email verification or unauthenticated state pauses enrollment until first sign-in.
            }
            toast.success("Account created! Please check your email to verify your account.");
            router.replace("/dashboard");
          },
        }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setErrorMessage("");

    if (!role) {
      const message = "Please select an account type before continuing with Google.";
      setErrorMessage(message);
      toast.error(message);
      return;
    }

    if (!agreeTerms) {
      const message = "Please accept the terms of service to proceed.";
      setErrorMessage(message);
      toast.error(message);
      return;
    }

    setIsGoogleLoading(true);
    try {
      if (authClient?.signIn?.social) {
        await authClient.signIn.social({
          provider: "google",
          callbackURL: "/dashboard",
          requestSignUp: true,
          additionalData: {
            wished_role: role,
          },
        });
      }
    } catch {
      toast.error("Google sign up failed");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="account-page flex min-h-svh flex-col justify-between bg-background text-foreground">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Home</span>
        </Link>
        <LanguageSwitch />

        <button
          type="button"
          aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
          onClick={toggleTheme}
          className="flex size-9 items-center justify-center rounded border border-border bg-surface text-muted hover:text-foreground"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </header>

      {/* Main Form */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-lg">
          <div className="flex flex-col items-center text-center">
          <Image src="/Logo.png" alt="Farmora" width={35} height={35} />

            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Register for Farmora
            </h1>

            <p className="mt-1 text-sm text-muted">
              Choose how you want to use Farmora.
            </p>
          </div>

          <div data-ui="true" className="mt-8 rounded bg-surface p-6 sm:p-8 text-foreground border border-border">
            {errorMessage && (
              <div className="mb-4 rounded bg-danger/10 p-3 text-xs text-danger">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Account Type <span className="text-danger">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("farmer")}
                    className={`flex items-center gap-3 rounded p-3 text-left transition-colors border ${role === "farmer"
                        ? "border-accent bg-accent/10 text-foreground"
                        : "border-border bg-background text-muted hover:text-foreground"
                      }`}
                  >
                    <Tractor className="size-5 shrink-0 text-accent" />
                    <div>
                      <div className="text-xs font-bold text-foreground">Producer / Farmer</div>
                      <div className="text-[11px] text-muted">Sell harvests & monitor IoT</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole("buyer")}
                    className={`flex items-center gap-3 rounded p-3 text-left transition-colors border ${role === "buyer"
                        ? "border-accent bg-accent/10 text-foreground"
                        : "border-border bg-background text-muted hover:text-foreground"
                      }`}
                  >
                    <ShoppingBag className="size-5 shrink-0 text-accent" />
                    <div>
                      <div className="text-xs font-bold text-foreground">Buyer / Enterprise</div>
                      <div className="text-[11px] text-muted">Buy from verified farms</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Full Name / Organization
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-muted">
                    <User className="size-4" />
                  </span>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Md. Rafiqul Islam"
                    className="w-full rounded border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-muted">
                    <Mail className="size-4" />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rafiq@barindagro.com"
                    className="w-full rounded border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Phone Number <span className="text-danger">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-muted">
                    <Phone className="size-4" />
                  </span>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711-000000"
                    className="w-full rounded border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Password (min 8 characters)
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-muted">
                    <Lock className="size-4" />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded border border-border bg-background py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-muted hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {/* Terms */}
              <div className="flex items-start">
                <input
                  id="terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-border accent-accent"
                />
                <label htmlFor="terms" className="ml-2 text-xs text-muted leading-tight">
                  I agree to the Farmora Escrow Trade Agreement, Telemetry SLAs, and verified harvest guidelines.
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded bg-accent py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {isLoading ? "Creating Account..." : "Complete Registration"}
              </button>
            </form>

            <div className="my-6 text-center">
              <span className="text-xs text-muted">
                or sign up with
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
              disabled={isGoogleLoading}
              className="flex w-full items-center justify-center gap-2 rounded border border-border bg-surface py-2.5 text-sm font-medium text-foreground hover:bg-surface-secondary"
            >
              <FcGoogle className="size-4" />
              <span>Google Registration</span>
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-muted">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-accent hover:underline">
              Sign in to your account
            </Link>
          </p>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-muted">
        © Farmora
      </footer>
    </div>
  );
}
