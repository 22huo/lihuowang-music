// 模拟数据：用于跨端本地音乐播放器视觉原型
const ALBUMS = [
  { id: 'alb-01', name: '城市夜行', artist: '林间电台', year: 2024, c1: '#7C96A6', c2: '#A8B8C2', desc: '合成器与潮湿鼓点的深夜漫游' },
  { id: 'alb-02', name: '海岸线', artist: '夏日邮局', year: 2023, c1: '#8FA9A0', c2: '#B8C7B8', desc: '海风、磁带与 Slow Pop' },
  { id: 'alb-03', name: '旧房间', artist: '陈默', year: 2021, c1: '#C1A06A', c2: '#D6C2A0', desc: '用木吉他记录的十个房间' },
  { id: 'alb-04', name: '未完成的夏天的歌', artist: '玻璃尘埃', year: 2022, c1: '#C89B98', c2: '#DDBBB5', desc: '独立摇滚与少年心气' },
  { id: 'alb-05', name: 'Amber Hours', artist: 'Northbound', year: 2020, c1: '#6F8CA0', c2: '#9AB0BC', desc: 'Late night ambient sessions' },
  { id: 'alb-06', name: '凌晨四点', artist: '纸飞机乐队', year: 2025, c1: '#7A7F8C', c2: '#A6A9B3', desc: '在城市醒来之前写完的歌' },
  { id: 'alb-07', name: '山与海之间', artist: '自然卷', year: 2019, c1: '#8FA38E', c2: '#BCC9B4', desc: '民谣、手鼓与木管' },
  { id: 'alb-08', name: '回声剧场', artist: 'Various Artists', year: 2018, c1: '#9A8FA8', c2: '#C0B4C6', desc: '独立电子合辑' },
  { id: 'alb-09', name: '晴天以后', artist: '许南', year: 2023, c1: '#C2A578', c2: '#DCC8A8', desc: '一场关于雨后的独白' },
  { id: 'alb-10', name: 'Slow Motion', artist: 'Kite', year: 2022, c1: '#7E9BAB', c2: '#AEC0C9', desc: 'Chillhop beats to slow down' },
  { id: 'alb-11', name: '午后三点', artist: '苏也', year: 2024, c1: '#C79F9A', c2: '#E0C4BE', desc: '一杯咖啡写完的 Bossa Nova' },
  { id: 'alb-12', name: '失重', artist: '低空飞行', year: 2025, c1: '#8B8FA6', c2: '#B7B9C8', desc: '后摇与太空回声' }
];

