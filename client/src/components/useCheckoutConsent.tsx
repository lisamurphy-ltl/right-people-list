import { useRef } from "react";

type Choice = { email: string; cart_consent: boolean };

export function useCheckoutConsent(email?: string | null) {
  const ref = useRef<HTMLDialogElement>(null);
  const next = useRef<((choice: Choice) => void) | null>(null);
  function askCheckout(action: (choice: Choice) => void) {
    next.current = action;
    ref.current?.showModal();
  }
  const checkoutDialog = (
    <dialog ref={ref} aria-label="Checkout" className="m-auto max-w-sm rounded-lg p-6" onClose={() => {
      next.current = null;
      ref.current?.querySelector("form")?.reset();
    }}>
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        const choice = new FormData(event.currentTarget);
        const action = next.current;
        next.current = null;
        ref.current?.close();
        if (email) action?.({ email, cart_consent: choice.has("cart_consent") });
      }}>
        <label className="block">Checkout email
          <input className="block w-full" type="email" readOnly value={email ?? ""} />
        </label>
        {!email && <p role="alert">Sign in with an email address to check out.</p>}
        <label className="block">
          <input type="checkbox" name="cart_consent" autoComplete="off" /> Email me up to three reminders about this checkout if I don’t finish. I can opt out at any time.
        </label>
        <button type="submit" className="mr-4 font-bold" disabled={!email}>Continue to Stripe</button>
        <button type="button" onClick={() => ref.current?.close()}>Cancel</button>
      </form>
    </dialog>
  );
  return { askCheckout, checkoutDialog };
}
