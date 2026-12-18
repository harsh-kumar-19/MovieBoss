
module.exports = async (req, res) => {
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { path, ...params } = req.query;

    // Allow only Watchmode API endpoints
    if (
        typeof path !== "string" ||
        !path.startsWith("/v1/") ||
        path.includes("..")
    ) {
        return res.status(400).json({ error: "Invalid API path" });
    }

    try {
        const apiUrl = new URL(`https://api.watchmode.com${path}`);

        for (const [key, value] of Object.entries(params)) {
            if (key !== "apiKey" && typeof value === "string") {
                apiUrl.searchParams.set(key, value);
            }
        }

        apiUrl.searchParams.set(
            "apiKey",
            process.env.WATCHMODE_API_KEY
        );

        const response = await fetch(apiUrl);
        const result = await response.text();

        return res
            .status(response.status)
            .send(result);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Server error"
        });
    }
};
