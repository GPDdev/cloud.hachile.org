import { mkdir, writeFile } from 'node:fs/promises';

// Both routes are complete HTML documents, including their links and image descriptions.
const site = new URL('../', import.meta.url);

function render(en) {
  const t = (zh, english) => en ? english : zh;
  const lang = t('zh-CN', 'en');
  const base = en ? '../' : './';
  const asset = name => base + 'assets/' + name;
  const self = en ? '/en/' : '/';
  const pony = 'https://pony.hachile.org' + self;
  const sky = 'https://sky.hachile.org/';
  const home = 'https://home.hachile.org' + self;
  const gallery = 'https://gallery.hachile.org/';
  const title = t('云中城 | 天蓝晨风', 'Cloudsdale | Skyblue Mornbreeze');
  const description = t('我是天蓝晨风，一只住在云中城的蓝色小天马。来看看我的画册，听听我喜欢的音乐，也可以给我留言。',
    'I’m Skyblue Mornbreeze, a little blue pegasus living in Cloudsdale. Visit my sketchbook, listen to my favorite music, or leave me a note.');
  const name = t('天蓝晨风', 'Skyblue Mornbreeze');
  const welcome = t('我是天蓝晨风，一只住在云中城的蓝色小天马。', 'I’m Skyblue Mornbreeze, a little blue pegasus living in Cloudsdale.');
  const identity = t('在小马社群，我也叫 Pegasus Bluie。朋友们平常喊我天蓝、小蓝，或是 Skyblue。', 'In the Brony community I also go by Pegasus Bluie. My friends call me Tianlan, Little Blue, or just Skyblue.');
  const hobbies = t('出门时喜欢带着天琴心弦的布偶拍照。回到家，我练习画画，尝试写小马故事，也学着做电子音乐。', 'My Lyra Heartstrings plush comes along on photo walks. Back home, I practice drawing, write pony stories, and experiment with electronic music.');
  const dream = t('在人类世界，我在同济大学学习机器人。我想有一天能造出一匹像 Sweetiebot 那样的机器小马。', 'In the human world I study robotics at Tongji University. One day I’d love to build a robot pony like Sweetiebot.');
  const album = t('小马画册', 'Sketchbook');
  const mail = t('云端信箱', 'Mailbox');
  const close = t('关闭', 'Close');
  const closer = '<button class="close" type="button" data-close aria-label="' + close + '">×</button>';
  const open = (dialog, href, label, cls = '') => `<a class="${cls}" href="${href}" data-open="${dialog}">${label}</a>`;
  const pin = (dialog, href, label) => `<a class="room-pin" href="${href}" data-open="${dialog}" data-room-pin="${dialog}">${label}</a>`;
  const images = [
    ['cloud-portrait.webp', t('趴在云端', 'Up in the clouds'), t('天蓝晨风趴在白云上，一侧翅膀从身后探出。', 'Skyblue leans on a white cloud with one wing peeking out.')],
    ['studio.webp', t('星星眼', 'Stars in my eyes'), t('粉色背景里，天蓝晨风抬起前蹄，眼睛里闪着星星。', 'Against a pink backdrop, Skyblue raises one forehoof with a starry-eyed look.')],
    ['sketchbook.webp', t('戴上圆墨镜', 'Round sunglasses'), t('一只戴着圆墨镜的小天马，金色鬃毛垂在镜框旁。', 'A little pegasus in round sunglasses with a lock of golden mane beside the frame.')],
    ['skyblue.webp', t('展翅', 'Wings out'), t('天蓝晨风抱着前蹄，侧身展开翅膀。', 'Skyblue spreads both wings, forehooves tucked together.')],
    ...[
      ['fly.gif', '飞过云中城','Flying over Cloudsdale'],
      ['portrait-3.png','起飞之前','Ready for takeoff'],
      ['laugh.gif','笑出声来','A good laugh'],
      ['portrait-6.png','晴空下的天蓝','Skyblue in the sun'],
      ['portrait-8.jpg','小天马的圆眼镜','A pegasus in glasses'],
      ['dance-4.gif','踩着拍子','Keeping the beat'],
      ['portrait-avator.png','Gunpowder 的头像','Gunpowder’s portrait'],
      ['sit.gif','歇一会儿','Taking a break'],
      ['portrait-7.jpg','云海之上','Above the clouds'],
      ['portrait-avator2.png','Pegasus Bluie 的头像','Pegasus Bluie’s portrait'],
      ['stand.gif','像素小马','Pixel pony']
    ].map(([file,zh,en]) => [file,t(zh,en),t(zh,en)])
  ];
  const links = [
    ['Sky', t('我的小马国地图', 'My map of Equestria'), sky],
    ['Pony', t('我的小马手帐和歌单', 'My pony scrapbook and playlist'), pony],
    ['Ponylonia', t('机器小马的梦想', 'My robot pony project'), 'https://ponylonia.hachile.org/'],
    ['Gunpowder Central', t('在人类世界的我', 'My home in the human world'), home]
  ];
  return `<!doctype html>
<html lang="${lang}" data-view="scene" data-light="day">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#100f1b">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="https://cloud.hachile.org${self}">
  <link rel="alternate" hreflang="zh-CN" href="https://cloud.hachile.org/">
  <link rel="alternate" hreflang="en" href="https://cloud.hachile.org/en/">
  <link rel="icon" type="image/png" href="${asset('mark.png')}">
  <meta property="og:image" content="https://cloud.hachile.org/assets/room-poster.webp">
  <link rel="stylesheet" href="${base}style.css?v=atelier-3">
  <script defer src="${base}cloud.js?v=atelier-3"></script>
  <link rel="modulepreload" href="${base}room/engine.js?v=atelier-3">
  <link rel="modulepreload" href="${base}room/model.js?v=atelier-3">
  <link rel="modulepreload" href="${base}room/vendor/three.module.min.js">
  <link rel="modulepreload" href="${base}room/architecture.js">
  <link rel="modulepreload" href="${base}room/desk.js">
  <noscript><style>.view-switch,.room-tools,.panels,.room-stage canvas{display:none!important}.room-pin{visibility:visible!important}</style></noscript>
</head>
<body>
  <a class="skip" href="#main">${t('跳到正文', 'Skip to content')}</a>
  <header class="masthead">
    <div class="bar">
      <a class="brand" data-room-home href="#main" aria-label="${title}">
        <img src="${asset('studio.webp')}" alt="" width="50" height="50">
        <span><strong>${t('天蓝晨风','Skyblue')}</strong><small>${t('Skyblue Mornbreeze','天蓝晨风 / Pegasus Bluie')}</small></span>
      </a>
      <nav id="navigation" class="nav" aria-label="${t('主导航','Navigation')}">
        <a href="#main" data-room-home>${t('首页','Home')}</a>
        ${open('works',sky,t('工作室','Studio'))}
        ${open('album',gallery,t('角色画廊','OC gallery'))}
        ${open('mail',home+'#discussion',t('联系我','Contact'))}
      </nav>
      <div class="utility">
        <details class="languages"><summary aria-label="${t('语言','Language')}">${t('中文','EN')}</summary>
          <div><a href="${en?'../':'./'}" lang="zh-CN">简体中文</a><a href="${en?'./':'en/'}" lang="en">English</a></div>
        </details>
        <div class="view-switch" role="group" aria-label="${t('浏览方式','View mode')}">
          <button type="button" data-view-choice="scene" aria-pressed="true">${t('小屋','Room')}</button>
          <button type="button" data-view-choice="journal" aria-pressed="false">${t('经典','Classic')}</button>
        </div>
        <button type="button" class="menu" aria-label="${t('主菜单','Menu')}" aria-controls="navigation" aria-expanded="false">☰</button>
      </div>
    </div>
  </header>
  <main id="main" class="wrap">
    <section class="scene" aria-labelledby="scene-title">
      <h1 id="scene-title" class="sr">${t('云中城小屋','Cloudsdale Cottage')}</h1>
      <div class="room-stage" data-room>
        <picture class="room-poster">
          <source media="(max-aspect-ratio: 4/5)" srcset="${asset('room-poster-mobile.webp')}?v=2">
          <img src="${asset('room-poster.webp')}?v=2" alt="${t('拱窗前是我的书桌，左边墙上贴着十五张小马画像，右边镜柜上摆着场记板和画册。','A desk in front of two arched windows, fifteen pony pictures on the left wall, and a clapperboard beneath a mirror on the right.')}" fetchpriority="high">
        </picture>
        <canvas data-room-canvas tabindex="0" aria-label="${t('云中城小屋三维视图','3D view of the Cloudsdale cottage')}" aria-describedby="camera-help"></canvas>
        ${pin('profile',pony+'#about',t('关于天蓝','About Skyblue'))}
        ${pin('album',gallery,t('照片墙','Picture wall'))}
        ${pin('mail',home+'#discussion',mail)}
        ${pin('works',sky,t('工作室','Studio'))}
        <button type="button" class="room-pin" data-room-pin="lamp" aria-pressed="false">${t('台灯','Desk lamp')}</button>
        <button type="button" class="room-pin" data-room-pin="spot" aria-pressed="false">${t('壁灯','Wall light')}</button>
        <button class="back" data-room-home type="button">← ${t('回到小屋','Back to home')}</button>
        <select class="time" data-light-switch aria-label="${t('光照','Lighting')}">
          <option value="auto">${t('自动','Auto')}</option>
          <option value="day">${t('白天','Day')}</option>
          <option value="night">${t('夜晚','Night')}</option>
        </select>
        <details class="panels">
          <summary>${t('如何探索小屋？','How to explore?')}</summary>
          <div><p id="camera-help">${t('拖动或按方向键环顾，用滚轮或双指缩放。点相框认识我，点信件留言，点场记板看作品。两盏灯都可以开关。','Drag or use the arrow keys to look around. Scroll or pinch to zoom. Select the clock for my profile, the letters to write to me, or the clapperboard for projects. Both lamps are switches.')}</p>
          <p>${t('点左墙推近镜头，再点一张画查看。按 Esc 返回。','Select the picture wall, then a print. Press Esc to step back.')}</p>
          <div class="room-tools">
            <button type="button" data-room-zoom="out" aria-label="${t('拉远镜头','Zoom out')}">−</button>
            <button type="button" data-room-zoom="in" aria-label="${t('拉近镜头','Zoom in')}">+</button>
            <button type="button" data-room-reset>${t('复位','Reset')}</button>
            <button type="button" data-room-motion aria-pressed="true">${t('视差','Parallax')}</button>
          </div></div>
        </details>
      </div>
    </section>
    <section class="journal" id="journal" aria-labelledby="journal-title">
      <div class="journal-copy"><p class="location">${t('云中城手记','From the journal')}</p><h1 id="journal-title">${t('叫我天蓝就好','Call me Skyblue')}</h1>
      <p class="lede">${welcome}</p><p>${identity}</p><p>${hobbies}</p><p>${dream}</p>
      <a class="action" href="${pony}#music">${t('听我的歌单','Listen to my playlist')} <span aria-hidden="true">↗</span></a></div>
      <img class="journal-art" src="${asset('cloud-portrait.webp')}" alt="${images[0][2]}" width="1100" height="825">
    </section>
    <section class="shelf" aria-labelledby="shelf-title">
      <div class="section-head"><h2 id="shelf-title">${t('在云上逛逛','Around the clouds')}</h2><a href="#places">${t('更多站点','More places')} <span aria-hidden="true">↘</span></a></div>
      <div class="feature-grid">
        <a href="${gallery}" class="feature feature-gallery" data-open="album">
          <div class="feature-copy"><small>Sketchbook</small><h3>${t('天蓝的画册','Skyblue’s sketchbook')}</h3><p>${t('云上的我，还有画里的我。','A few portraits from my life in the clouds.')}</p><span aria-hidden="true">↗</span></div>
          <img class="feature-art" src="${asset('studio.webp')}" alt="" width="900" height="900" loading="lazy">
        </a>
        <a href="${sky}" class="feature feature-world">
          <div class="feature-copy"><small>Equestria</small><h3>${t('我的小马国','My Equestria')}</h3><p>${t('从云中城出发，去地图上走走。','Set out from Cloudsdale and explore the map.')}</p><span aria-hidden="true">↗</span></div>
          <img class="feature-art" src="${asset('cloudsdale.webp')}" alt="" width="2041" height="770" loading="lazy">
        </a>
      </div>
    </section>
    <section class="places" id="places" aria-labelledby="places-title"><div class="section-head"><h2 id="places-title">${t('我常去的地方','Places I call home')}</h2></div><div class="place-list">
      ${links.map(([label, desc, href]) => `<a href="${href}"><strong>${label}</strong><span>${desc}</span><b aria-hidden="true">↗</b></a>`).join('\n      ')}
    </div></section>
  </main>
  <footer class="foot">
    <div>© 2026 Skyblue Mornbreeze<br>${t('小马国，云中城','Cloudsdale, Equestria')}</div>
    <a href="https://site.hachile.org/terms/${en?'en/':''}#works">${t('作品与隐私说明','Credits &amp; privacy')}</a>
  </footer>
  <dialog id="works" class="modal" aria-labelledby="works-title">${closer}
    <p class="location">Cloudsdale</p><h2 id="works-title">${t('天蓝的工作室','Skyblue’s studio')}</h2>
    <div class="place-list">${links.map(([label,desc,href])=>`<a href="${href}"><strong>${label}</strong><span>${desc}</span></a>`).join('')}</div>
  </dialog>
  <dialog id="profile" class="modal" aria-labelledby="profile-title">${closer}<div class="profile-layout">
    <img src="${asset('skyblue.webp')}" alt="${images[3][2]}" width="900" height="852" loading="lazy">
    <div><p class="location">Pegasus Bluie</p><h2 id="profile-title">${name}</h2><p>${identity}</p><p>${hobbies}</p><p>${dream}</p><a class="action" href="${pony}">${t('翻开我的手帐','Open my scrapbook')} ↗</a></div>
  </div></dialog>
  <dialog id="album" class="modal" aria-labelledby="album-title">${closer}<div class="gallery-layout">
    <div class="gallery-photo">${images.map(([src, title, alt], i) => `<figure data-slide ${i ? 'hidden' : ''}><img src="${asset(src)}" alt="${alt}" loading="lazy"><figcaption>${title}</figcaption></figure>`).join('')}</div>
    <div class="gallery-info"><h2 id="album-title">${album}</h2><div class="gallery-controls"><button type="button" data-step="-1" aria-label="${t('上一张','Previous image')}">←</button><output aria-live="polite">1 / ${images.length}</output><button type="button" data-step="1" aria-label="${t('下一张','Next image')}">→</button></div><a href="${gallery}">${t('前往画廊','Visit the gallery')} ↗</a></div>
  </div></dialog>
  <dialog id="mail" class="modal" aria-labelledby="mail-title">${closer}<div class="mail-content">
    <p class="location">Cloudsdale Post</p><h2 id="mail-title">${mail}</h2>
    <p>${t('想聊聊小马、画画，或者你最近听的一首歌？可以在我的主页留言，我会在那里读到。','Tell me about your pony, a drawing you’re working on, or a song you’ve had on repeat. I read notes in the discussion section of my homepage.')}</p>
    <a class="action" href="${home}#discussion">${t('给天蓝留言','Leave me a note')} ↗</a>
  </div></dialog>
  <script defer src="https://site.hachile.org/guide/embed-v1.js" integrity="sha384-Jwi9i9OC1APZ2h+zSwaFtfD6y4o9ZO8B/gTj1KJpLCWQmmEM4Kt9HVjHb44LIB/c" crossorigin="anonymous" referrerpolicy="origin"></script>
</body></html>
`;
}

await mkdir(new URL('en/', site), { recursive: true });
await Promise.all([['index.html', false], ['en/index.html', true]].map(([path, en]) =>
  writeFile(new URL(path, site), render(en))));
