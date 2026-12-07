// 実績バッジ（60個・金銀銅）。条件は「指標の値 >= 目標」で判定する

enum Rank { bronze, silver, gold }

const rankNames = {Rank.bronze: '銅', Rank.silver: '銀', Rank.gold: '金'};
const rankGold = {Rank.bronze: 50, Rank.silver: 150, Rank.gold: 500};

class Badge {
  final String key, cat, name, cond, metric, unit;
  final Rank rank;
  final int target;
  final String? deco; // 金バッジの飾り
  final bool hidden;
  final String? subject; // 科目の習熟バッジ（免除なら一覧から外す）
  const Badge(this.key, this.cat, this.name, this.rank, this.cond, this.metric, this.target,
      {this.unit = '', this.deco, this.hidden = false, this.subject});
}

const _b = Rank.bronze, _s = Rank.silver, _g = Rank.gold;

const _subjBadges = [
  ('fin', '鉱山の主', '財務・会計'), ('eco', '平原の主', '経済学・経済政策'), ('mgt', '城下町の主', '企業経営理論'),
  ('ops', '工房の主', '運営管理'), ('law', '神殿の主', '経営法務'), ('it', '洞窟の主', '経営情報システム'),
  ('sme', '港の主', '中小企業経営・政策'), ('c1', '組織の塔の主', '事例Ⅰ'), ('c2', '市場の塔の主', '事例Ⅱ'),
  ('c3', '工程の塔の主', '事例Ⅲ'), ('c4', '財宝の塔の主', '事例Ⅳ'),
];

