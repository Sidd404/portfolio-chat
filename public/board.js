/* ─── board.js ───
   The board, its panels and everything on them except the assistant.
   Exposes window.board = { show(id), current } for script.js. */

window.board = (function () {
    const { PANELS, resolveRoute } = window.portfolioRoutes;
    const BASE_TITLE = document.title;

    const boardEl = document.getElementById('board');
    const panelsEl = document.getElementById('panels');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let route = null; // null = board
    let returnFocusTo = null;

    const tileFor = (panelId) => boardEl.querySelector(`[data-panel="${panelId}"]`);
    const sameRoute = (a, b) => (a && a.panel) === (b && b.panel) && (a && a.item) === (b && b.item);

    // ─── Rendering ───────────────────────────────────────────────────────
    function render(next) {
        const open = Boolean(next);
        panelsEl.classList.toggle('open', open);
        document.body.classList.toggle('panel-open', open);
        boardEl.inert = open;

        panelsEl.querySelectorAll('.panel').forEach((p) => p.classList.toggle('open', open && p.id === next.panel));
        panelsEl.querySelectorAll('[data-nav]').forEach((a) => {
            if (open && a.dataset.nav === next.panel) {
                a.setAttribute('aria-current', 'page');
                a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.offsetLeft - 16; // phones
            } else a.removeAttribute('aria-current');
        });

        if (!open) {
            document.title = BASE_TITLE;
            return;
        }
        document.title = `${PANELS[next.panel].title} | Siddharth Aswal`;
        if (PANELS[next.panel].switchable) {
            const panel = document.getElementById(next.panel);
            panel.querySelectorAll('.detail').forEach((d) => d.classList.toggle('active', d.id === next.item));
            panel.querySelectorAll('[data-item]').forEach((a) => {
                if (a.dataset.item === next.item) {
                    a.setAttribute('aria-current', 'true');
                    // Keep the chosen tab visible where the list scrolls sideways (phones).
                    a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.offsetLeft - 16;
                } else a.removeAttribute('aria-current');
            });
        }
    }

    // Grows the tile into the panel (and back) where View Transitions exist.
    function animate(from, to, update) {
        if (!document.startViewTransition || reducedMotion.matches || !from || !to) {
            update();
            return;
        }
        from.style.viewTransitionName = 'expand';
        const transition = document.startViewTransition(() => {
            from.style.viewTransitionName = '';
            update();
            to.style.viewTransitionName = 'expand';
        });
        transition.ready.catch(() => {});
        transition.finished.catch(() => {}).then(() => { to.style.viewTransitionName = ''; });
    }

    function flash(el) {
        el.classList.remove('flash');
        void el.offsetWidth; // restart the animation
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 2000);
    }

    // ─── Navigation ──────────────────────────────────────────────────────
    function go(next, { highlight = false, focus = true } = {}) {
        const previous = route;
        const changed = !sameRoute(previous, next);
        route = next;

        const settle = () => {
            if (changed) render(next);
            if (!next) {
                const target = returnFocusTo || (previous && tileFor(previous.panel).querySelector('.tile-link'));
                returnFocusTo = null;
                if (focus && target) target.focus({ preventScroll: true });
                return;
            }
            if (!previous || previous.panel !== next.panel) panelsEl.scrollTop = 0;
            const item = next.item && document.getElementById(next.item);
            if (item && !PANELS[next.panel].switchable) item.scrollIntoView({ block: 'nearest' });
            if (highlight && item) flash(item);
            if (focus && (!previous || previous.panel !== next.panel)) {
                document.querySelector(`#${next.panel} .panel-title`).focus({ preventScroll: true });
            }
        };

        if (!previous && next) animate(tileFor(next.panel), panelsEl, settle);
        else if (previous && !next) animate(panelsEl, tileFor(previous.panel), settle);
        else settle();
    }

    function show(id, options) {
        const next = resolveRoute(id);
        if (!next) return false;
        const hash = `#${id}`;
        if (window.location.hash !== hash) window.history.pushState(null, '', hash);
        go(next, options);
        return true;
    }

    function home() {
        if (!route) return;
        window.history.pushState(null, '', window.location.pathname + window.location.search);
        go(null);
    }

    // Every in-page link goes through the router, so views are linkable and
    // the browser's back button works.
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        if ('home' in link.dataset) {
            e.preventDefault();
            home();
            return;
        }
        const id = link.getAttribute('href').slice(1);
        if (!resolveRoute(id)) return;
        e.preventDefault();
        if (boardEl.contains(link)) returnFocusTo = link;
        show(id);
    });

    const syncFromUrl = () => {
        const next = resolveRoute(window.location.hash);
        if (!sameRoute(route, next)) go(next);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);

    // Esc closes the assistant first (script.js), then the panel.
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && route && !document.body.classList.contains('chat-open')) home();
    });

    // Up/Down moves through a list of roles or projects.
    panelsEl.querySelectorAll('.split-nav').forEach((nav) => {
        nav.addEventListener('keydown', (e) => {
            const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            const links = [...nav.querySelectorAll('a')];
            const next = links[links.indexOf(document.activeElement) + step];
            if (!next) return;
            e.preventDefault();
            next.focus();
            next.click();
        });
    });

    // ─── Results stepper ─────────────────────────────────────────────────
    const results = [...document.querySelectorAll('.result-list li')];
    const count = document.getElementById('result-count');
    let current = 0;
    document.getElementById('result-next').addEventListener('click', () => {
        results[current].classList.remove('active');
        current = (current + 1) % results.length;
        results[current].classList.add('active');
        count.textContent = `${current + 1} of ${results.length}`;
    });

    // ─── Skills: show the work behind one ────────────────────────────────
    const proof = document.getElementById('skill-proof');
    const skillButtons = [...document.querySelectorAll('.skill[data-used]')];
    const make = (tag, text, cls) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (cls) node.className = cls;
        return node;
    };
    skillButtons.forEach((button) => {
        button.addEventListener('click', () => {
            skillButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
            const list = make('ul');
            JSON.parse(button.dataset.used).forEach(({ id, label, note }) => {
                const link = make('a', label);
                link.href = `#${id}`;
                const item = make('li');
                item.append(link, make('span', note));
                list.append(item);
            });
            proof.replaceChildren(make('h3', button.textContent), list);
        });
    });

    // First paint: open the panel named in the URL, without animation.
    const initial = resolveRoute(window.location.hash);
    if (initial) {
        route = initial;
        render(initial);
        const item = initial.item && document.getElementById(initial.item);
        if (item && !PANELS[initial.panel].switchable) item.scrollIntoView({ block: 'nearest' });
    }

    return {
        show,
        home,
        /** Id of the open panel, or null on the board. */
        get current() { return route && route.panel; },
    };
})();
