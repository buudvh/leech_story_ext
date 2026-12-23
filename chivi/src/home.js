function execute() {
    return Response.success([
        { title: 'Mới cập nhật', input: 'wn?_s=mtime', script: 'gen.js' },
        { title: 'Đang được đọc', input: 'wn?_s=atime', script: 'gen.js' },
        { title: 'Dịch sẵn: mới cập nhật', input: 'vt?_s=mtime', script: 'gen.js' },
        { title: 'Dịch sẵn: vừa thêm', input: 'vt?_s=ctime', script: 'gen.js' },
        { title: 'Dịch sẵn: xem nhiều', input: 'vt?_s=views', script: 'gen.js' }
    ]);
}
