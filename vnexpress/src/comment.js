load('config.js');

// Ý kiến bạn đọc (API usi-saas của VnExpress): `input` = "articleId|articleType|siteId", `next` = vị trí (offset) lượt kế.
// Mỗi ý kiến: tên, nội dung, "giờ · N thích", trả lời (một cấp) trong `replies`.
var PAGE_SIZE = 25;

function execute(input, next) {
    var parts = String(input || '').split('|');
    var offset = parseInt(next, 10) || 0;
    var response = fetch(COMMENT_URL, {
        method: 'GET',
        headers: { 'Referer': BASE_URL + '/' },
        queries: {
            offset: String(offset), limit: String(PAGE_SIZE), frommobile: '0', sort: 'like', is_onload: '1',
            objectid: parts[0] || '', objecttype: parts[1] || '1', siteid: parts[2] || '1000000'
        }
    });
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + COMMENT_URL);
    var json = response.json();
    var data = (json && json.data) || {};
    // Ý kiến ghim chỉ có ở lượt đầu; bỏ trùng theo `comment_id`.
    var seen = {};
    var items = (offset === 0 ? (data.items_pin || []) : []).concat(data.items || []).filter(function (c) {
        if (seen[c.comment_id]) return false;
        seen[c.comment_id] = true;
        return true;
    });
    var article = (parts[0] || '') + '|' + (parts[1] || '1') + '|' + (parts[2] || '1000000');
    var comments = items.map(function (c) { return toComment(c, article); });
    // `total` = số ý kiến gốc (`totalitem` gồm cả trả lời).
    var total = parseInt(data.total || data.totalitem, 10) || 0;
    var nextOffset = offset + (data.items || []).length;
    return Response.success(comments, (data.items || []).length > 0 && nextOffset < total ? String(nextOffset) : '');
}

function toComment(c, article) {
    var meta = [c.time || ''];
    if (c.userlike) meta.push(c.userlike + ' thích');
    var item = {
        name: c.full_name || 'Bạn đọc',
        content: stripTags(c.content || ''),
        description: meta.filter(function (m) { return m; }).join(' · '),
        avatar: c.avatar_original || c.avatar || ''
    };
    // Trả lời: API chỉ trả `replys.total`, nội dung tải riêng (`reply.js`) ⇒ khoá `reply_source` của Tàng Công Các.
    var replyTotal = (c.replys && parseInt(c.replys.total, 10)) || 0;
    var replyItems = (c.replys && c.replys.items) || [];
    if (replyItems.length) {
        item.replies = replyItems.map(function (r) { return toComment(r, article); });
    } else if (replyTotal > 0 && article) {
        item.reply_count = replyTotal;
        item.reply_source = { input: c.comment_id + '|' + article, script: 'reply.js' };
    }
    return item;
}

function stripTags(html) {
    return String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
