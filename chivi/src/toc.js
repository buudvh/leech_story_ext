load('config.js');

// Truyện dài: xin cả mục lục một lần (fc = từ chương, tc = tới chương). Máy chủ cắt bớt thì xin tiếp từ chỗ dừng.
function wnToc(id) {
    var root = loadJson('/_zc/roots/~recom/' + id);
    if (root.error) return root.error;
    var total = (root.data && root.data.chap_total) || 0;
    if (total < 1) return Response.error('Chivi chưa có chương nào cho truyện này');
    var data = [];
    var from = 1;
    while (from <= total) {
        var result = loadJson('/_zc/chaps/~recom/' + id + '?fc=' + from + '&tc=' + total, 60000);
        if (result.error) return result.error;
        var last = from - 1;
        (result.data || []).forEach(function (chap) {
            if (chap.ch_no <= last) return;
            last = chap.ch_no;
            data.push({
                name: cleanText(chap.vname || chap.zname) || 'Chương ' + chap.ch_no,
                url: BASE_URL + '/rd/books/' + id + '/~recom/c' + chap.ch_no,
                host: BASE_URL
            });
        });
        if (last < from) break;
        from = last + 1;
    }
    return data.length > 0 ? Response.success(data) : Response.error('Mục lục rỗng, thử đăng nhập Chivi rồi tải lại');
}

// Truyện dịch sẵn: duyệt từ chương mới nhất về đầu (`_r=true`); chiều xuôi của API bỏ sót 20 chương đầu ở trang 1.
function vtToc(id) {
    var chapters = {};
    var numbers = [];
    for (var page = 1; page <= 500; page++) {
        var result = loadJson('/_vt/vtchaps/' + id + '?pg=' + page + '&lm=20&_r=true');
        if (result.error) return result.error;
        var added = 0;
        (result.data || []).forEach(function (chap) {
            if (chapters[chap.ch_no]) return;
            chapters[chap.ch_no] = chap;
            numbers.push(chap.ch_no);
            added++;
        });
        if (added === 0 || chapters[1]) break;
    }
    if (numbers.length === 0) return Response.error('Truyện chưa có chương nào');
    numbers.sort(function (a, b) { return a - b; });
    return Response.success(numbers.map(function (no) {
        return {
            name: cleanText(chapters[no].title) || 'Chương ' + no,
            url: BASE_URL + '/uc/trans/' + id + '/_read/c' + no,
            host: BASE_URL
        };
    }));
}

function execute(url) {
    var book = parseBook(url);
    if (!book) return Response.error('Link không phải truyện của chivi.app: ' + url);
    return book.kind === 'vt' ? vtToc(book.id) : wnToc(book.id);
}
