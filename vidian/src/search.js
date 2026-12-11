load('config.js');

// Tìm bài theo từ khoá (/search?keyword=…). Trang trả mọi kết quả một lần, không phân trang.
function execute(key, page) {
    if (parseInt(page, 10) > 1) return Response.success([], '');
    var url = BASE_URL + '/search?keyword=' + encodeURIComponent(String(key || '').trim());
    var result = loadPage(url);
    if (result.error) return result.error;
    var data = [];
    var seen = {};
    result.doc.select('li.list-group-item').forEach(function (li) {
        var a = firstOf(li, 'h3 a');
        if (!a) return;
        var link = absUrl(a.attr('href'));
        var name = cleanText(a.text());
        if (!link || !name || seen[link]) return;
        seen[link] = true;
        var dateEl = firstOf(li, '.badge-info');
        var date = dateEl ? cleanText(dateEl.text()) : '';
        var genre = firstOf(li, '.badge-primary a');
        data.push({
            name: name,
            link: link,
            description: cleanText(li.select('p.text-truncate-3').text()),
            time: toEpochSeconds(date),
            tag: genre ? cleanText(genre.text()) : '',
            host: BASE_URL
        });
    });
    return Response.success(data, '');
}
