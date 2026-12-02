import { useEffect, useRef, useState } from 'react';
import AuthLayout from '../auth/AuthLayout';
import './LegalPage.css';

// Turns a heading into a link target, e.g. "Who can use DoneYet?" -> "who-can-use-doneyet".
function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Shared shell for the long-form legal pages (Privacy Policy, Terms of Service).
// On wide screens the sections are listed in a sticky menu beside the text, which
// keeps the text at a comfortable line length; on narrow screens it's one column.
// The menu is built from the page's <h2> headings, so pages only write their content.
function LegalPage({ title, updated, children }) {
    const articleRef = useRef(null);
    const [sections, setSections] = useState([]);
    const [activeId, setActiveId] = useState('');

    // Give each section heading an id and list it in the menu.
    useEffect(() => {
        const headings = [...articleRef.current.querySelectorAll('h2')];
        headings.forEach((heading) => {
            if (!heading.id) heading.id = slugify(heading.textContent);
        });
        setSections(headings.map((heading) => ({ id: heading.id, title: heading.textContent })));

        // Highlight the section being read: the last heading near the top of the screen.
        // A section picked from the menu stays highlighted while its heading is on screen,
        // since the last few sections can't scroll all the way to the top.
        let picked = null;
        const update = () => {
            if (picked) {
                const top = picked.getBoundingClientRect().top;
                if (top >= 0 && top < window.innerHeight) {
                    setActiveId(picked.id);
                    return;
                }
                picked = null;
            }
            let current = headings[0]?.id || '';
            for (const heading of headings) {
                if (heading.getBoundingClientRect().top <= 120) current = heading.id;
            }
            setActiveId(current);
        };
        const pick = () => {
            picked = headings.find((heading) => `#${heading.id}` === decodeURIComponent(window.location.hash)) || null;
            update();
        };
        // A link straight to a section (e.g. /terms#limits) arrives before the headings
        // have ids, so the browser can't scroll there itself; do it once they exist.
        const target = window.location.hash && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
        if (target) target.scrollIntoView();

        pick();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('hashchange', pick);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('hashchange', pick);
        };
    }, []);

    return (
        <AuthLayout wide>
            <div className="auth-card legal-page">
                {sections.length > 0 && (
                    <nav className="legal-toc" aria-label="On this page">
                        <p className="legal-toc-title">On this page</p>
                        <ol>
                            {sections.map((section) => (
                                <li key={section.id}>
                                    <a
                                        href={`#${section.id}`}
                                        aria-current={section.id === activeId ? 'location' : undefined}
                                    >
                                        {section.title}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>
                )}

                <article className="legal" ref={articleRef}>
                    <h1>{title}</h1>
                    <p className="legal-updated">Last updated {updated}</p>
                    {children}
                </article>
            </div>
        </AuthLayout>
    );
}

export default LegalPage;