final List<Badge> allBadges = [
  const Badge('st3', '継続', 'はじめの一歩', _b, '3日連続で修行', 'bestStreak', 3, unit: '日'),
  const Badge('st7', '継続', '一週間の旅', _b, '7日連続', 'bestStreak', 7, unit: '日'),
  const Badge('st14', '継続', '二週間の旅', _s, '14日連続', 'bestStreak', 14, unit: '日'),
  const Badge('st30', '継続', 'ひと月の冒険', _s, '30日連続', 'bestStreak', 30, unit: '日'),
  const Badge('st60', '継続', '不屈の冒険者', _g, '60日連続', 'bestStreak', 60, unit: '日', deco: '街に「不屈の像」'),
  const Badge('st100', '継続', '百日の伝説', _g, '100日連続', 'bestStreak', 100, unit: '日', deco: 'シンに「伝説のスカーフ」'),
  const Badge('st200', '継続', '二百日の英雄', _g, '200日連続', 'bestStreak', 200, unit: '日', deco: '拠点の旗が金色に'),
  const Badge('h10', '学習時間', '見習いの修行', _b, '合計10時間', 'hours', 10, unit: '時間'),
  const Badge('h30', '学習時間', '修行の日々', _b, '合計30時間', 'hours', 30, unit: '時間'),
  const Badge('h50', '学習時間', '鍛錬の証', _s, '合計50時間', 'hours', 50, unit: '時間'),
  const Badge('h100', '学習時間', '百時間の壁', _s, '合計100時間', 'hours', 100, unit: '時間'),
  const Badge('h200', '学習時間', '修行の達人', _g, '合計200時間', 'hours', 200, unit: '時間', deco: '街に「修行の塔」'),
  const Badge('h300', '学習時間', '時の賢者', _g, '合計300時間', 'hours', 300, unit: '時間', deco: 'シンに「賢者の首飾り」'),
  const Badge('c100', '正解数', '百問斬り', _b, '合計100問正解', 'correct', 100, unit: '問'),
  const Badge('c300', '正解数', '三百問斬り', _b, '合計300問正解', 'correct', 300, unit: '問'),
  const Badge('c500', '正解数', '五百問斬り', _s, '合計500問正解', 'correct', 500, unit: '問'),
  const Badge('c1000', '正解数', '千問斬り', _s, '合計1,000問正解', 'correct', 1000, unit: '問'),
  const Badge('c2000', '正解数', '二千問の剣豪', _g, '合計2,000問正解', 'correct', 2000, unit: '問', deco: '剣に金の飾り'),
  const Badge('c3000', '正解数', '三千問の剣聖', _g, '合計3,000問正解', 'correct', 3000, unit: '問', deco: '街に「剣聖の門」'),
  for (final (id, name, subj) in _subjBadges)
    Badge('m_$id', '科目の習熟', name, _s, '$subjを習熟100%', 'pct_$id', 100, unit: '%', subject: id),
  const Badge('all1', '科目の習熟', '1次の覇者', _g, '1次の科目すべて習熟100%', 'done1', 1, deco: '主人公に「1次の冠」'),
  const Badge('allAll', '科目の習熟', '診断士の器', _g, '全科目すべて習熟100%', 'doneAll', 1, deco: '街に「黄金の診断所」'),
  const Badge('boss1', 'ボス', 'はじめての勝利', _b, 'ボスを1体たおす', 'bosses', 1, unit: '体'),
  const Badge('bossPerfect', 'ボス', '完全勝利', _s, 'ボスに10問全問正解で勝つ', 'perfectBoss', 1),
  const Badge('towers', 'ボス', '四つの塔', _s, '2次の塔のボスを4体たおす', 'towerBosses', 4, unit: '体'),
  const Badge('gate', 'ボス', '門をひらく者', _g, '1次試験の門をこえる', 'gate', 1, deco: 'ワールドマップの門が金色に'),
  const Badge('castle', 'ボス', '合格の城の主', _g, '合格の城のボスをたおす', 'castle', 1, deco: 'シンに「王者の角飾り」'),
  const Badge('w100', '単語帳', 'ことばの収集家', _b, '100語を登録', 'words', 100, unit: '語'),
  const Badge('w300', '単語帳', 'ことばの探検家', _b, '300語を登録', 'words', 300, unit: '語'),
  const Badge('w500', '単語帳', 'ことばの学者', _s, '500語を登録', 'words', 500, unit: '語'),
  const Badge('w800', '単語帳', 'ことばの賢者', _s, '800語を登録', 'words', 800, unit: '語'),
  const Badge('wAll', '単語帳', '生きた辞書', _g, 'すべての用語を登録', 'wordsAll', 1, deco: '街に「大図書館」'),
  const Badge('card100', '単語帳', 'カード使い', _b, 'カードで100語「覚えた」', 'known', 100, unit: '語'),
  const Badge('morning1', '生活', '早起きの冒険者', _b, '朝5〜7時に修行', 'mornings', 1, unit: '回'),
  const Badge('morning10', '生活', '朝の常連', _s, '朝の修行を10回', 'mornings', 10, unit: '回'),
  const Badge('weekend', '生活', '週末の戦士', _b, '土日の両方で修行', 'weekend', 1),
  const Badge('crit', 'バトル', '会心の一撃', _b, 'はじめて会心の一撃を出す', 'crits', 1),
  const Badge('combo10', 'バトル', '十連撃', _s, '10問連続正解', 'bestCombo', 10, unit: '問'),
  const Badge('combo30', 'バトル', '三十連撃', _g, '30問連続正解', 'bestCombo', 30, unit: '問', deco: '剣が光る'),
  const Badge('nohint20', 'バトル', '自力の勇者', _s, 'ヒントなしで1日20問正解', 'bestNoHintDay', 20, unit: '問'),
  const Badge('redo50', '苦手克服', 'やり直しの勇気', _b, '間違えた問題を50問解き直す', 'redo', 50, unit: '問'),
  const Badge('redoM30', '苦手克服', '苦手を力に', _s, '間違えた問題を30問習熟させる', 'redoMastered', 30, unit: '問'),
  const Badge('shin1', 'シンの成長', 'ちいさな相棒', _b, 'シンが幼竜になる', 'shin', 1),
  const Badge('shin2', 'シンの成長', 'たのもしい相棒', _s, 'シンが若竜になる', 'shin', 2),
  const Badge('shin3', 'シンの成長', '竜と人の絆', _g, 'シンが成竜になる', 'shin', 3, deco: 'シンが炎の翼に'),
  const Badge('x_night', '隠れ', '深夜の賢者', _s, '深夜0〜4時に修行する', 'midnight', 1, hidden: true),
  const Badge('x_newyear', '隠れ', 'はじまりの朝', _s, '元日に修行する', 'newYear', 1, hidden: true),
  const Badge('x_777', '隠れ', '幸運の一問', _s, 'ちょうど777問目の正解', 'correct', 777, hidden: true),
  const Badge('x_dawn', '隠れ', '静かな夜明け', _s, '朝4時台に修行する', 'dawn', 1, hidden: true),
  const Badge('x_return', '隠れ', '伝説の再会', _s, '7日以上休んだあとに戻ってくる', 'returned', 1, hidden: true),
];
