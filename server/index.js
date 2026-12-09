// 启动入口：node server/index.js [port]
const app = require('./app');
const port = Number(process.env.PORT || process.argv[2] || 3000);
app.listen(port, () => {
  console.log(`音乐播放器 API 已启动: http://localhost:${port}`);
  console.log(`健康检查: http://localhost:${port}/api/health`);
});
