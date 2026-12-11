load('config.js');

// Danh sách chủ đề. Hai kiểu trang:
// - Box (/love, /topic-daily, /59…): bảng chủ đề có phân trang "/love-2"; `page` = số trang ("" ⇒ 1), token kế = n+1.
// - Trang hot của khu (/all-gambia, /all-ent…): một danh sách, không phân trang.
function execute(url, page) {
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var isHot = /\/all-[a-z]+\/?$/i.test(String(url || ''));
    if (isHot && n > 1) return Response.success([], '');
    var target = isHot ? absUrl(url) : boardPageUrl(url, n);
    var result = loadText(target);
    if (result.error) return result.error;
    var doc = Html.parse(result.text);
    return isHot ? hotList(doc) : boardList(doc, n);
}

function boardList(doc, n) {
    var data = [];
    var seen = {};
    doc.select('li.bbs-sl-web-post-body').forEach(function (li) {
        var a = firstOf(li, '.post-title a.p-title') || firstOf(li, '.post-title a');
        if (!a) return;
        var tid = threadId(a.attr('href'));
        var title = cleanText(a.text());
        if (!tid || !title || seen[tid]) return;
        seen[tid] = true;
        var datum = cleanText(li.select('.post-datum').text()).split('/');
        var lastPage = lastOf(li, '.page-icon a');
        var item = {
            name: threadName(title, li.select('.light-icon').size() > 0),
            link: threadUrl(tid),
            host: BASE_URL,
            type: 'forum',
            author: cleanText(li.select('.post-auth').text()),
            time: cleanText(li.select('.post-time').text()),
            replies: cleanText(datum[0]),
            views: datum.length > 1 ? cleanText(datum[1]) : ''
        };
        if (lastPage) item.description = cleanText(lastPage.text()) + ' trang';
        data.push(item);
    });
    var total = n;
    doc.select('.hupu-rc-pagination-item a').forEach(function (a) {
        var p = parseInt(cleanText(a.text()), 10);
        if (p > total) total = p;
    });
    return Response.success(data, data.length > 0 && n < total ? String(n + 1) : '');
}

function hotList(doc) {
    var data = [];
    var seen = {};
    doc.select('.list-item-wrap').forEach(function (wrap) {
        var a = firstOf(wrap, '.t-info a');
        if (!a) return;
        var tid = threadId(a.attr('href'));
        var title = cleanText(a.select('.t-title').text());
        if (!tid || !title || seen[tid]) return;
        seen[tid] = true;
        data.push({
            name: threadName(title, a.hasClass('hot')),
            link: threadUrl(tid),
            host: BASE_URL,
            type: 'forum',
            replies: cleanText(wrap.select('.t-replies').text()).replace(/回复$/, ''),
            views: '',
            board: cleanText(wrap.select('.t-label').text()),
            description: cleanText(wrap.select('.t-lights').text()),
            hot: a.hasClass('hot')
        });
    });
    return Response.success(data, '');
}
