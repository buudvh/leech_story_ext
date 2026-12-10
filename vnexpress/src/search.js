load('config.js');

// Tìm bài theo từ khoá ở timkiem.vnexpress.net (tiêu đề + tag), mới nhất trước.
function execute(key, page) {
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var url = SEARCH_URL;
    var response = fetch(url, {
        method: 'GET',
        queries: { q: String(key || '').trim(), media_type: 'all', search_f: 'title,tag_list', page: String(n) }
    });
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + url);
    var doc = response.html();
    var data = [];
    doc.select('article.item-news').forEach(function (e) {
        var item = newsItem(e);
        if (item) data.push(item);
    });
    var hasNext = doc.select('a.next-page').size() > 0 && data.length > 0;
    return Response.success(data, hasNext ? String(n + 1) : '');
}
