import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordChecklist from '../components/auth/PasswordChecklist';
import { PASSWORD_MAX_LENGTH, passwordMeetsRules } from '../auth/passwordRules';
import { changePassword, deleteAccount, updateName } from '../api/account';

const NAME_MAX_LENGTH = 100;

// "Your details": the name can be changed; the email is fixed (a different address
// means a different account).
function DetailsSection() {
    const { user, authFetch, updateSession } = useAuth();
    const [name, setName] = useState(user?.name ?? '');
    const [status, setStatus] = useState('idle'); // idle | saving | saved
    const [error, setError] = useState('');

    const trimmed = name.trim();
    const changed = trimmed !== (user?.name ?? '');

    async function handleSubmit(e) {
        e.preventDefault();
        if (!trimmed || !changed) return;
        setStatus('saving');
        setError('');
        try {
            const data = await updateName(authFetch, trimmed);
            updateSession({ user: data.user });
            setName(data.user.name);
            setStatus('saved');
        } catch (err) {
            setError(err.message);
            setStatus('idle');
        }
    }

    return (
        <section className="account-section" aria-labelledby="account-details-heading">
            <h2 id="account-details-heading">Your details</h2>
            {/* Plain text, not a field: the email can't be edited, so nothing suggests it can. */}
            <dl className="account-email">
                <dt>Email</dt>
                <dd>{user?.email}</dd>
            </dl>
            <p className="auth-hint">To use a different email, create a new account.</p>
            <form className="auth-form" onSubmit={handleSubmit}>
                <label htmlFor="account-name">Name</label>
                <input
                    id="account-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    maxLength={NAME_MAX_LENGTH}
                    onChange={(e) => { setName(e.target.value); setStatus('idle'); }}
                    required
                />
                {error && <p className="auth-error" role="alert">{error}</p>}
                {status === 'saved' && <p className="auth-notice" role="status">Your name has been updated.</p>}
                <button type="submit" disabled={!trimmed || !changed || status === 'saving'}>
                    {status === 'saving' ? 'Saving...' : 'Save name'}
                </button>
            </form>
        </section>
    );
}

// "Password": change it with the current one. Other devices are logged out; this one
// stays signed in with the new session the server returns.
function PasswordSection() {
    const { authFetch, updateSession } = useAuth();
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [status, setStatus] = useState('idle'); // idle | saving | saved
    const [error, setError] = useState('');

    const mismatch = confirm !== '' && next !== confirm;
    const canSubmit = current && passwordMeetsRules(next) && next === confirm && status !== 'saving';

    function edit(setter) {
        return (e) => { setter(e.target.value); setStatus('idle'); };
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!canSubmit) return;
        setStatus('saving');
        setError('');
        try {
            const data = await changePassword(authFetch, current, next);
            updateSession({ accessToken: data.accessToken });
            setCurrent('');
            setNext('');
            setConfirm('');
            setStatus('saved');
        } catch (err) {
            setError(err.message);
            setStatus('idle');
        }
    }

    return (
        <section className="account-section" aria-labelledby="account-password-heading">
            <h2 id="account-password-heading">Password</h2>
            <p>Changing your password logs you out on your other devices. You&apos;ll stay logged in here.</p>
            <form className="auth-form" onSubmit={handleSubmit}>
                <label htmlFor="current-password">Current password</label>
                <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={current}
                    maxLength={PASSWORD_MAX_LENGTH}
                    onChange={edit(setCurrent)}
                    required
                />
                <label htmlFor="new-password">New password</label>
                <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    aria-describedby="password-rules"
                    value={next}
                    maxLength={PASSWORD_MAX_LENGTH}
                    onChange={edit(setNext)}
                    required
                />
                <PasswordChecklist id="password-rules" password={next} />
                <label htmlFor="confirm-new-password">Confirm new password</label>
                <input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    maxLength={PASSWORD_MAX_LENGTH}
                    onChange={edit(setConfirm)}
                    aria-invalid={mismatch}
                    required
                />
                {mismatch && <p className="auth-hint auth-hint--error">The passwords don&apos;t match.</p>}
                {error && <p className="auth-error" role="alert">{error}</p>}
                {status === 'saved' && (
                    <p className="auth-notice" role="status">
                        Your password has been changed. You&apos;ve been logged out on your other devices.
                    </p>
                )}
                <button type="submit" disabled={!canSubmit}>
                    {status === 'saving' ? 'Saving...' : 'Change password'}
                </button>
                <p className="auth-hint">
                    Forgot your current password? <Link to="/forgot-password">Send yourself a reset link</Link>.
                </p>
            </form>
        </section>
    );
}

// Account settings: name, password, and permanently deleting the account.
function Account() {
    const { authFetch, clearSession } = useAuth();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirmed, setConfirmed] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    async function handleDelete(e) {
        e.preventDefault();
        if (!confirmed || !password) return;
        setIsDeleting(true);
        setError('');
        try {
            await deleteAccount(authFetch, password);
            // The server already ended the session and cleared its cookie.
            clearSession();
            navigate('/', { replace: true });
        } catch (err) {
            setError(err.message);
            setIsDeleting(false);
        }
    }

    return (
        <AuthLayout wide>
            <div className="auth-card account-page">
                <h1>Account</h1>
                <p className="auth-subtitle">
                    <Link to="/dashboard">← Back to your dashboard</Link>
                </p>

                {/* Two columns on wide screens (details | password, then delete across
                    the bottom); one column on narrow ones. */}
                <div className="account-sections">
                <DetailsSection />
                <PasswordSection />

                <section className="account-section account-danger" aria-labelledby="account-delete-heading">
                    <div className="account-danger-intro">
                        <h2 id="account-delete-heading">Delete account</h2>
                        <p>
                            This permanently deletes your account, all of your tasks and lists, notes and
                            attachments, scheduled reminders, and your assistant chat history. It can't be undone.
                        </p>
                    </div>
                    <form className="auth-form" onSubmit={handleDelete}>
                        <label htmlFor="delete-password">Enter your password to confirm</label>
                        <input
                            id="delete-password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <label className="account-confirm">
                            <input
                                type="checkbox"
                                checked={confirmed}
                                onChange={(e) => setConfirmed(e.target.checked)}
                            />
                            {' '}I understand this deletes everything permanently
                        </label>
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        <button type="submit" className="danger-button" disabled={!confirmed || !password || isDeleting}>
                            {isDeleting ? 'Deleting...' : 'Delete my account'}
                        </button>
                    </form>
                </section>
                </div>
            </div>
        </AuthLayout>
    );
}

export default Account;
