import { Link } from 'react-router-dom';
import LegalPage from '../components/legal/LegalPage';

// Forwarded to the owner's inbox by Cloudflare Email Routing. Update LAST_UPDATED
// whenever this page changes.
const CONTACT_EMAIL = 'support@doneyet.app';
const LAST_UPDATED = 'December 1, 2026';

// Plain-language terms of service. The limits quoted here (file sizes, storage, the
// assistant's daily limit) come from the code; if they change, update this page too.
function Terms() {
    return (
        <LegalPage title="Terms of Service" updated={LAST_UPDATED}>
                <p>
                    These terms are the agreement between you and DoneYet? when you use the app at doneyet.app. By
                    creating an account or using the app, you agree to them. How we handle your data is covered
                    separately in our <Link to="/privacy">Privacy Policy</Link>.
                </p>

                <h2>Who can use DoneYet?</h2>
                <ul>
                    <li>You must be at least 13 years old.</li>
                    <li>If you&apos;re under the age of majority where you live, a parent or guardian should agree to these terms with you.</li>
                    <li>One account per person. Keep your password to yourself; you&apos;re responsible for what happens in your account.</li>
                    <li>Tell us right away at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> if you think someone else has used it.</li>
                </ul>

                <h2>Your content</h2>
                <p>
                    Your tasks, notes, drawings, images and PDFs belong to you. You give us permission to store,
                    process and display them only so we can run the app for you: showing them on your devices,
                    sending your reminders, answering you in the assistant, and backing them up to your Google Drive
                    if you turn that on. We don&apos;t claim ownership of anything you add, and we don&apos;t use it for
                    advertising.
                </p>
                <p>Only add content you have the right to use, and keep your own copies of anything important.</p>

                <h2>Things you agree not to do</h2>
                <ul>
                    <li>Use DoneYet? for anything illegal, or to store or share content that is unlawful, harmful or infringes someone else&apos;s rights.</li>
                    <li>Try to get into other people&apos;s accounts or data, or test, probe or break our security.</li>
                    <li>Overload the service, get around its limits, or use bots or scripts to access it.</li>
                    <li>Use the assistant or the contact form to send spam or to generate harmful content.</li>
                    <li>Copy, resell or rebrand the app.</li>
                </ul>

                <h2>The AI assistant</h2>
                <p>
                    The assistant is powered by an AI model and can make mistakes: wrong dates, missed details or
                    suggestions that don&apos;t fit. It only proposes tasks and note edits; nothing is saved until you
                    confirm it. Check its suggestions before relying on them. Each account has a daily limit on
                    assistant messages, and the assistant may be paused if overall use gets too high.
                </p>

                <h2>Reminders and backups</h2>
                <p>
                    We work hard to send reminders on time, but emails can be delayed, filtered as spam or not
                    delivered, and the service can be briefly unavailable. Don&apos;t rely on DoneYet? alone for
                    anything where a missed reminder would cause serious harm.
                </p>
                <p>
                    Google Drive backup copies your notes to your own Drive. It&apos;s a convenience, not a guarantee:
                    keep in mind that it can pause (for example if Google stops accepting the connection) and that
                    some formatting may look different in the copy.
                </p>

                <h2>Limits</h2>
                <ul>
                    <li>Attachments can be images (PNG, JPEG, GIF, WebP) or PDFs, up to 10 MB each and 200 MB per account.</li>
                    <li>We may set other reasonable limits to keep the service fast and affordable for everyone, and we&apos;ll show you when you reach one.</li>
                </ul>

                <h2>Changes to the app</h2>
                <p>
                    DoneYet? is free to use. We&apos;re always improving it, so features may be added, changed or
                    removed. If we ever plan to shut the service down, we&apos;ll give you notice by email at least 30
                    days in advance so you can save your data.
                </p>

                <h2>Ending your account</h2>
                <ul>
                    <li>
                        You can delete your account at any time from <Link to="/account">Account settings</Link>. This
                        permanently deletes your data, as described in the <Link to="/privacy">Privacy Policy</Link>.
                    </li>
                    <li>
                        We may suspend or close an account that breaks these terms or puts the service or other people
                        at risk. Where we reasonably can, we&apos;ll tell you why first and give you a chance to save your data.
                    </li>
                </ul>

                <h2>No warranty</h2>
                <p>
                    DoneYet? is provided &quot;as is&quot; and &quot;as available&quot;. As far as the law allows, we make no
                    promises that it will always be available, error-free or fit for a particular purpose, or that
                    data will never be lost.
                </p>

                <h2>Limitation of liability</h2>
                <p>
                    As far as the law allows, DoneYet? and the people who run it are not liable for indirect or
                    consequential losses, such as missed deadlines, lost grades, lost data or lost profits, arising
                    from your use of the app. Because the app is free, our total liability for any claim is limited
                    to $50. Nothing in these terms limits rights you have under consumer protection laws that
                    can&apos;t be waived.
                </p>

                <h2>Changes to these terms</h2>
                <p>
                    If we change these terms, we&apos;ll update the date at the top of this page. For significant
                    changes, we&apos;ll also let you know by email or in the app before they take effect. If you keep
                    using DoneYet? after that, you accept the new terms; if you don&apos;t agree, you can delete your
                    account.
                </p>

                <h2>Contact</h2>
                <p>
                    Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, or use
                    the <Link to="/contact">contact form</Link>.
                </p>
        </LegalPage>
    );
}

export default Terms;
