function execute() {
    return Response.success([
        { title: 'Cập nhật', input: '/truyen-cap-nhat', script: 'gen.js' },
        { title: 'Trending', input: '/trending', script: 'gen.js' },
        { title: 'Xem nhiều', input: '/doc-nhieu', script: 'gen.js' },
        { title: 'Truyện hay', input: '/truyen-hay', script: 'gen.js' },
        { title: 'Mới đăng', input: '/truyen-moi', script: 'gen.js' },
        { title: 'Hoàn thành', input: '/tim-kiem?s=3', script: 'gen.js' }
    ]);
}
