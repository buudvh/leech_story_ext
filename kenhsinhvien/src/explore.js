load('config.js');
load('xf.js');

// Trang khám phá. Không có `input` (Trang chủ của nguồn) ⇒ các khối chuyên mục của trang chủ, mỗi khối một section
// `board_list` (chạm box ⇒ danh sách chủ đề), cuối là "Bài mới" tự nạp (`list.js`, cuộn tiếp). Có `input` (action
// `explore` của một chuyên mục) ⇒ các box của trang đó.
function execute(input) {
    var url = input ? absUrl(input) : BASE_URL + '/';
    var page = loadPage(url);
    if (page.error) return page.error;
    var sections = boardGroups(page.doc).map(function (group, i) {
        return { id: 'boards_' + i, type: 'board_list', title: group.title, items: group.items };
    });
    if (!input) {
        sections.push({ id: 'whats_new', type: 'thread_list', title: 'Bài mới', script: 'list.js', input: BASE_URL + '/whats-new/posts/' });
    }
    return Response.success(sections);
}
