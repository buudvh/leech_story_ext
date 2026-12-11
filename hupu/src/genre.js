load('config.js');

// "Thể loại" = mọi box ở thanh bên (theo khu, khu giải trí trước) ⇒ danh sách chủ đề của box (`list.js`).
function execute() {
    var page = loadText(BASE_URL + '/all-gambia');
    if (page.error) return page.error;
    var data = [];
    navGroups(Html.parse(page.text)).forEach(function (group) {
        group.boards.forEach(function (b) {
            data.push({ title: b.name, input: b.link, script: 'list.js' });
        });
    });
    return Response.success(data);
}
