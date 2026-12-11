load('config.js');

// Tab của nguồn: bài hot của 步行街 + các box giải trí đông người ⇒ `list.js`.
function execute() {
    var tabs = [['步行街热帖', '/all-gambia'], ['步行街主干道', '/topic-daily'], ['恋爱区', '/love'], ['影视区', '/ent'],
        ['娱乐圈', '/59'], ['网络文学区', '/611'], ['文学区', '/609'], ['游戏区', '/game'], ['影视娱乐热帖', '/all-ent']];
    return Response.success(tabs.map(function (t) {
        return { title: t[0], input: BASE_URL + t[1], script: 'list.js' };
    }));
}
