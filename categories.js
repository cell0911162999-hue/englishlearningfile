/* 主題分類：依課程內容性質分類。每個主題有一個主分類，另可列出相關分類（建立跨主題連結）。
   cats: [id, 中文名, 英文名, 色相 hue, 說明]
   map:  主題 key → [主分類, 相關分類...]（主題 key 見 data.js 的 topics[].key） */
window.CATS = {
  cats: [
    ['psy',  '心理學',       'Psychology',              262, '認知偏誤、動機、習慣、自我認知與心理現象'],
    ['emo',  '情緒與身心健康', 'Emotions & Well-being',   340, '情緒、壓力、睡眠、飲食與身心狀態'],
    ['rel',  '人際與溝通',     'Relationships & Communication', 20, '對話、肢體語言、回饋、道歉、讚美與人際關係'],
    ['work', '工作與職涯',     'Work & Career',           205, '工作意義、職涯、職場關係、金錢與世代工作觀'],
    ['edu',  '教育與學習',     'Education & Learning',    150, '教育、學習心理、創意與注意力'],
    ['phi',  '哲學與思辨',     'Philosophy & Critical Thinking', 228, '倫理、真實、理解、運氣與努力、痛苦與快樂'],
    ['lit',  '文學、藝術與文化', 'Literature, Arts & Culture', 300, '書籍、敘事、歌曲、名人與文化信仰'],
    ['tech', '科技與媒體',     'Technology & Media',      190, '螢幕、網路、AI、新興 App 與媒體'],
    ['soc',  '社會與世界',     'Society & the World',     95,  '全球化、流行趨勢、環境與宇宙'],
    ['life', '生活與興趣',     'Lifestyle & Interests',   40,  '嗜好、旅行、居家、寵物、自然與理想生活'],
    ['lang', '語言與文法',     'Language & Grammar',      0,   '以文法、片語練習為主的課'],
  ],
  map: {
    // 心理學
    imposter:['psy','work','emo'], imposter2:['psy','work','emo'], spotlight:['psy','rel'],
    slt:['psy','edu'], procrastination:['psy','edu'], habits:['psy','life'], flow:['psy','work','emo'],
    motivation:['psy','work','edu'], decisions:['psy','phi'], regrets:['psy','emo','phi'],
    identity:['psy','phi','emo'], nostalgia:['psy','emo'], embarrassing:['psy','rel','emo'],
    selfimp:['psy','phi','edu'], failure:['psy','phi','edu'], nurture:['psy','phi','edu'],
    // 情緒與身心健康
    badday:['emo','psy'], feelings:['emo','rel'], emotions:['emo','lit'], wellbeing:['emo','psy'],
    pressure:['emo','psy','work'], winter:['emo','psy'], sleep:['emo','edu'], diet:['emo','life'],
    // 人際與溝通
    conversations:['rel'], communication:['rel','work'], body:['rel','psy'], feedback:['rel','work','edu'],
    compliments:['rel'], apologies:['rel','work'], friendliness:['rel'], kind:['rel','emo','psy'],
    love:['rel','emo'], family:['rel'], interesting:['rel','psy'], unwritten:['rel','soc','work'],
    // 工作與職涯
    work:['work','phi'], careers:['work'], partner:['work','rel'], conflict:['work','rel'],
    silent:['work','psy'], genz:['work','soc','emo'], money:['work','soc','psy'],
    // 教育與學習
    education:['edu','soc'], psych:['edu','psy'], attention:['edu','tech','psy'], creativity:['edu','work'],
    // 哲學與思辨
    ethics:['phi','psy','tech'], bigideas:['phi','lit','psy'], authenticity:['phi','rel','psy'],
    pain:['phi','emo','psy'], luck:['phi','soc','psy'], mediocrity:['phi','psy'],
    understand:['phi','edu','psy'], critical:['phi','edu'],
    // 文學、藝術與文化
    books24:['lit'], books26:['lit','psy'], hero:['lit','psy'], song:['lit','emo'],
    famous:['lit','soc'], superstition:['lit','psy','soc'],
    // 科技與媒體
    screen:['tech','psy','emo'], computers:['tech'], ai:['tech','soc','edu'], aisociety:['tech','soc','phi'],
    deepseek:['tech','soc'], media:['tech','soc','phi'],
    // 社會與世界
    global:['soc','lang'], trends:['soc','life','tech'], eco:['soc','emo'], universe:['soc','phi'],
    // 生活與興趣
    hobbies:['life'], home:['life'], idealday:['life','psy'], travel:['life','soc'],
    pets:['life','soc'], nature:['life','emo'],
    // 語言與文法
    ifonly:['lang','life'], time:['lang'],
  }
};
