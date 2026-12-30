import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

const EMAIL_MESSAGE = "Please enter your full email address, like name@company.com.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validation failures arrive as a JSON list; show only the plain sentence. */
function friendlyError(message: string): string {
  if (!message.trim().startsWith("[")) return message;
  try {
    const issue = JSON.parse(message)[0];
    if (issue?.path?.[0] === "email") return EMAIL_MESSAGE;
    if (issue?.path?.[0] === "password") return "Your password needs at least 8 characters.";
  } catch {
    // fall through to the general message
  }
  return "Something didn't look right. Please check your details and try again.";
}

export default function Login() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      setLocation("/dashboard");
    },
    onError: (err) => setError(friendlyError(err.message)),
  });

  const signupMutation = trpc.auth.signup.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      setLocation("/dashboard");
    },
    onError: (err) => setError(friendlyError(err.message)),
  });

  const pending = loginMutation.isPending || signupMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError(EMAIL_MESSAGE);
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    if (mode === "login") {
      loginMutation.mutate({ email: cleanEmail, password });
    } else {
      signupMutation.mutate({ email: cleanEmail, password, name: name.trim() || undefined });
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.75rem 1rem",
    borderRadius: "0.375rem",
    background: "oklch(0.22 0.014 260)",
    border: "1px solid oklch(0.30 0.012 260)",
    color: "oklch(0.92 0.005 260)",
    fontSize: "0.95rem",
  };

  return (
    <main
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "oklch(0.13 0.012 260)" }}
    >
      <div className="w-full max-w-md p-8 rounded-lg" style={{ background: "oklch(0.18 0.012 260)", border: "1px solid oklch(0.26 0.012 260)" }}>
        <div className="mb-8 text-center">
          <span style={{ fontFamily: "Archivo, sans-serif", fontWeight: 800, fontSize: "1.3rem", color: "oklch(0.92 0.005 260)", letterSpacing: "-0.02em" }}>
            The <span className="text-chrome-gold">Right-People List</span>
          </span>
          <h1 className="mt-4" style={{ fontFamily: "Archivo, sans-serif", fontWeight: 700, fontSize: "1.5rem", color: "oklch(0.95 0.005 260)" }}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {mode === "signup" && (
            <div>
              <label htmlFor="login-name" className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "oklch(0.63 0.012 260)", fontFamily: "Archivo, sans-serif" }}>
                Name
              </label>
              <input id="login-name" name="name" autoComplete="name" style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "oklch(0.63 0.012 260)", fontFamily: "Archivo, sans-serif" }}>
              Email
            </label>
            <input id="login-email" name="email" autoComplete="email" style={inputStyle} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "oklch(0.63 0.012 260)", fontFamily: "Archivo, sans-serif" }}>
              Password
            </label>
            <input
              id="login-password"
              name="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              style={inputStyle}
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-describedby={error ? "login-error" : undefined}
            />
          </div>

          {error && (
            <p id="login-error" role="alert" className="text-sm" style={{ color: "oklch(0.65 0.20 25)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full py-3 rounded font-bold text-sm mt-2"
            style={{ background: "oklch(0.78 0.18 85)", color: "oklch(0.13 0.012 260)", fontFamily: "Archivo, sans-serif", opacity: pending ? 0.7 : 1 }}
          >
            {pending ? "Please wait…" : mode === "login" ? "Log In" : "Sign Up"}
          </button>
        </form>

        <div className="mt-6 pt-6 text-center" style={{ borderTop: "1px solid oklch(0.26 0.012 260)" }}>
          <p className="text-sm mb-3" style={{ color: "oklch(0.75 0.008 260)" }}>
            {mode === "login" ? "New here? Create your account first." : "Already have an account?"}
          </p>
          <button
            type="button"
            onClick={() => { setError(null); setMode(mode === "login" ? "signup" : "login"); }}
            className="w-full py-3 rounded font-bold text-sm"
            style={{ border: "1px solid oklch(0.78 0.18 85)", color: "oklch(0.78 0.18 85)", fontFamily: "Archivo, sans-serif" }}
          >
            {mode === "login" ? "Sign Up" : "Log In"}
          </button>
        </div>
      </div>
    </main>
  );
}
