load('config.js');

// Danh sách câu hỏi của mục Hỏi đáp (/qas/qa/<n>): tên + số câu trả lời. `page` = số trang ("" ⇒ 1).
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
        var a = firstOf(card, 'a[href*="/qa/"]');
        if (!a) return;
        var link = absUrl(a.attr('href'));
        var name = cleanText(a.text());
        if (!link || !name || seen[link]) return;
        seen[link] = true;
        var count = parseInt(cleanText(card.select('.badge-pill').text()), 10) || 0;
        data.push({
            name: name,
            link: link,
            description: count + ' câu trả lời',
            tag: 'Hỏi đáp',
            host: BASE_URL
        });
    });
    return Response.success(data, data.length > 0 && hasPageAfter(doc, n) ? String(n + 1) : '');
}
