load('config.js');

// Tìm truyện theo tên trên mọi nguồn của SangTacViet (host để trống) — cùng API tìm của tiện ích stv.
function execute(key, page) {
    if (!page) page = '1';
    var base = stvBase('');
    var url = base + '/io/searchtp/searchBooks/?findinname=' + encodeURIComponent(String(key || '').trim()) +
        '&sort=&host=&minc=0&tag=&p=' + page;
    var response = fetch(url);
    if (!response.ok) return Response.error('Tìm trên SangTacViet lỗi: HTTP ' + response.status);

    var doc = response.html();
    var data = [];
    doc.select('a.booksearch').forEach(function (e) {
        var href = String(e.attr('href'));
        var book = parseBookPath(href);
        if (!book) return;
        var tags = e.select('span.searchtag');
        data.push({
            name: e.select('.searchbooktitle').first().text(),
            link: base + '/truyen/' + book.host + '/1/' + book.bookid + '/',
            cover: e.select('img').attr('src'),
            author: book.host,
            description: tags.size() > 0 ? tags.last().text() : '',
            host: base
        });
    });
    var next = data.length ? String(parseInt(page, 10) + 1) : '';
    return Response.success(data, next);
}
