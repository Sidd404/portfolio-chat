/* Maps an element id (from the URL hash, a tile, or a chatbot source) to the
   panel that shows it and, where relevant, the item inside that panel.
   Shared by the browser (window.portfolioRoutes) and the Node tests. */
(function (root) {
    // switchable: the panel shows one item at a time (first one by default).
    const PANELS = {
        about: { title: 'About', items: ['contact'], switchable: false },
        experience: {
            title: 'Work',
            items: ['exp-equabli', 'exp-mercor', 'exp-tata-aig', 'exp-ey', 'exp-henceforth'],
            switchable: true,
        },
        projects: { title: 'Projects', items: ['proj-assistant', 'proj-rate-limiter', 'proj-other'], switchable: true },
        skills: { title: 'Skills', items: [], switchable: false },
        'ai-workflow': { title: 'AI workflow', items: [], switchable: false },
    };

    const has = function (id) {
        return Object.prototype.hasOwnProperty.call(PANELS, id);
    };

    /** '#exp-ey' or 'exp-ey' → { panel: 'experience', item: 'exp-ey' }; unknown or empty → null (the board). */
    function resolveRoute(hash) {
        const id = String(hash || '').replace(/^#/, '');
        if (!id) return null;
        if (has(id)) {
            const panel = PANELS[id];
            return { panel: id, item: panel.switchable ? panel.items[0] : null };
        }
        const owner = Object.keys(PANELS).find(function (key) {
            return PANELS[key].items.indexOf(id) !== -1;
        });
        return owner ? { panel: owner, item: id } : null;
    }

    const api = { PANELS: PANELS, resolveRoute: resolveRoute };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.portfolioRoutes = api;
})(this);
