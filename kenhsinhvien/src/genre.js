load('config.js');
load('xf.js');

// "Thể loại" = mọi box của diễn đàn (trang chủ), chạm ⇒ danh sách chủ đề của box (`list.js`).
function execute() {
    var page = loadPage(BASE_URL + '/');
    if (page.error) return page.error;
    var data = [];
    boardGroups(page.doc).forEach(function (group) {
        group.items.forEach(function (item) {
            if (item.action && item.action.type === 'list') {
                data.push({ title: item.name.replace(/^↳ /, ''), input: item.link, script: 'list.js' });
            }
        });
    });
    return Response.success(data);
}
