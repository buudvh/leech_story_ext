load('config.js');

var TRANSLATOR_CODES = {
    'NMT Nhanh': 'nmt_10',
    'NMT Chuẩn': 'nmt_40',
    'NMT Đỉnh': 'nmt_60',
    'Mặc Hi 61': 'mxh_61',
    'KKR Hiện đại': 'kkr_hd',
    'GPT Luna': 'og_60l',
    'DeepSeek Flash': 'ds_41f',
    'Gemini 3.1 Lite': 'gi_31l',
    'Gemini 3.5 Lite': 'gi_35l'
};
// Trang cũng xin bản dịch theo từng cụm 3 khối.
var PARTS_PER_CALL = 3;

// Dòng đầu luôn là tên chương (trang vẽ thành <h1>), app đã hiện tên chương ⇒ bỏ.
function chapterHtml(text) {
    var lines = String(text || '').split('\n');
    if (lines.length > 1) lines.shift();
    return lines.map(cleanText).filter(function (s) { return s; }).map(function (s) {
        return '<p>' + escapeHtml(s) + '</p>';
    }).join('');
}

function vtChapter(id, no) {
    var result = loadJson('/_vt/vtchaps/' + id + '/' + no);
    if (result.error) return result.error;
    var chap = result.data || {};
    // Chương khoá vẫn trả mã 200, `cbody` chỉ có tên chương.
    if (chap.error) return Response.error(chapterError(chap.error));
    var html = chapterHtml(chap.cbody);
    return html ? Response.success(html) : Response.error('Chương này không có nội dung');
}

function wnChapter(id, no) {
    var code = TRANSLATOR_CODES[localConfig.getItem('TRANSLATOR', 'NMT Chuẩn')] || 'nmt_40';
    // `ao=0`: không nhờ máy chủ dịch trước chương sau, tránh trừ hạn mức cho chương chưa đọc.
    var opened = loadJson('/_zv/chaps/~recom/' + id + '/' + no + '?tl=' + code + '&ed=off&ao=0&wn=' + id, 60000);
    if (opened.error) return opened.error;
    var task = opened.data && opened.data.zvtask;
    var failed = (opened.data && opened.data.error) || (task && task.error);
    if (failed) return Response.error(chapterError(failed, task));
    if (!task || !task.mt_id || !(task.p_cnt > 0)) return Response.error('Chivi không tạo được bản dịch cho chương này');

    var parts = [];
    for (var from = 0; from < task.p_cnt; from += PARTS_PER_CALL) {
        var to = Math.min(from + PARTS_PER_CALL, task.p_cnt);
        var path = '/_zt/tran-data/' + task.mt_id + '/tran?from=' + from + '&to=' + to;
        // Máy chủ giữ kết nối tới khi dịch xong cụm; hết giờ thì xin lại một lần, phần đã dịch được nhớ sẵn.
        var result = loadJson(path, 110000);
        if (result.error) result = loadJson(path, 110000);
        if (result.error) return result.error;
        var texts = result.data || [];
        for (var i = 0; i < to - from; i++) {
            var text = String(texts[i] || '');
            if (!text || text.indexOf('[ERR]') >= 0) {
                return Response.error('Máy dịch Chivi lỗi: ' + (cleanText(text.replace(/\[\/?ERR\]/g, '')) || 'thiếu một phần chương') + '. Thử lại hoặc đổi máy dịch');
            }
            parts.push(text);
        }
    }
    var html = chapterHtml(parts.join('\n'));
    return html ? Response.success(html) : Response.error('Chương này không có nội dung');
}

function execute(url) {
    var book = parseBook(url);
    var m = /\/c(\d+)(?:[\/?#]|$)/.exec(String(url || ''));
    if (!book || !m) return Response.error('Link không phải chương của chivi.app: ' + url);
    return book.kind === 'vt' ? vtChapter(book.id, m[1]) : wnChapter(book.id, m[1]);
}
