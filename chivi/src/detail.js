load('config.js');

function genreLinks(kind, names) {
    var seen = {};
    return names.map(cleanText).filter(function (name) {
        if (!name || seen[name.toLowerCase()]) return false;
        seen[name.toLowerCase()] = true;
        return true;
    }).map(function (name) {
        return { title: name, input: kind + '?gr=' + encodeURIComponent(name), script: 'gen.js' };
    });
}

function introHtml(text) {
    return escapeHtml(text).split('\n').join('<br>');
}

function infoHtml(lines) {
    return lines.filter(function (s) { return s; }).map(escapeHtml).join('<br>');
}

function wnDetail(id) {
    var result = loadJson('/_wn/wnbooks/' + id);
    if (result.error) return result.error;
    var book = result.data;
    if (!book || !book.btitle_cl) return Response.error('Không đọc được thông tin truyện ' + id);
    return Response.success({
        name: cleanText(book.btitle_cl),
        author: cleanText(book.author_cl),
        cover: (book.covers || [])[0] || '',
        description: introHtml(book.intro_cl),
        detail: infoHtml([
            book.btitle_og ? 'Tên gốc: ' + book.btitle_og + (book.author_og ? ' — ' + book.author_og : '') : '',
            'Số chương: ' + (book.chap_count || 0),
            book.word_count > 0 ? 'Số chữ gốc: ' + book.word_count : '',
            book.voters > 0 ? 'Đánh giá: ' + book.rating + ' (' + book.voters + ' lượt)' : '',
            book.view_count > 0 ? 'Lượt xem: ' + book.view_count : ''
        ]),
        host: BASE_URL,
        genres: genreLinks('wn', [book.genre_cl].concat(book.htags_cl || [])),
        suggests: book.author_cl
            ? [{ title: 'Cùng tác giả', input: 'wn?an=' + encodeURIComponent('|' + book.author_cl + '|'), script: 'gen.js' }]
            : []
    });
}

function vtDetail(id) {
    var result = loadJson('/_vt/vtbooks/' + id);
    if (result.error) return result.error;
    var book = result.data;
    if (!book || !book.btitle_vi) return Response.error('Không đọc được thông tin truyện ' + id);
    var suggests = [];
    if (book.author_vi) suggests.push({ title: 'Cùng tác giả', input: 'vt?an=' + encodeURIComponent(book.author_vi), script: 'gen.js' });
    if (book.uname) suggests.push({ title: 'Cùng người dịch', input: 'vt?op=' + encodeURIComponent(book.uname), script: 'gen.js' });
    return Response.success({
        name: cleanText(book.btitle_vi),
        author: cleanText(book.author_vi),
        cover: vtCover(book.cover_og),
        description: introHtml(book.intro_vi),
        detail: infoHtml([
            'Trạng thái: ' + (['Đang dịch dở', 'Đã dịch xong', 'Đã hiệu đính', 'Đã tạm ngừng'][book.pub_status] || 'Không rõ'),
            book.uname ? 'Người đăng: ' + book.uname : '',
            'Số chương: ' + (book.chap_count || 0),
            book.view_total > 0 ? 'Lượt xem: ' + book.view_total : ''
        ]),
        host: BASE_URL,
        genres: genreLinks('vt', [book.genre_vi].concat(book.htags_vi || [])),
        suggests: suggests
    });
}

function execute(url) {
    var book = parseBook(url);
    if (!book) return Response.error('Link không phải truyện của chivi.app: ' + url);
    return book.kind === 'vt' ? vtDetail(book.id) : wnDetail(book.id);
}
