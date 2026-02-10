// facebookService.js - Handles Graph API calls for feed and stats
const axios = require('axios');
const { isWithinInterval, parseISO } = require('date-fns');

const FB_API_VERSION = 'v18.0';
const BASE_URL = `https://graph.facebook.com/${FB_API_VERSION}`;

const fetchFeedPage = async (pageId, accessToken, nextUrl = null) => {
    const url = nextUrl || `${BASE_URL}/${pageId}/feed`;
    const params = nextUrl ? {} : {
        access_token: accessToken,
        fields: 'id,message,created_time,status_type,parent_id',
        limit: 100
    };

    const response = await axios.get(url, { params });
    return response.data;
};

const classifyPost = (post) => {
    // Logic: 
    // Shared: status_type == 'shared_story' OR has parent_id
    // Own: added_photos, added_video, mobile_status_update, created_note, etc. AND no parent_id

    if (post.status_type === 'shared_story' || post.parent_id) {
        return 'shared';
    }
    return 'own';
};

const getFeedStats = async (pageId, accessToken, startDateStr, endDateStr) => {
    let ownCount = 0;
    let sharedCount = 0;
    let hasNext = true;
    let nextUrl = null;

    const startDate = parseISO(startDateStr);
    const endDate = parseISO(endDateStr);

    // Safety limit to prevent infinite loops during dev
    let pagesFetched = 0;
    const MAX_PAGES = 50;

    while (hasNext && pagesFetched < MAX_PAGES) {
        try {
            const data = await fetchFeedPage(pageId, accessToken, nextUrl);
            const posts = data.data;

            if (!posts || posts.length === 0) {
                break;
            }

            for (const post of posts) {
                const postDate = parseISO(post.created_time);

                // Optimization: If post is older than startDate, we can stop (assuming chronological order, 
                // but FB feed uses "hot" ranking sometimes, though /feed usually behaves chronologically. 
                // Safest to check all or use 'since'/'until' params in API if possible. 
                // For now, let's filter purely client-side but stop if we go *too* far back? 
                // Actually /feed returns reverse chronologically usually. 
                if (postDate < startDate) {
                    hasNext = false; // Stop if we passed the start date (assuming reverse chrono)
                    break;
                }

                if (isWithinInterval(postDate, { start: startDate, end: endDate })) {
                    const type = classifyPost(post);
                    if (type === 'own') ownCount++;
                    else sharedCount++;
                }
            }

            if (data.paging && data.paging.next && hasNext) {
                nextUrl = data.paging.next;
                pagesFetched++;
            } else {
                hasNext = false;
            }
        } catch (error) {
            console.error('Error fetching feed:', error.message);
            hasNext = false;
        }
    }

    return {
        own: ownCount,
        shared: sharedCount,
        total: ownCount + sharedCount
    };
};

const getPageDetails = async (pageId, accessToken) => {
    try {
        console.log(`Fetching details for page ${pageId}...`);
        const response = await axios.get(`${BASE_URL}/${pageId}`, {
            params: {
                access_token: accessToken,
                fields: 'name,picture.width(200).height(200),fan_count,category,link'
            }
        });
        console.log('Page details fetched:', response.data.name);
        return response.data;
    } catch (error) {
        console.error('Error fetching page details for ID:', pageId);
        console.error('Error message:', error.message);
        if (error.response) {
            console.error('Error data:', JSON.stringify(error.response.data, null, 2));
        }
        return null;
    }
};

module.exports = {
    getFeedStats,
    getPageDetails
};
