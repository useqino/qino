// Sent with every request the build prerenders, with the URL of the build's
// collector for static server function results as its value. The Worker hands
// such a request to TanStack Start rather than serve a file the build is still
// writing.
export const prerenderHeader = "x-qino-prerender";
