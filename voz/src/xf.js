// Thư viện chung cho diễn đàn XenForo 2 (voz.vn, f.gvn.co, kenhsinhvien.vn) — loại "forum" của Tàng Công Các (hợp đồng vbook "News & Forum").
// Cần `config.js` khai trước: BASE_URL, SITE_NAME, IMAGE_HEADERS. Các tiện ích này dùng **cùng một bản** file — sửa thì chép
// sang mọi thư mục (voz, gvn, kenhsinhvien).

// ---------------------------------------------------------------- URL

// Link tương đối / "//host" / tuyệt đối ⇒ tuyệt đối theo BASE_URL. Rỗng / "javascript:" / "data:" ⇒ "".
function absUrl(href) {
    var s = String(href || '').trim().replace(/&amp;/g, '&');
    if (!s || /^(javascript|data|mailto):/i.test(s) || s.charAt(0) === '#') return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf('//') === 0) return 'https:' + s;
    if (s.charAt(0) !== '/') s = '/' + s;
    return BASE_URL + s;
}

// Link bất kỳ trong một chủ đề (trang N, bài, latest, unread) ⇒ link gốc của chủ đề "…/t/ten.123/" (voz) hoặc
// "…/threads/ten.123/" (gvn). Không phải link chủ đề ⇒ "".
function threadBase(href) {
    var url = absUrl(href);
    var m = /^(https?:\/\/[^\/?#]+(?:\/[^?#]*?)?\/(?:t|threads)\/(?:[^\/?#]*\.)?\d+)(?:[\/?#].*)?$/i.exec(url);
    return m ? m[1] + '/' : '';
}

// ---------------------------------------------------------------- Phần tử

// Phần tử đầu / cuối khớp `selector` trong `scope`, **null khi không có**. Đừng kiểm `select(…).first()` bằng `if (!x)`:
// trong app (JSDom) `first()` / `last()` / `get()` của danh sách rỗng trả một phần tử rỗng (luôn "có"), không trả null.
function firstOf(scope, selector) {
    var els = scope.select(selector);
    return els.size() > 0 ? els.first() : null;
}

function lastOf(scope, selector) {
    var els = scope.select(selector);
    return els.size() > 0 ? els.last() : null;
}

// ---------------------------------------------------------------- Tải trang

// Tải một trang HTML của diễn đàn. Trả { doc } hoặc { error } (Response.error dựng sẵn). Trang đăng nhập (diễn đàn bắt đăng
// nhập để xem / tìm — có nơi trả kèm mã 403, vd tìm kiếm của Kênh Sinh Viên) ⇒ lỗi kèm hướng dẫn "Mở link lỗi" (trình
// duyệt của app chép cookie đăng nhập về).
function loadPage(url) {
    var response = fetch(url, { headers: { 'Referer': BASE_URL + '/' } });
    var doc = null;
    try {
        doc = response.html();
    } catch (e) {
        doc = null;
    }
    if (doc && isLoginPage(doc)) {
        return { error: Response.error(SITE_NAME + ' yêu cầu đăng nhập để xem trang này. Bấm "Mở link lỗi", đăng nhập rồi đóng trình duyệt để thử lại: ' + url) };
    }
    if (!response.ok || !doc) return { error: Response.error('HTTP ' + response.status + ' ' + url) };
    return { doc: doc };
}

function isLoginPage(doc) {
    var template = String(doc.select('html').attr('data-template') || '');
    return template === 'login' || template === 'error' && doc.select('form[action*="login/login"]').size() > 0;
}

// ---------------------------------------------------------------- Phân trang

// Trang hiện tại / tổng số trang của trang danh sách hoặc chủ đề (theo `.pageNav`). Không có thanh trang ⇒ 1 / 1.
function pageInfo(doc) {
    var currentEl = firstOf(doc, '.pageNav-page--current');
    var current = parseInt(currentEl ? currentEl.text() : '', 10) || 1;
    var total = current;
    doc.select('.pageNav-main .pageNav-page a').forEach(function (a) {
        var n = parseInt(String(a.text()).replace(/[^\d]/g, ''), 10);
        if (n > total) total = n;
    });
    var max = parseInt(doc.select('input.js-pageJumpPage').attr('max'), 10);
    if (max > total) total = max;
    return { current: current, total: total };
}

// Link trang kế (nút "Tiếp" của `.pageNav`), tuyệt đối; hết trang ⇒ "".
function nextPageUrl(doc) {
    var next = firstOf(doc, 'a.pageNav-jump--next');
    return next ? absUrl(next.attr('href')) : '';
}

// ---------------------------------------------------------------- Chuỗi / số

function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function cleanText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

// "26,129" / "1.234" ⇒ 26129 (bỏ dấu phân cách nghìn). Không có số ⇒ 0.
function toInt(text) {
    return parseInt(String(text || '').replace(/[^\d]/g, ''), 10) || 0;
}

// Màu nhãn tiền tố chủ đề XenForo (`label--<màu>`) ⇒ [nền, chữ] cho `<tag bg color>` của Tàng Công Các.
var LABEL_COLORS = {
    'red': ['#d32f2f', '#ffffff'], 'orange': ['#f57c00', '#ffffff'], 'yellow': ['#fbc02d', '#000000'],
    'green': ['#388e3c', '#ffffff'], 'lightGreen': ['#7cb342', '#ffffff'], 'olive': ['#827717', '#ffffff'],
    'blue': ['#1976d2', '#ffffff'], 'skyBlue': ['#0288d1', '#ffffff'], 'royalBlue': ['#303f9f', '#ffffff'],
    'purple': ['#7b1fa2', '#ffffff'], 'gray': ['#616161', '#ffffff'], 'silver': ['#9e9e9e', '#000000'],
    'primary': ['#185886', '#ffffff'], 'accent': ['#e8a32a', '#000000']
};

// Nhãn tiền tố (`.label`) của một tên chủ đề ⇒ chuỗi `<tag bg color>…</tag> ` đặt trước tên.
function labelTags(el) {
    var out = '';
    el.select('.label').forEach(function (label) {
        var text = cleanText(label.text());
        if (!text) return;
        var colors = null;
        var m = /label--([A-Za-z]+)/.exec(String(label.className() || ''));
        if (m && LABEL_COLORS[m[1]]) colors = LABEL_COLORS[m[1]];
        out += colors
            ? '<tag bg="' + colors[0] + '" color="' + colors[1] + '">' + escapeHtml(text) + '</tag> '
            : '<tag>' + escapeHtml(text) + '</tag> ';
    });
    return out;
}

// Ảnh đại diện trong một khối (bỏ avatar chữ cái mặc định — không có `img`).
function avatarOf(el) {
    var img = firstOf(el, 'img');
    if (!img) return '';
    return absUrl(img.attr('src'));
}

// ---------------------------------------------------------------- Ván (node)

// Một `.node` của trang chủ / chuyên mục ⇒ item ván (`threads`, `posts`, action mở danh sách chủ đề) hoặc null
// (liên kết ngoài, trang tĩnh). Chuyên mục (`node--category`) ⇒ action `explore` (trang các ván con).
function nodeItem(node) {
    var a = firstOf(node, '.node-title a');
    if (!a) return null;
    var link = absUrl(a.attr('href'));
    var name = cleanText(a.text());
    if (!link || !name || link.indexOf(BASE_URL) !== 0) return null;
    var cls = String(node.className() || '');
    if (/node--link|node--page/.test(cls)) return null;
    var stats = node.select('.node-stats dd');
    if (stats.size() === 0) stats = node.select('.node-statsMeta dd');
    var item = {
        name: name,
        link: link,
        description: cleanText(node.select('.node-description').text()),
        threads: stats.size() > 0 ? cleanText(stats.get(0).text()) : '',
        posts: stats.size() > 1 ? cleanText(stats.get(1).text()) : '',
        host: BASE_URL
    };
    if (!item.threads && !item.posts) item.threads = '–';
    item.action = /node--category/.test(cls)
        ? { type: 'explore', name: name, script: 'explore.js', input: link }
        : { type: 'list', name: name, script: 'list.js', input: link };
    return item;
}

// Ván con liệt kê trong một `.node` (danh sách phẳng / menu "Diễn đàn con") ⇒ item ván (tên "↳ …").
function subNodeItems(node, parentName) {
    var items = [];
    node.select('.node-subNodeFlatList a.subNodeLink, .node-subNodeMenu a.menu-linkRow').forEach(function (a) {
        var link = absUrl(a.attr('href'));
        var name = cleanText(a.text());
        if (!link || !name || link.indexOf(BASE_URL) !== 0) return;
        var isCategory = /subNodeLink--category/.test(String(a.className() || ''));
        items.push({
            name: '↳ ' + name,
            link: link,
            description: 'Box con của ' + parentName,
            threads: '–',
            host: BASE_URL,
            action: isCategory
                ? { type: 'explore', name: name, script: 'explore.js', input: link }
                : { type: 'list', name: name, script: 'list.js', input: link }
        });
    });
    return items;
}

// Mọi ván của một trang (trang chủ / chuyên mục): [{ title, items }] theo khối chuyên mục; trang không chia khối ⇒ một nhóm.
function boardGroups(doc) {
    var groups = [];
    var seen = {};
    function collect(container) {
        var items = [];
        container.select('.node').forEach(function (node) {
            var item = nodeItem(node);
            if (!item || seen[item.link]) return;
            seen[item.link] = true;
            items.push(item);
            subNodeItems(node, item.name).forEach(function (sub) {
                if (seen[sub.link]) return;
                seen[sub.link] = true;
                items.push(sub);
            });
        });
        return items;
    }
    doc.select('.block--category').forEach(function (block) {
        var headerLink = firstOf(block, '.block-header a');
        var title = cleanText(headerLink ? headerLink.text() : block.select('.block-header').text());
        var items = collect(block);
        if (items.length) groups.push({ title: title || SITE_NAME, items: items });
    });
    if (!groups.length) {
        var items = collect(doc);
        if (items.length) groups.push({ title: cleanText(doc.select('h1.p-title-value').text()) || SITE_NAME, items: items });
    }
    return groups;
}

// ---------------------------------------------------------------- Chủ đề trong danh sách

// Một `.structItem--thread` ⇒ item chủ đề (`type: forum`) hoặc null.
function threadItem(e) {
    var title = firstOf(e, '.structItem-title');
    if (!title) return null;
    var a = firstOf(title, 'a[data-tp-primary]') || lastOf(title, 'a[href*="/t/"], a[href*="/threads/"]');
    if (!a) return null;
    var link = threadBase(a.attr('href'));
    var text = cleanText(a.text());
    if (!link || !text) return null;
    var meta = e.select('.structItem-cell--meta dd');
    var item = {
        name: labelTags(title) + escapeHtml(text),
        link: link,
        host: BASE_URL,
        type: 'forum',
        author: cleanText(e.attr('data-author')) || cleanText(e.select('.structItem-minor .username').text()),
        avatar: avatarOf(firstOf(e, '.structItem-cell--icon') || e),
        time: String(e.select('.structItem-startDate time').attr('data-timestamp') || ''),
        replies: meta.size() > 0 ? cleanText(meta.get(0).text()) : '',
        views: meta.size() > 1 ? cleanText(meta.get(1).text()) : '',
        pinned: e.select('.structItem-status--sticky').size() > 0,
        locked: e.select('.structItem-status--locked').size() > 0
    };
    var lastUser = cleanText(e.select('.structItem-cell--latest .username').text());
    var lastTime = String(e.select('.structItem-cell--latest time').attr('data-timestamp') || '');
    if (lastUser || lastTime) item.last_post = { user: lastUser, time: lastTime };
    // "Bài mới" / tìm kiếm: tên ván nằm trong dòng phụ (link tới /f/ hoặc /forums/).
    var board = lastOf(e, '.structItem-parts a[href*="/f/"], .structItem-parts a[href*="/forums/"]');
    if (board) item.board = cleanText(board.text());
    var pages = lastOf(e, '.structItem-pageJump a');
    if (pages) item.description = toInt(pages.text()) + ' trang';
    return item;
}

// Mọi chủ đề của một trang danh sách (bỏ trùng theo link).
function threadItems(doc) {
    var data = [];
    var seen = {};
    doc.select('.structItem--thread').forEach(function (e) {
        var item = threadItem(e);
        if (!item || seen[item.link]) return;
        seen[item.link] = true;
        data.push(item);
    });
    return data;
}

// ---------------------------------------------------------------- Nội dung bài

// Dọn `.bbWrapper` của một bài thành HTML cho bộ vẽ của app: trích dẫn có "X đã nói:" đậm, spoiler thành trích dẫn thu
// gọn, ảnh tải lười lấy link thật (ảnh đính kèm thu nhỏ ⇒ ảnh gốc), biểu tượng cảm xúc thành ảnh cỡ chữ, thẻ xem trước link
// thành một dòng link, video lấy `data-src`. Sửa thẳng trên phần tử rồi trả `html()`.
function cleanContent(el) {
    if (!el) return '';
    el.select('noscript, script, style, .bbCodeBlock-expandLink, .bbCodeBlock-shrinkLink, .js-unfurl-favicon').remove();

    // Trích dẫn: tiêu đề "X đã nói:" (link nhảy tới bài gốc) ⇒ chữ đậm.
    el.select('.bbCodeBlock--quote > .bbCodeBlock-title').forEach(function (t) {
        var text = cleanText(t.text());
        t.setHtml(text ? '<b>' + escapeHtml(text) + '</b>' : '');
    });

    // Ảnh.
    el.select('img').forEach(function (img) {
        var cls = String(img.className() || '');
        if (/smilie|emoji/.test(cls)) {
            var icon = absUrl(img.attr('src'));
            if (icon) img.setAttr('src', icon);
            img.setAttr('srcset', '');
            img.setAttr('data-inline', '1');
            img.setAttr('title', '');
            return;
        }
        var src = pickImage(img);
        if (!src) {
            img.remove();
            return;
        }
        img.setAttr('src', src);
        img.setAttr('data-src', src);
        img.setAttr('data-url', '');
        img.setAttr('srcset', '');
        img.setAttr('title', '');
        img.setAttr('width', '');
        img.setAttr('height', '');
    });

    // Video tải lười: `<source data-src>`.
    el.select('video source[data-src], video[data-src]').forEach(function (s) {
        var src = absUrl(s.attr('data-src'));
        if (src) s.setAttr('src', src);
    });
    el.select('video[data-poster]').forEach(function (v) {
        var poster = absUrl(v.attr('data-poster'));
        if (poster) v.setAttr('poster', poster);
    });

    // Thẻ xem trước link (unfurl) ⇒ "🔗 Tên trang" + mô tả, trong một trích dẫn ngắn.
    el.select('.bbCodeBlock--unfurl').forEach(function (u) {
        var url = absUrl(u.attr('data-url'));
        var title = cleanText(u.select('.contentRow-header').text()) || url;
        var desc = cleanText(u.select('.contentRow-snippet').text());
        u.removeClass('bbCodeBlock--unfurl');
        u.setHtml(url
            ? '<blockquote><p>🔗 <a href="' + escapeHtml(url) + '">' + escapeHtml(title) + '</a></p>' + (desc ? '<p><i>' + escapeHtml(desc) + '</i></p>' : '') + '</blockquote>'
            : '');
    });

    // Spoiler ⇒ trích dẫn thu gọn có tiêu đề. Lặp tới khi hết (spoiler lồng nhau: thay ngoài trước, trong lộ ra ở lượt sau).
    for (var guard = 0; guard < 50; guard++) {
        var sp = firstOf(el, '.bbCodeSpoiler');
        if (!sp) break;
        var label = cleanText(sp.select('.bbCodeSpoiler-button .button-text').text()) || 'Spoiler';
        var body = firstOf(sp, '.bbCodeSpoiler-content');
        var inner = body ? body.html() : '';
        sp.removeClass('bbCodeSpoiler');
        sp.setHtml('<blockquote data-fold="1"><p><b>' + escapeHtml(label) + '</b></p>' + inner + '</blockquote>');
    }
    el.select('button').remove();

    return String(el.html() || '').trim();
}

// Link ảnh thật của một `img` trong bài: ảnh đính kèm thu nhỏ bọc trong link tới ảnh gốc ⇒ link gốc; ảnh tải lười ⇒
// `data-src` (proxy / đính kèm của diễn đàn); không có ⇒ `src` / `data-url` (bỏ `data:`).
function pickImage(img) {
    var parent = img.parent();
    if (parent && String(parent.tagName()).toLowerCase() === 'a') {
        var href = absUrl(parent.attr('href'));
        if (/\/attachments\//.test(href)) return href;
    }
    var candidates = [img.attr('data-src'), img.attr('src'), img.attr('data-url')];
    for (var i = 0; i < candidates.length; i++) {
        var url = absUrl(candidates[i]);
        if (url) return url;
    }
    return '';
}

// Tệp đính kèm cuối bài: ảnh ⇒ HTML `<img>` nối vào nội dung; tệp khác ⇒ `attachments` của hợp đồng.
function postAttachments(article) {
    var images = [];
    var files = [];
    article.select('.message-attachments li.file, .message-attachments li.attachment').forEach(function (li) {
        var a = firstOf(li, 'a.file-preview') || firstOf(li, 'a[href*="/attachments/"]');
        var link = a ? absUrl(a.attr('href')) : '';
        if (!link) return;
        var name = cleanText(li.select('.file-name').text()) || cleanText(li.select('img').attr('alt'));
        var kind = String(a ? a.attr('data-type') : '').toLowerCase();
        if (kind === 'image' || !kind && li.select('img').size() > 0 && /\.(jpe?g|png|gif|webp|bmp|heic|avif)\b/i.test(name || link)) {
            images.push('<p><img src="' + escapeHtml(link) + '"></p>');
        } else if (kind === 'video' || /\.(mp4|m4v|mov|webm)\b/i.test(name)) {
            images.push('<video controls src="' + escapeHtml(link) + '"></video>');
        } else {
            files.push({ type: 'file', link: link, name: name, size: cleanText(li.select('.file-meta').text()) });
        }
    });
    return { html: images.join(''), files: files };
}

// Hàng cảm xúc: biểu tượng từng loại; một loại ⇒ đếm vào loại đó, nhiều loại ⇒ tổng vào `likes`. Người thả = tên trong
// dòng "A, B và N người khác".
function postReactions(article) {
    var total = toInt(article.select('.message-microdata meta[itemprop="userInteractionCount"]').attr('content'));
    var reactions = [];
    article.select('.reactionsBar .reactionSummary img').forEach(function (img) {
        reactions.push({ type: cleanText(img.attr('title') || img.attr('alt')), icon: absUrl(img.attr('src')), count: 0, users: [] });
    });
    var users = [];
    article.select('.reactionsBar-link bdi').forEach(function (b) {
        var name = cleanText(b.text());
        if (name) users.push(name);
    });
    if (reactions.length === 0 && total > 0) {
        return { reactions: [], likes: total };
    }
    if (reactions.length === 1) {
        reactions[0].count = Math.max(total, users.length);
        reactions[0].users = users;
        return { reactions: reactions, likes: 0 };
    }
    if (reactions.length > 1) reactions[0].users = users;
    return { reactions: reactions, likes: total };
}

// Một `article.message--post` ⇒ bài (hợp đồng `posts.js`) hoặc null (bài bị xoá / ẩn không có nội dung).
function postItem(article, starter) {
    var body = firstOf(article, '.message-body .bbWrapper');
    if (!body) return null;
    var userBox = firstOf(article, '.message-user') || article;
    var name = cleanText(article.attr('data-author')) || cleanText(userBox.select('.message-name').text());
    var user = {
        name: name || 'Khách',
        avatar: avatarOf(firstOf(userBox, '.message-avatar') || userBox),
        link: absUrl(userBox.select('.message-name a').attr('href')),
        title: cleanText(userBox.select('.message-userTitle').text()),
        badges: [],
        online: userBox.select('.message-avatar-online').size() > 0
    };
    userBox.select('.message-userBanner').forEach(function (b) {
        var text = cleanText(b.text());
        if (text) user.badges.push(text);
    });
    userBox.select('.message-userExtras dl').forEach(function (dl) {
        var key = cleanText(dl.select('dt').text()).toLowerCase();
        var value = cleanText(dl.select('dd').text());
        if (/tham gia|joined/.test(key)) user.joined = value;
        else if (/bài viết|messages|posts/.test(key)) user.posts_count = toInt(value);
        else if (/reaction|cảm xúc|điểm/.test(key)) user.reputation = value;
    });

    var permalink = firstOf(article, '.message-attribution-opposite a[href*="post-"], .message-attribution-main a');
    var floorLink = lastOf(article, '.message-attribution-opposite li');
    var floor = floorLink ? String(cleanText(floorLink.text())).replace(/^#/, '').replace(/[.,]/g, '') : '';
    var attachments = postAttachments(article);
    var reactions = postReactions(article);
    var post = {
        id: String(article.attr('data-content') || article.attr('id') || ''),
        floor: /^\d+$/.test(floor) ? floor : '',
        url: permalink ? absUrl(permalink.attr('href')) : '',
        is_op: !!starter && name === starter,
        time: String(article.select('.message-attribution-main time').attr('data-timestamp') || ''),
        user: user,
        content: cleanContent(body) + attachments.html,
        content_format: 'html',
        reactions: reactions.reactions,
        likes: reactions.likes,
        attachments: attachments.files
    };
    var edited = article.select('.message-lastEdit time').attr('data-timestamp');
    if (edited) post.edited = { time: String(edited) };
    var signature = firstOf(article, '.message-signature .bbWrapper');
    if (signature) {
        var sig = cleanContent(signature);
        if (sig) {
            post.signature = sig;
            post.signature_format = 'html';
        }
    }
    return post;
}

// Người lập chủ đề (dòng mô tả dưới tên chủ đề).
function threadStarter(doc) {
    var starter = firstOf(doc, '.p-description .username');
    return starter ? cleanText(starter.text()) : '';
}
