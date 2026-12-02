import { Link } from 'react-router-dom';
import LegalPage from '../components/legal/LegalPage';

// Forwarded to the owner's inbox by Cloudflare Email Routing. Update LAST_UPDATED
// whenever this page changes.
const CONTACT_EMAIL = 'support@doneyet.app';
const LAST_UPDATED = 'December 1, 2026';

// Terms of service, written in conventional terms-of-service language. The limits quoted
// here (file types, sizes, storage) come from the code; if they change, update this page.
// The disclaimer and liability sections are in capitals on purpose: disclaimers are
// conventionally made conspicuous so they are enforceable.
function Terms() {
    const contact = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

    return (
        <LegalPage title="Terms of Service" updated={LAST_UPDATED}>
                <p>
                    These Terms of Service (the &quot;Terms&quot;) govern your access to and use of the DoneYet? website
                    at doneyet.app, its web app and any related services (together, the &quot;Service&quot;), operated by
                    DoneYet? (&quot;DoneYet?&quot;, &quot;we&quot;, &quot;us&quot; or &quot;our&quot;). By creating an account or otherwise
                    accessing or using the Service, you agree to be bound by these Terms. If you do not agree to these
                    Terms, do not use the Service.
                </p>
                <p>
                    Our <Link to="/privacy">Privacy Policy</Link> explains how we collect, use and share personal
                    information, and forms part of these Terms.
                </p>

                <h2>Eligibility</h2>
                <p>
                    You must be at least 13 years old to use the Service. If you are under the age of majority in your
                    jurisdiction, you may use the Service only with the consent of a parent or legal guardian who
                    agrees to these Terms on your behalf. By using the Service, you represent and warrant that you meet
                    these requirements.
                </p>

                <h2>Your account</h2>
                <p>
                    You must provide accurate information when you create an account and keep it up to date. You may
                    hold only one account. You are responsible for keeping your password confidential and for all
                    activity that occurs under your account. You must notify us immediately at {contact} if you
                    become aware of any unauthorized access to or use of your account. We are not liable for any loss
                    resulting from unauthorized use of your account where you have failed to keep your credentials
                    secure.
                </p>

                <h2>Your content</h2>
                <p>
                    &quot;Your Content&quot; means the tasks, lists, notes, drawings, images, PDFs and any other material
                    you submit to the Service. As between you and us, you retain all rights in and ownership of Your
                    Content.
                </p>
                <p>
                    You grant us a worldwide, non-exclusive, royalty-free license to host, store, reproduce, process,
                    transmit and display Your Content solely for the purpose of operating and providing the Service to
                    you, including sending your reminders, responding to your requests to the AI assistant, and
                    backing up Your Content to your Google Drive if you enable that feature. This license ends when Your
                    Content is deleted from the Service, except that residual copies may remain in our system backups
                    for a limited period until they are overwritten. We do not use Your Content for advertising.
                </p>
                <p>
                    You represent and warrant that you own or have all rights necessary to submit Your Content and to
                    grant the license above, and that Your Content does not violate these Terms or any applicable law.
                    You are solely responsible for Your Content and for maintaining your own copies of it.
                </p>

                <h2>Acceptable use</h2>
                <p>You agree not to, and not to attempt to:</p>
                <ul>
                    <li>use the Service for any unlawful purpose, or to store, transmit or share content that is unlawful, harmful, harassing, or infringes or misappropriates any third party&apos;s rights;</li>
                    <li>access or attempt to access another user&apos;s account or data without authorization;</li>
                    <li>probe, scan or test the vulnerability of the Service, or breach or circumvent any security or authentication measure;</li>
                    <li>interfere with or disrupt the Service, impose an unreasonable load on its infrastructure, or circumvent any usage limit;</li>
                    <li>access the Service by automated means, including bots, scrapers or scripts, except through features we provide;</li>
                    <li>use the AI assistant or the contact form to send spam or to generate unlawful or harmful content;</li>
                    <li>copy, modify, distribute, sell, lease, rebrand, reverse engineer or create derivative works of the Service, except as permitted by law; or</li>
                    <li>assist or encourage anyone else to do any of the above.</li>
                </ul>

                <h2>The AI assistant</h2>
                <p>
                    The Service includes an assistant powered by a third-party artificial intelligence model. Output
                    generated by the assistant may be inaccurate, incomplete or unsuitable for your purposes. The
                    assistant only proposes tasks and note edits, and nothing is saved until you confirm it. You are
                    responsible for reviewing any output before relying on it. Assistant output does not constitute
                    professional advice of any kind. We may limit the number of assistant requests per account and
                    may suspend the assistant at any time.
                </p>

                <h2>Reminders and backups</h2>
                <p>
                    Reminders are delivered by email and may be delayed, filtered or not delivered, including for
                    reasons outside our control. The Service may also be unavailable from time to time. You should not
                    rely on the Service as your sole means of being reminded of any matter where a missed or late
                    reminder could result in loss or harm.
                </p>
                <p>
                    Google Drive backup is provided as a convenience only. Backups may be interrupted, for example if
                    Google revokes or stops accepting the connection, and backed-up copies may not preserve all
                    formatting. We do not guarantee that any backup will be complete or current.
                </p>

                <h2>Third-party services</h2>
                <p>
                    The Service relies on and may link to services provided by third parties, including Google Drive
                    and the provider of the AI assistant. Your use of a third-party service is subject to that third
                    party&apos;s own terms and policies. We do not control and are not responsible for any third-party
                    service.
                </p>

                <h2>Usage limits</h2>
                <ul>
                    <li>Attachments must be images (PNG, JPEG, GIF or WebP) or PDF files, no larger than 10 MB each, with a total of 200 MB per account.</li>
                    <li>We may impose other reasonable limits on use of the Service, and will indicate in the Service when you reach a limit.</li>
                </ul>

                <h2>Intellectual property</h2>
                <p>
                    Excluding Your Content, the Service and all software, designs, text, graphics, logos and other
                    materials in it are owned by us or our licensors and are protected by intellectual property laws.
                    Subject to these Terms, we grant you a limited, personal, non-exclusive, non-transferable,
                    revocable license to access and use the Service for your own personal use. All rights not
                    expressly granted to you are reserved.
                </p>
                <p>
                    If you send us feedback or suggestions about the Service, you agree that we may use them without
                    restriction or obligation to you.
                </p>

                <h2>Changes to the Service</h2>
                <p>
                    The Service is currently provided free of charge. We may add, modify or remove features of the
                    Service at any time. If we decide to discontinue the Service entirely, we will give you at least 30
                    days&apos; notice by email so that you can export or save Your Content.
                </p>

                <h2>Termination</h2>
                <p>
                    You may stop using the Service and delete your account at any time from{' '}
                    <Link to="/account">Account settings</Link>. Deleting your account permanently deletes Your
                    Content, as described in the Privacy Policy.
                </p>
                <p>
                    We may suspend or terminate your access to the Service if you breach these Terms, if your use
                    creates risk or possible legal exposure for us or others, or if required by law. Where reasonably
                    practicable, we will notify you beforehand and give you an opportunity to save Your Content.
                </p>
                <p>
                    Any provisions of these Terms that by their nature should survive termination will survive,
                    including the sections on Your Content (as to your warranties), Intellectual property, Disclaimer
                    of warranties, Limitation of liability, Indemnification and General.
                </p>

                <h2>Disclaimer of warranties</h2>
                <p>
                    THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot;, WITHOUT WARRANTIES OF ANY KIND. TO THE
                    MAXIMUM EXTENT PERMITTED BY LAW, WE DISCLAIM ALL WARRANTIES, WHETHER EXPRESS, IMPLIED OR STATUTORY,
                    INCLUDING ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE AND
                    NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, TIMELY, SECURE OR
                    ERROR-FREE, THAT REMINDERS WILL BE DELIVERED, THAT ANY OUTPUT OF THE AI ASSISTANT WILL BE ACCURATE,
                    OR THAT YOUR CONTENT WILL NOT BE LOST OR CORRUPTED.
                </p>

                <h2>Limitation of liability</h2>
                <p>
                    TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT WILL DONEYET? OR THE PEOPLE WHO OPERATE IT BE
                    LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY OR PUNITIVE DAMAGES, OR FOR
                    ANY LOSS OF PROFITS, REVENUE, DATA, GOODWILL OR OPPORTUNITY, ARISING OUT OF OR RELATING TO THESE
                    TERMS OR YOUR USE OF, OR INABILITY TO USE, THE SERVICE, WHETHER BASED IN CONTRACT, TORT (INCLUDING
                    NEGLIGENCE), STRICT LIABILITY OR ANY OTHER LEGAL THEORY, EVEN IF WE HAVE BEEN ADVISED OF THE
                    POSSIBILITY OF SUCH DAMAGES.
                </p>
                <p>
                    TO THE MAXIMUM EXTENT PERMITTED BY LAW, OUR TOTAL AGGREGATE LIABILITY FOR ALL CLAIMS ARISING OUT OF
                    OR RELATING TO THESE TERMS OR THE SERVICE WILL NOT EXCEED THE GREATER OF (A) THE AMOUNT YOU PAID US
                    FOR THE SERVICE IN THE TWELVE (12) MONTHS BEFORE THE EVENT GIVING RISE TO THE CLAIM, OR (B) ONE
                    HUNDRED U.S. DOLLARS (US$100).
                </p>
                <p>
                    Some jurisdictions do not allow the exclusion or limitation of certain warranties or damages, so
                    some of the above may not apply to you. Nothing in these Terms excludes or limits any liability
                    that cannot be excluded or limited under applicable law, or any rights you have as a consumer that
                    cannot be waived.
                </p>

                <h2>Indemnification</h2>
                <p>
                    To the extent permitted by law, you agree to indemnify and hold harmless DoneYet? and the people
                    who operate it from any claims, liabilities, damages, losses and expenses, including reasonable
                    legal fees, arising out of or relating to Your Content, your use of the Service in breach of these
                    Terms, or your violation of any law or the rights of any third party.
                </p>

                <h2>Changes to these Terms</h2>
                <p>
                    We may revise these Terms from time to time. When we do, we will update the &quot;Last updated&quot; date
                    at the top of this page. If a change is material, we will notify you by email or through the
                    Service before it takes effect. Your continued use of the Service after the revised Terms take
                    effect constitutes your acceptance of them. If you do not agree to the revised Terms, you must stop
                    using the Service and may delete your account.
                </p>

                <h2>General</h2>
                <ul>
                    <li><strong>Entire agreement.</strong> These Terms, together with the Privacy Policy, are the entire agreement between you and us regarding the Service and supersede any prior agreements.</li>
                    <li><strong>Severability.</strong> If any provision of these Terms is held to be invalid or unenforceable, that provision will be enforced to the maximum extent permissible and the remaining provisions will remain in full force and effect.</li>
                    <li><strong>No waiver.</strong> Our failure to enforce any right or provision of these Terms will not be considered a waiver of that right or provision.</li>
                    <li><strong>Assignment.</strong> You may not assign or transfer these Terms without our prior written consent. We may assign these Terms in connection with a transfer of the Service.</li>
                </ul>

                <h2>Contact us</h2>
                <p>
                    If you have any questions about these Terms, contact us at {contact} or through our{' '}
                    <Link to="/contact">contact form</Link>.
                </p>
        </LegalPage>
    );
}

export default Terms;
