// Open a document the API generates (PDF or HTML) in a new window.
//
// The API only accepts the login token in the Authorization header, which a plain
// window.open('/api/...') or <a href="/api/..."> can't send. So fetch the document
// with $http (which adds the header) and show the result in the window instead.
//
// The window is opened straight away, inside the click, so pop-up blockers allow it;
// it shows "Loading..." until the document arrives.
export default {
    methods: {
        // openApiDocument for a list of ids, sent as `${idName}[]=...`. With no ids (e.g.
        // none of the selected assemblies has a recent test report) there is nothing
        // to print, so say so instead of asking the API for an empty document.
        openApiDocumentFor(path, idName, ids, windowName) {
            if (!ids.length) {
                alert('Nothing to print: none of the selected backflow assemblies has a test report.')
                return Promise.resolve()
            }
            const query = ids.map(id => `${idName}[]=${id}`).join('&')
            return this.openApiDocument(path + (path.includes('?') ? '&' : '?') + query, windowName)
        },
        openApiDocument(path, windowName) {
            const win = window.open('', windowName)
            if (!win) {
                alert('Please allow pop-ups for this site to open the document.')
                return Promise.resolve()
            }
            try {
                win.document.title = 'Loading...'
                win.document.body.textContent = 'Loading...'
            } catch (e) {
                // The window is still showing an earlier document; it gets replaced below.
            }
            return this.$http
                .get(path, { responseType: 'blob' })
                .then(async response => {
                    const blob = response.data
                    if (blob.type.startsWith('text/html')) {
                        // Write HTML into the window (rather than a blob: URL) so its
                        // root-relative links, e.g. the /api/images logo, still resolve.
                        const html = await blob.text()
                        win.document.open()
                        win.document.write(html)
                        win.document.close()
                    } else {
                        win.location.href = URL.createObjectURL(blob)
                    }
                })
                .catch(() => {
                    // The $http interceptor has already reported the error.
                    win.close()
                })
        },
    },
}
