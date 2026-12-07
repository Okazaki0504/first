// v2.0 の成長ルール（習熟度・装備と街の段階・称号・シンの成長）。UIに依存しない純粋なロジック

/// 習熟の条件：ヒントなしで、日を変えて2回正解
const masteryDays = 2;

/// 正解した日の記録に今日を加える（同じ日は1回だけ・最大2日分）
List<String> addMasteryDay(List<String> days, String dayKey) {
  if (days.length >= masteryDays || days.contains(dayKey)) return days;
  return [...days, dayKey];
}

bool isMastered(List<String>? days) => (days?.length ?? 0) >= masteryDays;

/// 習熟度（％・切り捨て）
int percentOf(int mastered, int total) => total <= 0 ? 0 : (mastered * 100 ~/ total).clamp(0, 100);

/// 装備・街の段階（0〜5）。0・20・40・60・80・100%で 木→銅→鉄→鋼→金→伝説
int tierOf(int pct) => (pct ~/ 20).clamp(0, 5);

/// 免除の証（装備の特別な段階）
const exemptTier = 6;

const tierNames = ['木', '銅', '鉄', '鋼', '金', '伝説', '免除の証'];
const townStageNames = ['テント', '小屋', '木の家', '石の館', '城館', '黄金の殿堂'];

/// 称号（全科目の習熟度で5%ごと・20段階）
const titles20 = [
  '見習い受験生', '駆け出しの冒険者', '論点の探索者', '過去問の旅人', '数字の剣士',
  '理論の盾持ち', '市場の目利き', '工程の職人', '条文の守り手', '情報の魔導士',
  '白書の読み手', '1次の挑戦者', '1次の突破者', '事例の解読者', '与件文の狩人',
  '助言の達人', '80分の支配者', '2次の挑戦者', '合格の城の騎士', '中小企業診断士',
];

/// 称号の番号。最後の称号は全科目100%のときだけ
int titleIndexFor(int avgPct) => avgPct >= 100 ? 19 : (avgPct ~/ 5).clamp(0, 18);

/// シンの成長段階（0:たまご 1:幼竜 2:若竜 3:成竜）
int shinStageFor(int avgPct) => avgPct >= 80 ? 3 : avgPct >= 40 ? 2 : avgPct >= 1 ? 1 : 0;
const shinStageNames = ['たまご', '幼竜', '若竜', '成竜'];

/// 平均（対象がなければ0）
int averagePct(Iterable<int> values) {
  final v = values.toList();
  if (v.isEmpty) return 0;
  return (v.reduce((a, b) => a + b) / v.length).round();
}

/// v1.0 の解答記録 [解答数, 正解数] から習熟の記録を作る。
/// v1.0 は日付を保存していないため、2回以上正解した問題は習熟済み、1回なら1日分として扱う
List<String> migrateV1(List<int> stat) {
  final c = stat.length > 1 ? stat[1] : 0;
  if (c >= 2) return const ['v1-1', 'v1-2'];
  if (c == 1) return const ['v1-1'];
  return const [];
}