const TRACKS = [
  { id: 't001', title: '霓虹雨', artist: '林间电台', album: '城市夜行', albumId: 'alb-01', year: 2024, trackNo: 1, discNo: 1, duration: 243, format: 'FLAC', bitrate: '16bit/44.1kHz', path: 'D:/音乐/林间电台 - 城市夜行/01 霓虹雨.flac', playCount: 42, status: 'ok', source: 'tag' },
  { id: 't002', title: '末班地铁', artist: '林间电台', album: '城市夜行', albumId: 'alb-01', year: 2024, trackNo: 2, discNo: 1, duration: 218, format: 'FLAC', bitrate: '16bit/44.1kHz', path: 'D:/音乐/林间电台 - 城市夜行/02 末班地铁.flac', playCount: 31, status: 'ok', source: 'tag' },
  { id: 't003', title: '凌晨的便利店', artist: '林间电台', album: '城市夜行', albumId: 'alb-01', year: 2024, trackNo: 3, discNo: 1, duration: 265, format: 'FLAC', bitrate: '16bit/44.1kHz', path: 'D:/音乐/林间电台 - 城市夜行/03 凌晨的便利店.flac', playCount: 18, status: 'ok', source: 'tag' },
  { id: 't004', title: '海边的旧车票', artist: '夏日邮局', album: '海岸线', albumId: 'alb-02', year: 2023, trackNo: 1, discNo: 1, duration: 231, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/夏日邮局 - 海岸线/01 海边的旧车票.mp3', playCount: 57, status: 'ok', source: 'tag' },
  { id: 't005', title: '潮汐来信', artist: '夏日邮局', album: '海岸线', albumId: 'alb-02', year: 2023, trackNo: 2, discNo: 1, duration: 254, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/夏日邮局 - 海岸线/02 潮汐来信.mp3', playCount: 29, status: 'ok', source: 'tag' },
  { id: 't006', title: '遮阳帽', artist: '夏日邮局', album: '海岸线', albumId: 'alb-02', year: 2023, trackNo: 3, discNo: 1, duration: 198, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/夏日邮局 - 海岸线/03 遮阳帽.mp3', playCount: 12, status: 'ok', source: 'tag' },
  { id: 't007', title: '旧房间', artist: '陈默', album: '旧房间', albumId: 'alb-03', year: 2021, trackNo: 1, discNo: 1, duration: 276, format: 'FLAC', bitrate: '24bit/48kHz', path: 'D:/音乐/陈默 - 旧房间/01 旧房间.flac', playCount: 63, status: 'ok', source: 'tag' },
  { id: 't008', title: '墙上的时钟', artist: '陈默', album: '旧房间', albumId: 'alb-03', year: 2021, trackNo: 2, discNo: 1, duration: 224, format: 'FLAC', bitrate: '24bit/48kHz', path: 'D:/音乐/陈默 - 旧房间/02 墙上的时钟.flac', playCount: 24, status: 'ok', source: 'tag' },
  { id: 't009', title: '二十七岁', artist: '陈默', album: '旧房间', albumId: 'alb-03', year: 2021, trackNo: 3, discNo: 1, duration: 302, format: 'FLAC', bitrate: '24bit/48kHz', path: 'D:/音乐/陈默 - 旧房间/03 二十七岁.flac', playCount: 36, status: 'ok', source: 'tag' },
  { id: 't010', title: '把夏天留在门后', artist: '玻璃尘埃', album: '未完成的夏天的歌', albumId: 'alb-04', year: 2022, trackNo: 1, discNo: 1, duration: 211, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/玻璃尘埃 - 未完成的夏天的歌/01 把夏天留在门后.mp3', playCount: 48, status: 'ok', source: 'tag' },
  { id: 't011', title: '单车与晚风', artist: '玻璃尘埃', album: '未完成的夏天的歌', albumId: 'alb-04', year: 2022, trackNo: 2, discNo: 1, duration: 236, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/玻璃尘埃 - 未完成的夏天的歌/02 单车与晚风.mp3', playCount: 21, status: 'ok', source: 'tag' },
  { id: 't012', title: 'Amber Sky', artist: 'Northbound', album: 'Amber Hours', albumId: 'alb-05', year: 2020, trackNo: 1, discNo: 1, duration: 342, format: 'FLAC', bitrate: '16bit/44.1kHz', path: 'D:/音乐/Northbound - Amber Hours/01 Amber Sky.flac', playCount: 17, status: 'ok', source: 'tag' },
  { id: 't013', title: 'Slow Train', artist: 'Northbound', album: 'Amber Hours', albumId: 'alb-05', year: 2020, trackNo: 2, discNo: 1, duration: 389, format: 'FLAC', bitrate: '16bit/44.1kHz', path: 'D:/音乐/Northbound - Amber Hours/02 Slow Train.flac', playCount: 9, status: 'ok', source: 'tag' },
  { id: 't014', title: '凌晨四点', artist: '纸飞机乐队', album: '凌晨四点', albumId: 'alb-06', year: 2025, trackNo: 1, discNo: 1, duration: 288, format: 'FLAC', bitrate: '24bit/48kHz', path: 'D:/音乐/纸飞机乐队 - 凌晨四点/01 凌晨四点.flac', playCount: 71, status: 'ok', source: 'tag' },
  { id: 't015', title: '空白街道', artist: '纸飞机乐队', album: '凌晨四点', albumId: 'alb-06', year: 2025, trackNo: 2, discNo: 1, duration: 317, format: 'FLAC', bitrate: '24bit/48kHz', path: 'D:/音乐/纸飞机乐队 - 凌晨四点/02 空白街道.flac', playCount: 33, status: 'ok', source: 'tag' },
  { id: 't016', title: '山与海之间', artist: '自然卷', album: '山与海之间', albumId: 'alb-07', year: 2019, trackNo: 1, discNo: 1, duration: 259, format: 'MP3', bitrate: '256kbps', path: 'D:/音乐/自然卷 - 山与海之间/01 山与海之间.mp3', playCount: 15, status: 'ok', source: 'tag' },
  { id: 't017', title: '风从左边来', artist: '自然卷', album: '山与海之间', albumId: 'alb-07', year: 2019, trackNo: 2, discNo: 1, duration: 247, format: 'MP3', bitrate: '256kbps', path: 'D:/音乐/自然卷 - 山与海之间/02 风从左边来.mp3', playCount: 8, status: 'ok', source: 'tag' },
  { id: 't018', title: '回声剧场', artist: 'Various Artists', album: '回声剧场', albumId: 'alb-08', year: 2018, trackNo: 1, discNo: 1, duration: 364, format: 'AAC', bitrate: '256kbps', path: 'D:/音乐/合辑/回声剧场/01 回声剧场.m4a', playCount: 6, status: 'ok', source: 'tag' },
  { id: 't019', title: '晴天以后', artist: '许南', album: '晴天以后', albumId: 'alb-09', year: 2023, trackNo: 1, discNo: 1, duration: 228, format: 'MP3', bitrate: '320kbps', path: 'D:/音乐/许南 - 晴天以后/01 晴天以后.mp3', playCount: 39, status: 'ok', source: 'tag' },
  { id: 't020', title: 'Slow Motion', artist: 'Kite', album: 'Slow Motion', albumId: 'alb-10', year: 2022, trackNo: 1, discNo: 1, duration: 187, format: 'OGG', bitrate: 'Vorbis q8', path: 'D:/音乐/Kite - Slow Motion/01 Slow Motion.ogg', playCount: 26, status: 'ok', source: 'tag' },
  { id: 't021', title: '午后三点', artist: '苏也', album: '午后三点', albumId: 'alb-11', year: 2024, trackNo: 1, discNo: 1, duration: 203, format: 'WAV', bitrate: '16bit/44.1kHz', path: 'D:/音乐/苏也 - 午后三点/01 午后三点.wav', playCount: 14, status: 'ok', source: 'tag' },
  { id: 't022', title: '失重', artist: '低空飞行', album: '失重', albumId: 'alb-12', year: 2025, trackNo: 1, discNo: 1, duration: 412, format: 'FLAC', bitrate: '24bit/96kHz', path: 'D:/音乐/低空飞行 - 失重/01 失重.flac', playCount: 52, status: 'ok', source: 'tag' },
  { id: 't023', title: '【站点】林间电台 - 霓虹雨 (Live)', artist: '未知艺术家', album: '', albumId: '', year: 0, trackNo: 0, discNo: 0, duration: 251, format: 'MP3', bitrate: '128kbps', path: 'D:/下载/林间电台 - 霓虹雨 (Live) [站点].mp3', playCount: 0, status: 'pending', source: 'filename' },
  { id: 't024', title: '04. 无名曲', artist: '', album: '未命名专辑', albumId: '', year: 0, trackNo: 4, discNo: 1, duration: 196, format: 'MP3', bitrate: '192kbps', path: 'D:/下载/未知/04. 无名曲.mp3', playCount: 0, status: 'pending', source: 'filename' },
  { id: 't025', title: '玻璃尘埃 - 单车与晚风', artist: '玻璃尘埃', album: '', albumId: '', year: 0, trackNo: 0, discNo: 0, duration: 238, format: 'M4A', bitrate: '256kbps', path: 'D:/下载/玻璃尘埃 - 单车与晚风.m4a', playCount: 0, status: 'pending', source: 'guess' }
];

const PLAYLISTS = [
  { id: 'pl-01', name: '通勤 · 地铁到公司', desc: '适合早高峰的轻电子与 Indie Pop', trackIds: ['t001', 't002', 't004', 't010', 't019', 't020'], c1: '#7C96A6', c2: '#A3B4BE' },
  { id: 'pl-02', name: '深夜写代码', desc: '没有人声，保持专注', trackIds: ['t012', 't013', 't018', 't022'], c1: '#6F7784', c2: '#9AA0A9' },
  { id: 'pl-03', name: '周末的阳台', desc: '咖啡、阳光和慢一点的节奏', trackIds: ['t005', 't006', 't016', 't021'], c1: '#C1A06A', c2: '#D8C7A8' },
  { id: 'pl-04', name: '雨天独白', desc: '陈默与纸飞机乐队', trackIds: ['t007', 't008', 't009', 't014', 't015'], c1: '#C89B98', c2: '#DDBBB5' }
];

const FOLDERS = [
  { path: 'D:/音乐', name: '音乐', count: 22, size: '3.8 GB', children: [
    { path: 'D:/音乐/林间电台 - 城市夜行', name: '林间电台 - 城市夜行', count: 3, size: '286 MB' },
    { path: 'D:/音乐/夏日邮局 - 海岸线', name: '夏日邮局 - 海岸线', count: 3, size: '198 MB' },
    { path: 'D:/音乐/陈默 - 旧房间', name: '陈默 - 旧房间', count: 3, size: '412 MB' },
    { path: 'D:/音乐/玻璃尘埃 - 未完成的夏天的歌', name: '玻璃尘埃 - 未完成的夏天的歌', count: 2, size: '156 MB' },
    { path: 'D:/音乐/Northbound - Amber Hours', name: 'Northbound - Amber Hours', count: 2, size: '328 MB' },
    { path: 'D:/音乐/纸飞机乐队 - 凌晨四点', name: '纸飞机乐队 - 凌晨四点', count: 2, size: '356 MB' }
  ] },
  { path: 'D:/下载', name: '下载', count: 3, size: '96 MB', children: [
    { path: 'D:/下载/未知', name: '未知', count: 1, size: '28 MB' }
  ] }
];

const DEVICES = [
  { id: 'dev-01', name: 'MacBook Pro', type: 'laptop', ip: '192.168.1.23', status: 'online', lastSync: '刚刚', paired: true },
  { id: 'dev-02', name: 'iPhone 16', type: 'phone', ip: '192.168.1.41', status: 'online', lastSync: '12 分钟前', paired: true },
  { id: 'dev-03', name: '客厅 NAS', type: 'drive', ip: '192.168.1.8', status: 'offline', lastSync: '昨天 21:40', paired: false }
];

const PENDING = [
  { id: 'p001', title: '【站点】林间电台 - 霓虹雨 (Live)', reason: '标题含站点标识与格式标记', confidence: 42, suggestion: '霓虹雨 · 林间电台', source: '文件名推断' },
  { id: 'p002', title: '04. 无名曲', reason: '艺术家与专辑字段缺失', confidence: 58, suggestion: '待补全 · 04', source: '文件名推断' },
  { id: 'p003', title: '玻璃尘埃 - 单车与晚风', reason: '可能存在重复曲目', confidence: 76, suggestion: '合并到「单车与晚风」', source: '疑似重复' },
  { id: 'p004', title: '晴天以后 (Live)', reason: '标签编码疑似 GBK 乱码', confidence: 35, suggestion: '晴天以后 · 许南', source: '编码检测' },
  { id: 'p005', title: 'Untitled 03', reason: '标题缺失，音轨号存在', confidence: 61, suggestion: '未命名曲目 03', source: '路径推断' }
];

const CONFLICTS = [
  { id: 'c001', entity: '歌单「通勤 · 地铁到公司」', local: '本机修改 · 14:32', remote: 'MacBook Pro · 14:35', type: '歌单' },
  { id: 'c002', entity: '曲目「霓虹雨」的艺术家', local: '林间电台', remote: '林间电台 / 电台', type: '标签' },
  { id: 'c003', entity: '专辑「凌晨四点」的封面', local: '上传封面 · 09:12', remote: '内嵌封面 · 昨天', type: '封面' }
];

const LYRICS = [
  '[00:00] 霓虹雨',
  '[00:18] 雨落在招牌的背面',
  '[00:31] 我们把夜色折成两半',
  '[00:45] 一辆车驶过潮湿的街',
  '[01:02] 把沉默照得很亮',
  '[01:20] 你说这座城市太吵',
  '[01:36] 却把窗户开到最大',
  '[01:54] 让风替我们说完',
  '[02:12] 那些没说出口的话',
  '[02:34] 霓虹雨 下个不停',
  '[02:52] 我们在路口等天明',
  '[03:12] 霓虹雨 慢慢停息',
  '[03:34] 只剩回声留在掌心'
];

if (typeof module !== 'undefined') {
  module.exports = { ALBUMS, TRACKS, PLAYLISTS, FOLDERS, DEVICES, PENDING, CONFLICTS, LYRICS };
}
