/* Minimal server-sent-events parser for fetch() streams.
   feed(text) accepts arbitrary chunks; onEvent(name, data) fires once per
   complete event, with JSON data parsed when possible.
   Shared by the browser (window.createSseParser) and the Node tests. */
(function (root) {
    function createSseParser(onEvent) {
        let buffer = '';
        return function feed(text) {
            buffer += text;
            let boundary;
            while ((boundary = buffer.search(/\r?\n\r?\n/)) !== -1) {
                const raw = buffer.slice(0, boundary);
                buffer = buffer.slice(boundary).replace(/^\r?\n\r?\n/, '');
                let event = 'message';
                const data = [];
                raw.split(/\r?\n/).forEach(function (line) {
                    if (line.indexOf('event:') === 0) event = line.slice(6).trim();
                    else if (line.indexOf('data:') === 0) data.push(line.slice(5).replace(/^ /, ''));
                });
                if (!data.length) continue;
                const joined = data.join('\n');
                let payload;
                try {
                    payload = JSON.parse(joined);
                } catch (e) {
                    payload = joined;
                }
                onEvent(event, payload);
            }
        };
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = { createSseParser: createSseParser };
    else root.createSseParser = createSseParser;
})(this);
