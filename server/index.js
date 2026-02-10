const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authController = require('./authController');
const facebookService = require('./facebookService');
const tokenStorage = require('./tokenStorage');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));
app.use(cookieParser());
app.use(express.json());

// Auth Route: Receives code from frontend
app.post('/api/auth/facebook', async (req, res) => {
    console.log('Server: Received /api/auth/facebook request');
    const { code } = req.body;
    if (!code) {
        console.log('Server: No code provided');
        return res.status(400).json({ error: 'Code is required' });
    }

    try {
        console.log('Server: Handling login with code...');
        const pages = await authController.handleLogin(code);
        console.log('Server: Login successful, sending response');
        res.json({ success: true, pages });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Saved Pages (For Dashboard after reload)
app.get('/api/pages', (req, res) => {
    const pages = tokenStorage.getAllPages();
    res.json(pages);
});

// Get Stats for a Page
app.get('/api/pages/:pageId/stats', async (req, res) => {
    const { pageId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
        return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const token = tokenStorage.getPageToken(pageId);
    if (!token) {
        return res.status(404).json({ error: 'Page token not found. Please login again.' });
    }

    try {
        const [stats, pageDetails] = await Promise.all([
            facebookService.getFeedStats(pageId, token, startDate, endDate),
            facebookService.getPageDetails(pageId, token)
        ]);

        res.json({ stats, page: pageDetails });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Export All Pages Report
app.get('/api/export', async (req, res) => {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
        return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    try {
        const pages = tokenStorage.getAllPages();
        const pageIds = Object.keys(pages);

        console.log(`Exporting stats for ${pageIds.length} pages...`);

        console.log(`Exporting stats for ${pageIds.length} pages...`);

        const reportData = [];
        const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

        // Process sequentially to avoid rate limits
        for (const pageId of pageIds) {
            const page = pages[pageId];
            console.log(`Processing page: ${page.name} (${pageId})`);

            try {
                // Check if token exists
                if (!page.token) {
                    console.error(`Skipping ${page.name}: No token found`);
                    reportData.push({
                        name: page.name,
                        link: 'No Token',
                        category: 'Error',
                        followers: 0,
                        own: 0,
                        shared: 0,
                        total: 0
                    });
                    continue;
                }

                // Fetch stats and details with a small delay between requests if needed, 
                // but for now we'll do them in parallel per page, but sequential per page. // Wait 300ms between pages
                await delay(300);

                const [stats, details] = await Promise.all([
                    facebookService.getFeedStats(pageId, page.token, startDate, endDate),
                    facebookService.getPageDetails(pageId, page.token)
                ]);

                console.log(`Success ${page.name}: Own=${stats.own}, Shared=${stats.shared}`);

                reportData.push({
                    name: page.name,
                    link: details?.link || 'N/A',
                    category: details?.category || 'N/A',
                    followers: details?.fan_count || 0,
                    own: stats.own || 0,
                    shared: stats.shared || 0,
                    total: stats.total || 0
                });

            } catch (error) {
                console.error(`Error processing page ${page.name}:`, error.response?.data?.error?.message || error.message);
                reportData.push({
                    name: page.name,
                    link: 'Error',
                    category: 'Error',
                    followers: 0,
                    own: 0,
                    shared: 0,
                    total: 0
                });
            }
        }

        // Generate CSV
        const headers = ['Nombre de la Página,Link,Categoría,Seguidores,Contenido Propio,Contenido Compartido,Total\n'];
        const rows = reportData.map(row => {
            // Escape commas in names if necessary
            const safeName = `"${row.name.replace(/"/g, '""')}"`;
            return `${safeName},${row.link},${row.category},${row.followers},${row.own},${row.shared},${row.total}`;
        });

        const csvContent = headers.concat(rows).join('\n');

        res.set('Content-Type', 'text/csv');
        res.set('Content-Disposition', `attachment; filename="reporte_facebook_${startDate}_${endDate}.csv"`);
        res.send(csvContent);

    } catch (error) {
        console.error('Export error:', error);
        res.status(500).json({ error: 'Failed to generate export' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
