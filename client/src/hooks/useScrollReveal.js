import { useEffect, useRef } from 'react';

// Reveals every [data-reveal] element inside the returned ref as it scrolls into view,
// by adding .is-in once (it never hides again). The root only gets .reveal-on when this
// runs and the visitor allows motion, so without JS or with reduced motion everything
// is simply visible.
export default function useScrollReveal() {
    const rootRef = useRef(null);

    useEffect(() => {
        const root = rootRef.current;
        if (!root || typeof IntersectionObserver === 'undefined') return undefined;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

        const targets = root.querySelectorAll('[data-reveal]');
        const pending = new Set(targets);
        const reveal = (el) => {
            el.classList.add('is-in');
            pending.delete(el);
            observer.unobserve(el);
        };
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) reveal(entry.target);
                });
                // A fast jump (an anchor link, a restored scroll position) can carry the
                // page past elements without them ever intersecting; show those too, so
                // nothing is left hidden above the reader.
                pending.forEach((el) => {
                    if (el.getBoundingClientRect().bottom < 0) reveal(el);
                });
            },
            // Start a little before the element's top reaches the bottom 10% of the screen.
            { rootMargin: '0px 0px -10% 0px', threshold: 0.01 },
        );

        root.classList.add('reveal-on');
        targets.forEach((el) => observer.observe(el));

        return () => {
            observer.disconnect();
            root.classList.remove('reveal-on');
        };
    }, []);

    return rootRef;
}
