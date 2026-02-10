// tokenStorage.js - Simple JSON persistence
const fs = require('fs');
const path = require('path');

const STORAGE_FILE = path.join(__dirname, 'tokens.json');

// Initialize storage if not exists
if (!fs.existsSync(STORAGE_FILE)) {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify({ pages: {} }, null, 2));
}

const savePageToken = (pageId, pageName, token) => {
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE));
    data.pages[pageId] = { name: pageName, token, updatedAt: new Date().toISOString() };
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(data, null, 2));
};

const getPageToken = (pageId) => {
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE));
    return data.pages[pageId] ? data.pages[pageId].token : null;
};

const getAllPages = () => {
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE));
    return Object.keys(data.pages).map(id => ({ id, ...data.pages[id] }));
};

module.exports = {
    savePageToken,
    getPageToken,
    getAllPages
};
