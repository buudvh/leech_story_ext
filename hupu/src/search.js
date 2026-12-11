load('config.js');

// Tìm chủ đề (/search?q=…&page=n). Kết quả nằm trong `window.$$data.searchRes` của trang; chỉ lấy mục loại bài viết.
function execute(key, page) {
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var url = BASE_URL + '/search?q=' + encodeURIComponent(String(key || '').trim()) + '&page=' + n;
    var result = loadText(url);
    if (result.error) return result.error;
    var text = result.text;
    var at = text.indexOf('window.$$data');
    var brace = at >= 0 ? text.indexOf('{', at) : -1;
    var data = brace >= 0 ? jsonObjectAt(text, brace) : null;
    var res = data && data.searchRes ? data.searchRes : null;
    if (!res) return Response.error('Không đọc được kết quả tìm kiếm: ' + url);
    var items = [];
    (res.data || []).forEach(function (it) {
        var tid = String(it.id || '');
        if (!/^\d{6,}$/.test(tid) || (it.itemType && it.itemType !== 'post')) return;
        items.push({
            name: escapeHtml(stripTags(it.title)),
            link: threadUrl(tid),
            host: BASE_URL,
            type: 'forum',
            description: stripTags(it.content).slice(0, 200),
            replies: String(it.replies || ''),
            board: String(it.forum_name || ''),
            time: String(it.addTimeDisplay || '')
        });
    });
    var total = parseInt(res.totalPage, 10) || n;
    return Response.success(items, items.length > 0 && n < total ? String(n + 1) : '');
}
