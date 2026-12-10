load('config.js');

// Bài của một trang chủ đề (hợp đồng tiện ích diễn đàn `posts.js`): `url` = link chủ đề, `page` = "" (trang đầu) hoặc số
// trang dạng chữ — app tự dựng "n" khi nhảy trang vì có `total_pages`, nên token luôn là số trang.
// Trả `{ posts, page, total_pages, headers }`; nội dung bài giữ HTML (`.bbWrapper` đã dọn) để app vẽ ảnh / video / trích dẫn.
function execute(url, page) {
    var base = threadBase(url);
    if (!base) return Response.error('Link chủ đề XamVN không hợp lệ: ' + url);
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var pageUrl = base + (n > 1 ? 'page-' + n : '');
    var response = fetch(pageUrl);
    var doc = response.html();
    var error = pageError(response, doc, pageUrl);
    if (error) return error;

    var starter = doc.select('.p-description .username').first();
    var starterName = starter ? starter.text().trim() : '';
    var posts = [];
    doc.select('article.message--post').forEach(function (e) {
        var post = postItem(e, base, starterName);
        if (post) posts.push(post);
    });
    if (posts.length === 0) return Response.error('XamVN: không đọc được bài nào ở trang ' + n + ' — ' + pageUrl);
    var total = totalPages(doc);
    return Response.success({ posts: posts, page: n, total_pages: total, headers: IMAGE_HEADERS }, n < total ? String(n + 1) : '');
}

// Tổng số trang: lớn nhất giữa ô "Đi tới trang" (`max`) và số trên thanh trang; không có thanh trang ⇒ 1.
function totalPages(doc) {
    var total = parseInt(doc.select('input.js-pageJumpPage').attr('max'), 10) || 1;
    doc.select('.pageNav-main a').forEach(function (a) {
        var value = parseInt(a.text().trim(), 10);
        if (value > total) total = value;
    });
    return total;
}

