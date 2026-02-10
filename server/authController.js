// authController.js - Handles Facebook OAuth flow and token management
const axios = require('axios');
const tokenStorage = require('./tokenStorage');
require('dotenv').config();

const FB_API_VERSION = 'v18.0';
const BASE_URL = `https://graph.facebook.com/${FB_API_VERSION}`;

// 1. Exchange Code for Short-Lived User Token
const getShortLivedToken = async (code) => {
    try {
        const response = await axios.get(`${BASE_URL}/oauth/access_token`, {
            params: {
                client_id: process.env.FACEBOOK_APP_ID,
                client_secret: process.env.FACEBOOK_APP_SECRET,
                redirect_uri: process.env.FACEBOOK_CALLBACK_URL,
                code: code
            }
        });
        return response.data.access_token;
    } catch (error) {
        console.error('Error getting short-lived token:', error.response ? error.response.data : error.message);
        throw new Error('Failed to get short-lived token');
    }
};

// 2. Exchange Short-Lived for Long-Lived User Token (60 days)
const getLongLivedToken = async (shortLivedToken) => {
    try {
        const response = await axios.get(`${BASE_URL}/oauth/access_token`, {
            params: {
                grant_type: 'fb_exchange_token',
                client_id: process.env.FACEBOOK_APP_ID,
                client_secret: process.env.FACEBOOK_APP_SECRET,
                fb_exchange_token: shortLivedToken
            }
        });
        return response.data.access_token;
    } catch (error) {
        console.error('Error getting long-lived token:', error.response ? error.response.data : error.message);
        throw new Error('Failed to get long-lived token');
    }
};

// 3. Get Page Tokens (Permanent if gotten with Long-Lived User Token)
const getAndSavePageTokens = async (longLivedToken) => {
    try {
        const response = await axios.get(`${BASE_URL}/me/accounts`, {
            params: {
                access_token: longLivedToken,
                limit: 100 // Adjust if user manages more pages
            }
        });

        const pages = response.data.data;
        pages.forEach(page => {
            tokenStorage.savePageToken(page.id, page.name, page.access_token);
        });

        return pages.map(p => ({ id: p.id, name: p.name }));
    } catch (error) {
        console.error('Error getting page tokens:', error.response ? error.response.data : error.message);
        throw new Error('Failed to fetch pages');
    }
};

const handleLogin = async (code) => {
    console.log('Starting login flow with code...');
    const shortToken = await getShortLivedToken(code);
    console.log('Got short-lived token.');
    const longToken = await getLongLivedToken(shortToken);
    console.log('Escalated to long-lived token.');
    const pages = await getAndSavePageTokens(longToken);
    console.log(`Saved tokens for ${pages.length} pages.`);
    return pages;
};

module.exports = {
    handleLogin,
    getShortLivedToken,
    getLongLivedToken,
    getAndSavePageTokens
};
