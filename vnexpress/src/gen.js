load('config.js');

// Danh sách bài của một chuyên mục: trang 1 = /<slug>, trang n = /<slug>-p<n>. Token trang kế = "n+1" khi còn nút "trang sau".
function execute(slug, page) {
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var url = BASE_URL + '/' + slug + (n > 1 ? '-p' + n : '');
    var response = fetch(url);
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + url);
    var doc = response.html();
    var data = [];
    var seen = {};
    doc.select('article.item-news').forEach(function (e) {
        var item = newsItem(e);
        if (!item || seen[item.link]) return;
        seen[item.link] = true;
        data.push(item);
    });
    var hasNext = doc.select('a.next-page').size() > 0 && data.length > 0;
    return Response.success(data, hasNext ? String(n + 1) : '');
}