function postItem(e, base, starterName) {
    var id = String(e.attr('data-content') || '').replace(/^post-/, '');
    var body = e.select('.message-body .bbWrapper').first();
    if (!id || !body) return null;

    var floorLink = null;
    e.select('.message-attribution-opposite a').forEach(function (a) {
        if (/^#\d+/.test(a.text().trim())) floorLink = a;
    });
    var nameEl = e.select('.message-name .username').first();
    var name = (nameEl ? nameEl.text() : '').trim() || String(e.attr('data-author') || '').trim();
    var user = {
        name: name,
        id: nameEl ? String(nameEl.attr('data-user-id') || '') : '',
        link: nameEl ? absUrl(nameEl.attr('href')) : '',
        avatar: absUrl(e.select('.message-avatar img').attr('src')),
        title: e.select('.message-userTitle').text().trim()
    };
    if (nameEl && nameEl.select('.username--admin').size() > 0) user.role = 'Quản trị viên';
    else if (nameEl && nameEl.select('.username--moderator').size() > 0) user.role = 'Điều hành viên';
    var badges = [];
    e.select('.message-userBanner').forEach(function (b) {
        var text = b.text().trim();
        if (text && !b.hasClass('thread-starter-user-banner')) badges.push(text);
    });
    if (badges.length) user.badges = badges;

    var post = {
        id: id,
        floor: floorLink ? floorLink.text().trim().replace(/^#/, '') : '',
        url: floorLink ? absUrl(floorLink.attr('href')) : base + 'post-' + id,
        user: user,
        is_op: e.select('.thread-starter-user-banner').size() > 0 || (starterName !== '' && name === starterName),
        time: timestampOf(e.select('.message-attribution-main time').first()),
        content: cleanContent(body) + attachmentImages(e),
        content_format: 'html'
    };
    var edited = timestampOf(e.select('.message-lastEdit time').first());
    if (edited) post.edited = { time: edited };
    var attachments = attachmentFiles(e);
    if (attachments.length) post.attachments = attachments;
    var signature = e.select('.message-signature .bbWrapper').first();
    if (signature && signature.text().trim()) {
        post.signature = cleanContent(signature);
        post.signature_format = 'html';
    }
    applyReactions(e, post);
    return post;
}

// Dọn HTML của `.bbWrapper` tại chỗ rồi trả HTML bên trong:
// - trích dẫn: bỏ "Nhấn để mở rộng...", dòng "<tên> đã viết:" thành chữ đậm (link "/goto/post" bỏ);
// - spoiler: thành trích dẫn thu gọn (`data-fold`) có dòng "Spoiler: <tiêu đề>";
// - thẻ xem trước link (unfurl): chỉ giữ link + mô tả (favicon / ảnh xem trước vẽ ra sẽ thành ảnh to cả bề ngang).
// Ảnh (`img.bbImage`), biểu cảm (`img.smilie`), `<video>`, iframe nhúng giữ nguyên — app tự nhận.
function cleanContent(body) {
    body.select('.bbCodeBlock-expandLink, .js-selectToQuoteEnd, script, noscript').remove();

    var quotes = body.select('blockquote.bbCodeBlock--quote').array();
    for (var i = quotes.length - 1; i >= 0; i--) {
        var q = quotes[i];
        var who = String(q.attr('data-quote') || '').trim();
        var inner = q.select('.bbCodeBlock-expandContent').first() || q.select('.bbCodeBlock-content').first();
        var html = inner ? inner.html() : q.html();
        q.setHtml((who ? '<p><b>' + escapeHtml(who) + ' đã viết:</b></p>' : '') + html);
    }

    var spoilers = body.select('.bbCodeSpoiler').array();
    for (var j = spoilers.length - 1; j >= 0; j--) {
        var s = spoilers[j];
        var title = s.select('.bbCodeSpoiler-button-title').text().trim();
        var content = s.select('.bbCodeSpoiler-content .bbCodeBlock-content').first() || s.select('.bbCodeSpoiler-content').first();
        s.setHtml('<blockquote data-fold="1"><p><b>Spoiler' + (title ? ': ' + escapeHtml(title) : '') + '</b></p>'
            + (content ? content.html() : '') + '</blockquote>');
    }

    body.select('.bbCodeBlock--unfurl').forEach(function (u) {
        var link = absUrl(u.attr('data-url'));
        var title = u.select('.contentRow-header').text().trim() || link;
        var desc = u.select('.contentRow-snippet').text().trim();
        u.setHtml(link ? '<p><a href="' + escapeHtml(link) + '">' + escapeHtml(title) + '</a>'
            + (desc ? '<br>' + escapeHtml(desc) : '') + '</p>' : '');
    });
    return body.html();
}

// Tệp đính kèm là ảnh (danh sách dưới bài) ⇒ thêm vào cuối nội dung; ảnh xem đầy đủ ở link của ô, thiếu thì ảnh thu nhỏ.
function attachmentImages(e) {
    var parts = [];
    e.select('.message-attachments .attachmentList > li').forEach(function (li) {
        var thumb = li.select('img').first();
        if (!thumb) return;
        var full = absUrl(li.select('a.file-preview').attr('href'));
        var src = /\.(jpe?g|png|gif|webp)|-(jpe?g|png|gif|webp)\.\d+\/?$/i.test(full) ? full : absUrl(thumb.attr('src'));
        if (src) parts.push('<p><img src="' + escapeHtml(src) + '"></p>');
    });
    return parts.join('');
}

// Tệp đính kèm không phải ảnh ⇒ `attachments` (tên, link, cỡ).
function attachmentFiles(e) {
    var files = [];
    e.select('.message-attachments .attachmentList > li').forEach(function (li) {
        if (li.select('img').size() > 0) return;
        var a = li.select('a[href]').last();
        var link = a ? absUrl(a.attr('href')) : '';
        if (!link) return;
        files.push({
            type: 'file',
            link: link,
            name: li.select('.file-name').text().trim(),
            size: String(li.select('.file-meta').text().trim().split('·')[0] || '').trim()
        });
    });
    return files;
}

// Phản ứng: XenForo chỉ ghi biểu tượng các loại + "A, B, C and N others" (không có số từng loại).
// Một loại ⇒ đúng số + người; nhiều loại ⇒ biểu tượng không số + tổng ở `likes`.
function applyReactions(e, post) {
    var reactions = [];
    e.select('.reactionSummary img').forEach(function (img) {
        var type = String(img.attr('alt') || img.attr('title') || '').trim();
        var icon = absUrl(img.attr('src'));
        if (type || icon) reactions.push({ type: type, icon: icon, count: 0 });
    });
    if (reactions.length === 0) return;
    var bar = e.select('.reactionsBar-link').first();
    var users = bar ? bar.select('bdi').eachText() : [];
    var others = bar ? parseInt(String((/([\d.,]+)\s*(?:others|người khác|khác)/i.exec(bar.text()) || [])[1] || '0').replace(/[.,]/g, ''), 10) || 0 : 0;
    var total = users.length + others;
    if (reactions.length === 1) {
        reactions[0].count = total;
        reactions[0].users = users;
    } else if (total > 0) {
        post.likes = total;
    }
    post.reactions = reactions;
}
