load('config.js');

// Bài báo (hợp đồng vbook `article.js`): tên, tác giả, giờ đăng / sửa, nguồn, tags, nội dung HTML đã dọn, header ảnh,
// nguồn ý kiến bạn đọc (`comment.js`).
//
// Nội dung dựng lại từng khối con của `article.fck_detail`: đoạn / tiêu đề / danh sách / trích dẫn / bảng giữ nguyên HTML;
// `figure` ⇒ `<figure><img><figcaption>` (ảnh thật ở `data-src`); khung video ⇒ `<video controls src=m3u8 poster>`;
// iframe YouTube / X… giữ (app tự nhận), iframe lạ ⇒ link "Mở nội dung nhúng"; quảng cáo, "xem thêm", dòng tác giả bỏ.
function execute(url) {
    var response = fetch(url);
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + url);
    var doc = response.html();
    var body = doc.select('article.fck_detail').first();
    if (!body) return Response.error('Không đọc được nội dung bài (bài dạng video / podcast / ảnh chưa hỗ trợ): ' + url);

    var author = '';
    var parts = [];
    var lead = doc.select('p.description').first();
    if (lead && lead.text().trim()) parts.push('<p><strong>' + escapeHtml(lead.text().trim()) + '</strong></p>');

    body.children().forEach(function (child) {
        var tag = String(child.tagName()).toLowerCase();
        var style = String(child.attr('style') || '').replace(/\s+/g, '');
        // Tên bài + đoạn mở đầu đôi khi nằm luôn trong khối nội dung ⇒ đã lấy riêng ở trên.
        if (tag === 'h1' || child.hasClass('description')) return;
        if (tag === 'p' && style.indexOf('text-align:right') >= 0) {
            // Dòng tác giả cuối bài (`<p style="text-align:right"><strong>Tên</strong></p>`).
            var name = child.text().trim();
            if (name) author = name;
            return;
        }
        if (tag === 'figure') {
            parts.push(figureHtml(child));
        } else if (child.select('.box_embed_video_parent').size() > 0 || child.hasClass('box_embed_video_parent')) {
            parts.push(videoHtml(child));
        } else if (tag === 'iframe' || child.select('iframe').size() > 0) {
            parts.push(iframeHtml(tag === 'iframe' ? child : child.select('iframe').first()));
        } else if (['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'blockquote', 'table'].indexOf(tag) >= 0) {
            if (child.text().trim() || child.select('img').size() > 0) parts.push(child.outerHtml());
        } else if (tag === 'div' && child.select('figure').size() > 0) {
            child.select('figure').forEach(function (f) { parts.push(figureHtml(f)); });
        } else if (tag === 'div' && child.hasClass('box_brief_info')) {
            parts.push('<blockquote>' + child.html() + '</blockquote>');
        }
        // Còn lại (span#article-end, khối "xem thêm", quảng cáo, script…) bỏ.
    });

    var content = parts.join('\n');
    var hasImageInBody = content.indexOf('<img') >= 0 || content.indexOf('<video') >= 0;
    var categories = [];
    doc.select('ul.breadcrumb li a').forEach(function (a) {
        var t = a.text().trim();
        if (t) categories.push(t);
    });
    var tags = String(doc.select('meta[property="article:tag"]').attr('content') || '').split(',')
        .map(function (t) { return t.trim(); }).filter(function (t) { return t; });
    var published = toEpochSeconds(doc.select('meta[name="pubdate"]').attr('content'));
    var modified = toEpochSeconds(doc.select('meta[name="lastmod"]').attr('content'));
    var articleId = (/-(\d+)(?:-[a-z0-9-]+)?\.html/i.exec(url) || [])[1] || '';
    var commentInput = parseCommentInput(doc.select('#box_comment_vne').attr('data-component-input'), articleId);

    return Response.success({
        name: doc.select('h1.title-detail').text().trim(),
        author: author,
        // Ảnh đầu bài đã có trong nội dung ⇒ không lặp làm bìa.
        cover: hasImageInBody ? '' : String(doc.select('meta[property="og:image"]').attr('content') || ''),
        time: published,
        edited_time: modified && modified !== published ? modified : '',
        source_name: 'VnExpress' + (categories.length ? ' · ' + categories[0] : ''),
        tags: categories.slice(1).concat(tags).slice(0, 8),
        content: content,
        content_format: 'html',
        headers: IMAGE_HEADERS,
        comments: commentInput ? [{ title: 'Ý kiến', input: commentInput, script: 'comment.js' }] : []
    });
}

function figureHtml(figure) {
    var src = pickImage(figure);
    if (!src) {
        var meta = figure.select('meta[itemprop="url"]').attr('content');
        src = String(meta || '').replace(/&amp;/g, '&');
    }
    if (!src) return '';
    var caption = figure.select('figcaption').text().trim();
    return '<figure><img src="' + escapeHtml(src) + '">' + (caption ? '<figcaption>' + escapeHtml(caption) + '</figcaption>' : '') + '</figure>';
}

// Khung video của VnExpress: `<video src=".../master.m3u8">` ẩn + ảnh `.thumb-above-video` làm poster.
function videoHtml(el) {
    var src = el.select('video').attr('src');
    if (!src) return '';
    var poster = el.select('img.thumb-above-video').attr('src') || el.select('img').attr('src');
    if (String(poster || '').indexOf('data:') === 0) poster = '';
    return '<video controls src="' + escapeHtml(src) + '"' + (poster ? ' poster="' + escapeHtml(String(poster).replace(/&amp;/g, '&')) + '"' : '') + '></video>';
}

// Iframe của site quen giữ nguyên (app dựng thẻ xem trước); iframe khác ⇒ link mở trình duyệt.
function iframeHtml(frame) {
    if (!frame) return '';
    var src = frame.attr('data-src') || frame.attr('src');
    if (!src) return '';
    if (/youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com|tiktok\.com|twitter\.com|x\.com|instagram\.com|facebook\.com|reddit\.com|spotify\.com|soundcloud\.com/i.test(src)) {
        return '<iframe src="' + escapeHtml(src) + '"></iframe>';
    }
    return '<p><a href="' + escapeHtml(src) + '">Mở nội dung nhúng</a></p>';
}

// `data-component-input` của hộp ý kiến ⇒ "articleId|articleType|siteId"; thiếu ⇒ dùng số trong link, loại 1, site 1000000.
function parseCommentInput(raw, articleId) {
    var id = articleId, type = '1', site = '1000000';
    try {
        var obj = JSON.parse(String(raw || '').replace(/&quot;/g, '"'));
        if (obj.article_id) id = String(obj.article_id);
        if (obj.article_type) type = String(obj.article_type);
        if (obj.site_id) site = String(obj.site_id);
    } catch (e) {}
    return id ? id + '|' + type + '|' + site : '';
}
