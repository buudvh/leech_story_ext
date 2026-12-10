load('config.js');
load('comment.js');

// Trả lời của một ý kiến (`reply_source` do `comment.js` gắn): `input` = "commentId|articleId|articleType|siteId",
// `next` = vị trí lượt kế.
var REPLY_PAGE_SIZE = 12;
var REPLY_URL = 'https://usi-saas.vnexpress.net/index/getreplay';

function execute(input, next) {
    var parts = String(input || '').split('|');
    var offset = parseInt(next, 10) || 0;
    var response = fetch(REPLY_URL, {
        method: 'GET',
        headers: { 'Referer': BASE_URL + '/' },
        queries: {
            id: parts[0] || '', limit: String(REPLY_PAGE_SIZE), offset: String(offset), cat_id: '',
            objectid: parts[1] || '', objecttype: parts[2] || '1', siteid: parts[3] || '1000000', sort_by: 'like'
        }
    });
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + REPLY_URL);
    var json = response.json();
    var items = (json && json.data && json.data.items) || [];
    var replies = items.map(function (r) { return toComment(r, ''); });
    return Response.success(replies, items.length >= REPLY_PAGE_SIZE ? String(offset + items.length) : '');
}
