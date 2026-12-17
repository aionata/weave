export async function applyContextPolicy(context, baseUrl, recordFailure) {
    const approvedOrigin = new URL(baseUrl).origin;
    const loopback = url => {
        const hostname = url.hostname.toLowerCase();
        return hostname === "localhost" || hostname === "[::1]" || hostname === "::1" || /^127(?:[.][0-9]{1,3}){3}$/.test(hostname);
    };
    await context.route("**/*", async route => {
        const request = route.request();
        const url = new URL(request.url());
        const mutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method());
        if (!loopback(url) || (mutating && url.origin !== approvedOrigin)) {
            const message = `Blocked synthetic request: ${request.method()} ${url.origin}`;
            recordFailure({ kind: "request", message, method: request.method(), origin: url.origin });
            await route.abort("blockedbyclient");
            return;
        }
        await route.continue();
    });
    await context.routeWebSocket(/.*/, async socket => {
        const url = new URL(socket.url());
        if (!loopback(url)) {
            const message = `Blocked synthetic WebSocket: ${url.origin}`;
            recordFailure({ kind: "websocket", message, origin: url.origin });
            await socket.close();
            return;
        }
        socket.connectToServer();
    });
}
