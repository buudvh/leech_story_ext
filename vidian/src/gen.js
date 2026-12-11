load('config.js');

// Danh sách bài của một danh mục / thể loại / tag / bài mới: `url` = link trang 1, `page` = số trang ("" ⇒ 1). Token trang
// kế = "n+1" khi thanh trang còn số lớn hơn.
function execute(url, page) {
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var target = pageUrl(url, n);
    var result = loadPage(target);
    if (result.error) return result.error;
    var doc = result.doc;
    var data = [];
    var seen = {};
    doc.select('.card .card-body').forEach(function (card) {
        var item = articleItem(card);
        if (!item || seen[item.link]) return;
        seen[item.link] = true;
        data.push(item);
    });
    return Response.success(data, data.length > 0 && hasPageAfter(doc, n) ? String(n + 1) : '');
}
