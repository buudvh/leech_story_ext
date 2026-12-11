load('config.js');

// Trang khám phá: đầu trang là bài hot của 步行街 (tự nạp, `list.js`), sau đó mỗi khu ở thanh bên một section `board_list`
// (chạm box ⇒ danh sách chủ đề).
function execute(input) {
    var page = loadText(BASE_URL + '/all-gambia');
    if (page.error) return page.error;
    var sections = [{ id: 'hot', type: 'thread_list', title: '步行街热帖', script: 'list.js', input: BASE_URL + '/all-gambia' }];
    navGroups(Html.parse(page.text)).forEach(function (group, i) {
        sections.push({
            id: 'zone_' + i,
            type: 'board_list',
            title: group.title,
            items: group.boards.map(function (b) {
                return {
                    name: b.name,
                    link: b.link,
                    description: b.heat ? '热度 ' + b.heat : '',
                    host: BASE_URL,
                    action: { type: 'list', name: b.name, script: 'list.js', input: b.link }
                };
            })
        });
    });
    return Response.success(sections);
}
