/* 墨水屏版（ink/）和火车版（train/）共用的内容。首页 index.html 自己另有一份仓库列表，新建仓库时两边都加。 */
const SINCE = '2019-08-20';                       // GitHub 注册日期
const dayOf = d => Math.round((Date.parse(d + 'T00:00Z') - Date.parse(SINCE + 'T00:00Z')) / 864e5);
const now0 = new Date();
const TODAY = [now0.getFullYear(), now0.getMonth() + 1, now0.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const DAYS = dayOf(TODAY);
const cnDate = d => { const [y, m, n] = d.split('-').map(Number); return `${y} 年 ${m} 月 ${n} 日`; };

// 名字、建立日期、来源（自己的写 0，fork 写原作者）、一句话说明
const REPOS = [
  ['test','2021-05-27',0,'第一个仓库'],
  ['HelloGitHub','2021-05-27','521xueweihan','分享有趣、入门级的开源项目'],
  ['mysql','2021-06-12','google','谷歌改过的 MySQL 数据库'],
  ['HyperskillProgect','2021-07-09',0,'Java 练习：咖啡机、影院座位、井字棋'],
  ['gwuse.github.io','2021-08-03',0,'你正在看的这个网站'],
  ['gwuse','2021-08-04',0,'GitHub 个人资料的配置'],
  ['cprimer','2021-08-04','andycai','C 和 C++ 入门'],
  ['cgcs-cse3013','2021-09-17',0,'只放了一个 1.txt'],
  ['comsil_5_github','2021-10-12',0,'用 C++ 写的链表和栈'],
  ['Capstone2HW7','2022-10-03',0,'一份 Python 作业'],
  ['GitPycharm','2022-10-03',0,'在 PyCharm 里练习用 Git'],
  ['tt','2025-03-11',0,'一个 Vue 项目'],
  ['tiktoklike','2025-03-11',0,'开源项目 Douyin-Vue 的副本，拿来部署'],
  ['MahjongCopilot','2025-03-25','latorc','雀魂麻将的实时 AI 指导'],
  ['hello-algo','2026-01-28','krahets','《Hello 算法》，带动画的算法教程'],
  ['sudoku.js','2026-12-26','robatron','出数独题，也能解'],
  ['py-markdown-table','2026-12-26','hvalev','生成排好版的 Markdown 表格'],
  ['srt','2026-12-26','cdown','读写和修改 SRT 字幕'],
  ['repren','2026-12-26','jlevy','批量改名和替换'],
  ['autobahn','2026-12-26','rams-design','存在 Markdown 文件里的看板'],
  ['duplicate-file-finder','2026-12-26','michaelkrisper','找出重复的文件'],
  ['pangu.py','2026-12-26','vinta','给中文和英文之间补空格'],
  ['iLRC','2026-12-26','iChochy','浏览器里的 LRC 歌词编辑器'],
  ['lyricpost','2026-12-26','palinkiewicz','把歌词做成分享图'],
  ['wiki-compiler','2026-12-26','Emmimal','把零散笔记编成互相链接的 wiki'],
  ['QuantumColorForge','2026-12-26','Alqudimi','做配色，也能从图片里取色'],
  ['tomodoro','2026-12-26','lazy-guy','番茄钟，带白噪音'],
  ['habit-tracker','2026-12-26','vincenzo-afk','记录习惯坚持了几天'],
  ['offline-whiteboard','2026-12-26','nocodework','断网也能用的白板'],
  ['pysubs2','2026-12-26','tkarabela','编辑字幕文件的 Python 库'],
].map(([name, date, from, about]) => ({name, date, from, about, url:`https://github.com/${from || 'gwuse'}/${name}`}));
const OWN = REPOS.filter(r => !r.from), FORKS = REPOS.filter(r => r.from);

const TOPICS = {
  '字幕和歌词':['pysubs2','srt','iLRC','lyricpost'],
  '文字和笔记':['pangu.py','py-markdown-table','autobahn','wiki-compiler'],
  '整理文件':['duplicate-file-finder','repren'],
  '画图和颜色':['offline-whiteboard','QuantumColorForge'],
  '安排时间':['tomodoro','habit-tracker'],
  '学编程':['hello-algo','HelloGitHub','cprimer','mysql'],
  '玩':['MahjongCopilot','sudoku.js'],
};
// 工具导航页里的东西
const TOOLS = {
  '图片':'压缩图片、改尺寸、裁剪、去掉背景、加水印、图片转文字、转成 JPG、转成 WebP',
  '视频和音频':'压缩视频、剪一段视频、合并视频、视频转 GIF、从视频取出声音、剪一段音频、音频转格式',
  'PDF':'合并、拆分、压缩、旋转、转成图片、加密码',
  '文字':'对比两段文字、统计字数、删掉重复的行、批量替换、Markdown 转网页',
  '密码和二维码':'生成随机密码、检查密码强度、生成二维码、WiFi 二维码',
  '换算':'时间戳和日期、两个日期差几天、百分比、温度、进制、颜色',
  '写代码':'整理 JSON、Base64、URL 编码、测试正则、生成 UUID、定时任务表达式、计算哈希',
};
const TOOL_COUNT = Object.values(TOOLS).join('、').split('、').length;
