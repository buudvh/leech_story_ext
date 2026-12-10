load('config.js');

// Bộ name chung (COMMON) của một truyện Wiki Dịch (cách làm của trang vietpharse-tools get-name): trang truyện có ô ẩn
// #bookId; /name-list?bookId=<id>&id=COMMON trả JSON, data.content là HTML các dòng Trung=Nghĩa ⇒ một pack.
function execute(url) {
    var path = bookPath(url);
    if (!path) return Response.error('Link không phải trang truyện Wiki Dịch (/truyen/<tên-truyện>)');

    var page = fetch(BASE_URL + path);
    if (!page.ok) return Response.error('Không tải được trang truyện: HTTP ' + page.status);
    var doc = page.html();
    var bookId = String(doc.select('#bookId').attr('value') || '').trim();
    if (!bookId) {
        if (doc.text().indexOf(LOGIN_WALL_TEXT) >= 0) return Response.error(LOGIN_MESSAGE);
        return Response.error('Không lấy được bookId Wiki Dịch');
    }
    var titleEl = doc.select('h1, .book-title').first();
    var title = titleEl ? titleEl.text() : prettyTitleFromSlug(path.replace('/truyen/', ''));

    var listUrl = BASE_URL + '/name-list?bookId=' + encodeURIComponent(bookId) + '&id=COMMON';
    var res = fetch(listUrl);
    if (!res.ok) {
        return Response.success({ title: title, packs: [
            { title: 'COMMON', source: 'Wiki Dịch', content: '', error: 'HTTP ' + res.status, link: listUrl }
        ] });
    }
    var json = res.json();
    var html = json && json.data ? json.data.content : '';
    if (typeof html !== 'string') html = '';
    var content = htmlToText(html).trim();
    if (!content) {
        return Response.success({ title: title, packs: [
            { title: 'COMMON', source: 'Wiki Dịch', content: '', error: 'Truyện chưa có name chung', link: listUrl }
        ] });
    }
    return Response.success({ title: title, packs: [
        { title: 'COMMON', source: 'Wiki Dịch', content: content, link: listUrl }
    ] });
}
