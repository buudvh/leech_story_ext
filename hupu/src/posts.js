load('config.js');

// Một trang của chủ đề (hợp đồng `posts.js`) — `bbs.hupu.com/<tid>.html` / `<tid>-<n>.html`, dữ liệu ở `__NEXT_DATA__`:
// trang 1 = bài chính + các trả lời "亮" (nổi bật) + 20 trả lời đầu; trang sau = 20 trả lời. `page` = số trang ("" ⇒ 1).
function execute(url, page) {
    var tid = threadId(url);
    if (!tid) return Response.error('Không nhận ra link chủ đề: ' + url);
    var n = parseInt(page, 10);
    if (!n || n < 1) n = 1;
    var target = BASE_URL + '/' + tid + (n > 1 ? '-' + n : '') + '.html';
    var result = loadText(target);
    if (result.error) return result.error;
    var props = nextPageProps(result.text);
    var detail = props && props.detail;
    if (!detail || !detail.thread) {
        var reason = props && props.detailErrorInfo ? JSON.stringify(props.detailErrorInfo) : '';
        return Response.error('Không đọc được chủ đề (bị xoá / cần đăng nhập?) ' + reason + ': ' + target);
    }
    var thread = detail.thread;
    var replies = detail.replies || {};
    var current = parseInt(replies.current, 10) || n;
    var size = parseInt(replies.size, 10) || 20;
    var total = Math.max(parseInt(replies.total, 10) || 1, 1);
    var posts = [];
    if (current === 1) {
        posts.push(mainPost(thread));
        (detail.lights || []).forEach(function (r) {
            var post = replyPost(r, '');
            post.id = 'light-' + post.id;
            post.user.badges = ['Nổi bật'];
            posts.push(post);
        });
    }
    (replies.list || []).forEach(function (r, i) {
        posts.push(replyPost(r, String((current - 1) * size + i + 1)));
    });
    return Response.success({ posts: posts, page: current, total_pages: total, headers: IMAGE_HEADERS },
        current < total ? String(current + 1) : '');
}

function userOf(author, location) {
    author = author || {};
    return {
        name: author.puname || 'JR',
        id: String(author.puid || ''),
        avatar: String(author.header || ''),
        link: String(author.url || ''),
        title: location ? 'IP ' + location : '',
        role: author.isAdmin ? 'Quản trị' : ''
    };
}

function mainPost(thread) {
    var content = String(thread.content || '');
    if (thread.video) {
        content = '<video controls src="' + escapeHtml(thread.video) + '"'
            + (thread.videoCover ? ' poster="' + escapeHtml(thread.videoCover) + '"' : '') + '></video>' + content;
    }
    return {
        id: 'thread-' + thread.tid,
        floor: '0',
        url: threadUrl(thread.tid),
        is_op: true,
        time: String(thread.createdAt || ''),
        user: userOf(thread.author, thread.location),
        content: content,
        content_format: 'html',
        likes: parseInt(thread.recommend, 10) || 0
    };
}

function replyPost(r, floor) {
    var removed = r.isDelete || r.isSelfDelete || r.isHidden || r.isAudit;
    var content = removed ? '<p><i>Trả lời đã bị xoá / ẩn.</i></p>' : String(r.content || '');
    var q = r.quote;
    if (q && !removed) {
        var who = q.author && q.author.puname ? q.author.puname : '';
        var quoted = q.isDelete || q.isSelfDelete || q.isHidden ? '<p><i>(đã xoá)</i></p>' : String(q.content || '');
        content = '<blockquote>' + (who ? '<p><b>' + escapeHtml(who) + ' đã nói:</b></p>' : '') + quoted + '</blockquote>' + content;
    }
    return {
        id: String(r.pid || ''),
        floor: floor,
        is_op: !!r.isStarter,
        time: String(r.createdAt || ''),
        user: userOf(r.author, r.location),
        content: content,
        content_format: 'html',
        likes: parseInt(r.allLightCount || r.count, 10) || 0
    };
}
