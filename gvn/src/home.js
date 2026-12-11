load('config.js');

// Tab của nguồn: "Bài mới" (chủ đề có bài mới nhất toàn diễn đàn) + vài box đông nhất ⇒ `list.js`.
function execute() {
    var tabs = [{ title: 'Bài mới', input: BASE_URL + '/whats-new/posts/', script: 'list.js' }];
    FEATURED_BOARDS.forEach(function (b) {
        tabs.push({ title: b[0], input: BASE_URL + b[1], script: 'list.js' });
    });
    return Response.success(tabs);
}
