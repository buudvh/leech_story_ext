load('config.js');

// Bộ name của một truyện SangTacViet (cách làm của trang vietpharse-tools get-name): trang truyện cho tên (h1) và các
// nguồn khác của cùng truyện (a.rd-tag); mỗi nguồn gọi namesys.php, mỗi <div> trả về là một gói name (dòng Trung=Nghĩa,
// có thể ngăn bằng $). Nguồn lỗi vẫn trả một pack có `error` để app hiện thẻ đỏ + "Mở link lỗi".
function execute(url) {
    var book = parseBookPath(url);
    if (!book) return Response.error('Link không phải trang truyện SangTacViet (/truyen/<nguồn>/1/<mã truyện>/)');
    var base = stvBase(url);

    var title = '';
    var sources = [book];
    var bookPage = fetch(base + '/truyen/' + book.host + '/1/' + book.bookid + '/');
    if (bookPage.ok) {
        var doc = bookPage.html();
        title = doc.select('h1').first() ? doc.select('h1').first().text() : '';
        doc.select('a.rd-tag').forEach(function (a) {
            var other = parseBookPath(a.attr('href'));
            if (!other) return;
            var seen = sources.some(function (s) { return s.host === other.host && s.bookid === other.bookid; });
            if (!seen) sources.push(other);
        });
    }

    // Cùng một nguồn xuất hiện nhiều lần (khác mã truyện) ⇒ nhãn "<nguồn>-<mã>".
    var hostCount = {};
    sources.forEach(function (s) { hostCount[s.host] = (hostCount[s.host] || 0) + 1; });

    var packs = [];
    sources.forEach(function (s) {
        var label = hostCount[s.host] > 1 ? s.host + '-' + s.bookid : s.host;
        var link = base + '/namesys.php?host=' + encodeURIComponent(s.host) + '&book=' + encodeURIComponent(s.bookid);
        var res = fetch(link);
        if (!res.ok) {
            packs.push({ title: 'Gói 1', source: label, content: '', error: 'HTTP ' + res.status, link: link });
            return;
        }
        var index = 0;
        res.html().select('div').forEach(function (div) {
            // Chỉ div lá: div chứa div khác sẽ lặp lại chữ của div con.
            if (div.select('div').size() > 1) return;
            var content = htmlToText(div.html()).trim();
            if (!content) return;
            index++;
            packs.push({ title: 'Gói ' + index, source: label, content: content, link: link });
        });
        if (index === 0) {
            var whole = htmlToText(res.html().select('body').html()).trim();
            if (whole.indexOf('=') >= 0) {
                packs.push({ title: 'Gói 1', source: label, content: whole, link: link });
            }
        }
    });

    return Response.success({ title: title, packs: packs });
}
