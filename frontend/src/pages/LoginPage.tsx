import { ArrowRight, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '@/app/providers';
import { backendApi } from '@/lib/backend-api';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('operator@relaydesk.local');
  const [password, setPassword] = useState('relaydesk-demo');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const user = await backendApi.login(email, password);
      login(user);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden border border-stone-200 bg-white lg:grid-cols-[minmax(0,0.58fr)_minmax(420px,0.42fr)]">
        <section className="flex flex-col justify-between border-b border-stone-200 bg-[#f7f7f8] px-6 py-6 lg:border-b-0 lg:border-r lg:px-8 lg:py-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-stone-400">RelayDesk</p>
            <h1 className="mt-4 max-w-xl text-3xl font-semibold tracking-[-0.04em] text-stone-950">
              Customer inquiry automation workspace
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-stone-600">
              Connects to the live backend API and surfaces the operational queue, reply review flow, analytics, and knowledge base in one workspace.
            </p>
          </div>

          <div className="grid gap-5 border-t border-stone-200 pt-6 sm:grid-cols-3">
            {[
              ['Inbox', 'Messenger, Instagram, and web chat'],
              ['Review', 'Approve, edit, regenerate, escalate'],
              ['Analytics', 'Queue pressure and automation quality'],
            ].map(([title, description]) => (
              <div key={title}>
                <p className="text-sm font-medium text-stone-900">{title}</p>
                <p className="mt-2 text-sm leading-6 text-stone-500">{description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-8 sm:px-8">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-3">
              <div className="rounded-md border border-stone-200 bg-white p-3 text-[var(--brand)]">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <p className="text-lg font-semibold text-stone-900">Sign in</p>
                <p className="text-sm text-stone-500">Start a local session against the backend API</p>
              </div>
            </div>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Work email</span>
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-stone-700">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>

              {error ? <p className="text-sm text-rose-600">{error}</p> : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--brand)] px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
              >
                {isSubmitting ? 'Signing in...' : 'Enter workspace'}
                <ArrowRight className="size-4" />
              </button>
            </form>

            <div className="mt-6 border border-stone-200 bg-[#f7f7f8] px-4 py-4 text-sm text-stone-600">
              This login does not use a backend auth system yet. It checks backend availability, resolves the active business context, and opens a local operator session for the dashboard.
            </div>

            <Link
              to="/website-chat"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--brand)]"
            >
              Open live website chat
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
