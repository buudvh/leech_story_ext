load('config.js');

// Một bài (/chi-tiet/…) hoặc một câu hỏi (/qa/…) — hợp đồng `article.js`.
// - Bài: nội dung `.fs-content` (bỏ tiêu đề lặp đầu bài, link / ảnh tương đối ⇒ tuyệt đối), danh mục + thể loại + tag ⇒
//   `tags`, bình luận (nếu có) ⇒ `comment.js`.
// - Hỏi đáp: câu hỏi chỉ có tên ⇒ nội dung là các câu trả lời (mỗi câu một trích dẫn có tên + cảnh giới + giờ).
function execute(url) {
    var target = absUrl(url);
    var result = loadPage(target);
    if (result.error) return result.error;
    var doc = result.doc;
    var heading = firstOf(doc, 'h1.card-title');
    var name = heading ? cleanText(heading.text()) : '';
    if (!name) return Response.error('Không đọc được bài: ' + target);
    var subtitle = firstOf(doc, '.card-subtitle');
    var author = subtitle ? cleanText(subtitle.select('a[href*="/author/"]').text()) : '';
    var time = subtitle ? toEpochSeconds(subtitle.select('time').attr('datetime')) : '';
    var badges = [];
    doc.select('h3.fs-14 .badge a, h3 .badge a').forEach(function (a) {
        var t = cleanText(a.text());
        if (t && badges.indexOf(t) < 0) badges.push(t);
    });
    doc.select('p.fs-14 .badge a').forEach(function (a) {
        var t = cleanText(a.text());
        if (t && badges.indexOf(t) < 0) badges.push(t);
    });
    var isQA = /\/qa\//.test(target);
    var content;
    var comments = [];
    if (isQA) {
        var answers = pageComments(doc);
        content = answers.length
            ? '<p><i>' + answers.length + ' câu trả lời</i></p>' + answers.map(answerHtml).join('')
            : '<p><i>Chưa có câu trả lời.</i></p>';
    } else {
        content = articleContent(doc, name);
        if (doc.select('.comment-input-block').size() > 0) {
            comments.push({ title: 'Bình luận', input: target, script: 'comment.js' });
        }
    }
    var hasImage = content.indexOf('<img') >= 0;
    return Response.success({
        name: name,
        author: author,
        cover: hasImage || isQA ? '' : absUrl(doc.select('meta[property="og:image"]').attr('content')),
        time: time,
        source_name: SITE_NAME + ' · ' + (isQA ? 'Hỏi đáp' : (badges[0] || 'Bài viết')),
        tags: (isQA ? badges : badges.slice(1)).slice(0, 10),
        content: content,
        content_format: 'html',
        headers: IMAGE_HEADERS,
        comments: comments
    });
}

// Nội dung bài: tiêu đề in hoa lặp lại ở đầu bỏ đi; link nội bộ / ảnh tương đối ⇒ tuyệt đối.
function articleContent(doc, name) {
    var body = firstOf(doc, '.fs-content');
    if (!body) return '';
    body.select('script, style, ins, iframe[src*="googleads"]').remove();
    var first = firstOf(body, 'h1');
    if (first && cleanText(first.text()).toLowerCase() === name.toLowerCase()) first.remove();
    body.select('a[href]').forEach(function (a) {
        var href = absUrl(a.attr('href'));
        if (href) a.setAttr('href', href);
    });
    body.select('img').forEach(function (img) {
        var src = absUrl(img.attr('data-src') || img.attr('src'));
        if (src) {
            img.setAttr('src', src);
            img.setAttr('data-src', src);
        } else {
            img.remove();
        }
    });
    return String(body.html() || '').trim();
}

function answerHtml(c) {
    var meta = [c.rank, c.time].filter(function (s) { return s; }).join(' · ');
    return '<blockquote><p><b>' + escapeHtml(c.name) + '</b>' + (meta ? ' · <i>' + escapeHtml(meta) + '</i>' : '') + '</p><p>'
        + escapeHtml(c.content) + '</p></blockquote>';
}
