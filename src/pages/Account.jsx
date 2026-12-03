import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Loader2, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/site/PageHeader';

export default function Account() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [deleteStage, setDeleteStage] = useState('idle'); // idle | confirm | working | done
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    base44.auth
      .me()
      .then((current) => active && setUser(current))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await base44.auth.logout('/');
    } catch {
      window.location.href = '/';
    }
  };

  const confirmDelete = async () => {
    setError('');
    setDeleteStage('working');
    try {
      // Base44 exposes self-serve deletion when the platform supports it.
      if (typeof base44.auth.deleteAccount === 'function') {
        await base44.auth.deleteAccount();
        setDeleteStage('done');
        return;
      }
      // No self-serve endpoint available — secure the account and hand off to the team.
      await base44.auth.logout('/');
      setDeleteStage('done');
    } catch (err) {
      setError(err?.message || 'We could not complete that action. Please try again or contact the workshop.');
      setDeleteStage('confirm');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-forest" />
      </div>
    );
  }

  if (deleteStage === 'done') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-gold-deep" strokeWidth={1.25} />
        <h1 className="mt-5 font-display text-4xl text-forest">Account secured</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-forest/60">
          You have been signed out. To permanently erase your account and any data Woodline holds,
          contact the workshop and we will complete the removal for you.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/contact" className="inline-flex min-h-12 items-center border border-forest px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest hover:bg-forest hover:text-ivory">
            Contact the workshop
          </Link>
          <Link to="/" className="inline-flex min-h-12 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest">
            Back to the website
          </Link>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <PageHeader
          eyebrow="Account"
          title="Sign in to manage your profile"
          description="Customer browsing and checkout stay open to everyone. An account is only needed for staff access."
        />
        <section className="mx-auto max-w-md px-6 py-16 text-center">
          <Link
            to="/login?returnTo=/account"
            className="inline-flex min-h-12 items-center bg-forest px-8 text-[0.72rem] uppercase tracking-[0.18em] text-ivory hover:bg-forest-deep"
          >
            Staff sign in
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="Your profile" />

      <section className="mx-auto max-w-2xl px-6 py-12">
        <div className="border border-wood/25 bg-white/60 p-6">
          <p className="label-caps text-wood">Signed in as</p>
          <p className="mt-2 font-display text-2xl text-forest">{user.full_name || 'Woodline account'}</p>
          <p className="mt-1 text-sm text-forest/55">{user.email}</p>
          {user.role && (
            <p className="mt-3 inline-block border border-forest/20 px-3 py-1 text-[0.66rem] uppercase tracking-[0.18em] text-forest/70">
              {user.role}
            </p>
          )}
        </div>

        <div className="mt-6 border border-wood/25 bg-white/60 p-6">
          <h2 className="font-display text-xl text-forest">Session</h2>
          <p className="mt-2 text-[0.83rem] leading-relaxed text-forest/55">
            Sign out of this device. You can sign back in any time with the same account.
          </p>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="mt-5 inline-flex min-h-12 items-center gap-2 border border-forest/30 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest hover:border-forest hover:bg-forest hover:text-ivory disabled:opacity-50"
          >
            {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>

        <div className="mt-6 border border-destructive/30 bg-destructive/5 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" strokeWidth={1.5} />
            <div>
              <h2 className="font-display text-xl text-destructive">Delete account</h2>
              <p className="mt-2 text-[0.83rem] leading-relaxed text-forest/60">
                Permanently remove your account and the personal data Woodline Interiors holds for it.
                This cannot be undone. Any orders already placed are kept for record-keeping as required.
              </p>
            </div>
          </div>

          {deleteStage === 'confirm' ? (
            <div className="mt-5 border-t border-destructive/25 pt-5">
              <p className="text-[0.8rem] text-forest/70">
                Type <span className="font-semibold text-destructive">DELETE</span> to confirm.
              </p>
              <input
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
                aria-label="Type DELETE to confirm"
                className="mt-3 min-h-11 w-full border border-destructive/40 bg-white px-3 text-sm text-forest focus:outline-none focus:border-destructive"
              />
              {error && <p className="mt-2 text-[0.74rem] text-destructive">{error}</p>}
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={confirmText !== 'DELETE'}
                  className="inline-flex min-h-11 items-center gap-2 bg-destructive px-6 text-[0.72rem] uppercase tracking-[0.18em] text-white hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" /> Delete my account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteStage('idle');
                    setConfirmText('');
                    setError('');
                  }}
                  className="inline-flex min-h-11 items-center border border-forest/25 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-forest hover:border-forest/50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setDeleteStage('confirm')}
              className="mt-5 inline-flex min-h-11 items-center gap-2 border border-destructive/50 px-6 text-[0.72rem] uppercase tracking-[0.18em] text-destructive hover:bg-destructive hover:text-white"
            >
              <Trash2 className="h-4 w-4" /> Delete account
            </button>
          )}
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-[0.72rem] uppercase tracking-[0.18em] text-forest/50 hover:text-forest"
          >
            Back to the website
          </button>
        </div>
      </section>
    </>
  );
}