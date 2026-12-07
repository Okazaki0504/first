import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../logic/badges.dart';
import '../logic/game_rules.dart';
import '../logic/mastery.dart';
import '../models/question.dart';
import '../models/subjects.dart';
import '../models/words.dart';

/// 行動の結果（トースト表示やレベルアップ演出に使う）
class Reward {
  final List<String> messages = [];
  int levelUps = 0;
  void add(String m) => messages.add(m);
  bool get isEmpty => messages.isEmpty && levelUps == 0;
}

class QuestView {
  final String key;
  final String label;
  final String reward;
  final bool done;
  final bool daily;
  const QuestView(this.key, this.label, this.reward, this.done, {this.daily = false});
}

String dayKeyOf(DateTime t) => _dayKey(t);
String _dayKey(DateTime t) => '${t.year}-${t.month.toString().padLeft(2, '0')}-${t.day.toString().padLeft(2, '0')}';

class GameState extends ChangeNotifier {
  static const _prefsKey = 'save_v1';
  final SharedPreferences? _prefs;
  final QuestionBank bank;
  final WordBank words;
  DateTime Function() clock;

  GameState(this._prefs, this.bank, {DateTime Function()? clock, WordBank? words, Map<String, dynamic>? initial})
      : clock = clock ?? DateTime.now,
        words = words ?? WordBank(const []) {
    final raw = _prefs?.getString(_prefsKey);
    if (initial != null) {
      _fromJson(initial);
    } else if (raw != null) {
      try {
        _fromJson(jsonDecode(raw));
      } catch (_) {/* 壊れたデータは初期状態で開始 */}
    }
    _migrate();
    _rollover();
    streak = normalizeStreak(streak, lastActive, this.clock());
    // 前回の終了時点で条件を満たしていたクエストを反映する（報酬は起動時に付与）
    final r = Reward();
    _checkQuests(r);
    _checkBadges(r);
    if (!r.isEmpty || _migrated) save();
  }

  // ---- v1.0 からの引き継ぎ ----
  int saveVersion = 2;
  bool _migrated = false;
  void _migrate() {
    if (saveVersion >= 2) return;
    // 過去の正解から習熟の記録を作る（v1.0 は日付がないため「2回以上正解＝習熟」とみなす）
    stats.forEach((id, st) {
      final d = migrateV1(st);
      if (d.isNotEmpty) mDays[id] = d;
    });
    // これまでに解いた問題に出てくる用語は、単語帳に登録済みにする
    for (final id in stats.keys) {
      for (final w in words.byQuestion[id] ?? const <Word>[]) {
        seenWords.add(w.id);
      }
    }
    // 実績は新しい60個で付け直す（v1.0 の実績はそのまま引き継げないため）
    badges = {};
    bestStreak = streak;
    // v1.0 の利用者は、目標などの設定は済んでいるので序章（はじめの設定）は飛ばす。
    // 画面は一新されたので、シンのあいさつ・免除の確認・チュートリアルは見てもらう
    if (onboarded) storySeen.addAll({'prologue', 'v1'});
    saveVersion = 2;
    _migrated = true;
  }

  // ---- 設定 ----
  bool onboarded = false;
  int target = 2; // 0:1次から 1:2次のみ 2:ストレート
  DateTime exam1 = DateTime(2027, 8, 7);
  DateTime exam2 = DateTime(2027, 10, 24);
  int weeklyGoalHours = 15;
  bool notifOn = true;
  int notifHour = 20, notifMinute = 30;
  bool vibration = true;

  // ---- 進行 ----
  int lv = 1, exp = 0, totalGold = 0, streak = 0;
  DateTime? lastActive;
  int totalCorrect = 0, towerGraduated = 0, winStreak = 0;
  Map<String, Map<String, int>> studyLog = {}; // 日付 -> 科目 -> 分
  Map<String, List<int>> stats = {}; // 問題ID -> [解答数, 正解数]
  List<ReviewItem> review = [];
  Map<String, String> pastMarks = {}; // "科目|年度|番号" -> o / t / x
  Set<String> bossCleared = {};
  Set<String> badges = {};

  // ---- v2.0 ----
  Set<String> exempt = {}; // 1次の免除科目
  bool exemptAsked = false;
  bool tutorialDone = false;
  Map<String, List<String>> mDays = {}; // 問題ID -> ヒントなしで正解した日（最大2日）
  Set<String> seenWords = {}; // 単語帳に登録した用語
  Set<String> knownWords = {}; // カードで「覚えた」用語
  Set<String> storySeen = {}; // 見た物語・会話
  Set<String> redone = {}; // 間違えたあとに解き直した問題
  int bestStreak = 0, crits = 0, bestCombo = 0, noHintToday = 0, bestNoHintDay = 0;
  int mornings = 0, midnight = 0, newYear = 0, dawn = 0, returned = 0;
  bool perfectBoss = false;

  // ---- 今日の進み具合（日付が変わるとリセット） ----
  String todayKey = '';
  int todayCorrect = 0, todayTf = 0, todayWeak = 0, todayPomodoro = 0, todayPastMarks = 0;
  Set<String> questsDone = {};
  bool chestOpened = false;

  // ================= 参照系 =================
  DateTime get now => clock();
  int get todayMinutes => (studyLog[_dayKey(now)] ?? {}).values.fold(0, (a, b) => a + b);

  /// 月曜はじまりの今週7日分の学習分数
  List<int> get weekMinutes {
    final today = dateOnly(now);
    final monday = today.subtract(Duration(days: today.weekday - 1));
    return [
      for (var i = 0; i < 7; i++) (studyLog[_dayKey(monday.add(Duration(days: i)))] ?? {}).values.fold(0, (a, b) => a + b)
    ];
  }

  // ---- 習熟度・免除 ----
  bool isExempt(String subject) => exempt.contains(subject);
  bool get allExam1Exempt => exam1Ids.every(exempt.contains);
  bool mastered(String qid) => isMastered(mDays[qid]);
  int masteredIn(String subject) => bank.of(subject).where((q) => mastered(q.id)).length;
  int pctOf(String subject) => percentOf(masteredIn(subject), bank.of(subject).length);
  int topicPct(String subject, String topic) {
    final qs = bank.of(subject).where((q) => q.topic == topic).toList();
    return percentOf(qs.where((q) => mastered(q.id)).length, qs.length);
  }

  /// 免除をのぞく科目（問題がある科目のみ）
  List<Subject> get activeSubjects => subjects.where((s) => bank.has(s.id) && !isExempt(s.id)).toList();

  /// 全科目の習熟度（免除科目は計算から外す）
  int get avgPct => averagePct(activeSubjects.map((s) => pctOf(s.id)));
  int get titleIndex => titleIndexFor(avgPct);
  String get title => titles20[titleIndex];
  int get shinStage => shinStageFor(avgPct);

  /// 装備・街の段階（免除なら免除の証）
  int tierFor(String subject) => isExempt(subject) ? exemptTier : tierOf(pctOf(subject));

  /// ボスを撃破済みか（免除科目は撃破済みとして数える）
  bool bossDone(String subject) => bossCleared.contains(subject) || isExempt(subject);
  bool get gateOpen => allExam1Exempt || exam1Ids.where(bank.has).every(bossDone);
  /// 門を通過済みか（門のボスを倒した、または1次はすべて免除）
  bool get gatePassed => bossCleared.contains('_gate') || allExam1Exempt;
  bool get castleOpen => gateOpen && exam2Ids.where(bank.has).every(bossDone);

  /// 間違えた問題（習熟したら消える。showMastered で習熟済みも含める）
  List<Question> wrongQuestions({bool showMastered = false}) {
    final list = [
      for (final e in stats.entries)
        if (e.value[0] - e.value[1] > 0)
          if (bank.byId[e.key] case final q?)
            if (!isExempt(q.subject) && (showMastered || !mastered(q.id))) q
    ];
    list.sort((a, b) => wrongCount(b.id).compareTo(wrongCount(a.id)));
    return list;
  }

  int wrongCount(String qid) => (stats[qid]?[0] ?? 0) - (stats[qid]?[1] ?? 0);

  // ---- 単語帳 ----
  List<Word> get activeWords => words.all.where((w) => !isExempt(w.subject)).toList();
  int get seenActiveWords => activeWords.where((w) => seenWords.contains(w.id)).length;

  /// 免除科目を変更する（解答の記録は消さないので、やめた科目は本当の成績で計算し直される）
  void setExempt(Set<String> ids) {
    exempt = ids.where(exam1Ids.contains).toSet();
    exemptAsked = true;
    final r = Reward();
    _checkBadges(r);
    save();
    notifyListeners();
  }

  void markStory(String key) {
    if (storySeen.add(key)) {
      save();
      notifyListeners();
    }
  }

  void finishTutorial() {
    tutorialDone = true;
    save();
    notifyListeners();
  }

  /// カードで「覚えた／まだ」
  Reward cardAnswer(String wordId, bool known) {
    final r = Reward();
    if (known) {
      knownWords.add(wordId);
    } else {
      knownWords.remove(wordId);
    }
    return _finish(r);
  }

  int uniqueCorrectIn(String subject) =>
      stats.entries.where((e) => e.value[1] > 0 && bank.byId[e.key]?.subject == subject).length;
  int floorOf(String subject) => floorFor(uniqueCorrectIn(subject));

  List<ReviewItem> get dueReviews => review.where((r) => isDue(r, now)).toList();

  /// 正答率が最も低い科目（問題がある科目のみ。未回答は対象外。なければ最初の科目）
  String get weakSubject {
    String? best;
    double bestRate = 2;
    for (final s in subjects.where((s) => bank.has(s.id))) {
      var a = 0, c = 0;
      for (final q in bank.of(s.id)) {
        final st = stats[q.id];
        if (st != null) {
          a += st[0];
          c += st[1];
        }
      }
      if (a == 0) continue;
      final r = c / a;
      if (r < bestRate) {
        bestRate = r;
        best = s.id;
      }
    }
    return best ?? subjects.firstWhere((s) => bank.has(s.id), orElse: () => subjects[1]).id;
  }

  /// 苦手論点（3回以上解いた論点のうち正答率が低い順）
  List<(String subject, String topic, double rate)> get weakTopics {
    final agg = <String, List<int>>{};
    stats.forEach((id, st) {
      final q = bank.byId[id];
      if (q == null) return;
      final k = '${q.subject}|${q.topic}';
      final v = agg.putIfAbsent(k, () => [0, 0]);
      v[0] += st[0];
      v[1] += st[1];
    });
    final list = [
      for (final e in agg.entries)
        if (e.value[0] >= 3) (e.key.split('|')[0], e.key.split('|')[1], e.value[1] / e.value[0])
    ]..sort((a, b) => a.$3.compareTo(b.$3));
    return list.take(3).toList();
  }

  DailyKind get dailyKind => dailyKindFor(now);

  List<QuestView> get quests {
    final weak = subjectById(weakSubject).short;
    final daily = switch (dailyKind) {
      DailyKind.weakSubject => ('苦手な「$weak」で3問正解', todayWeak >= 3),
      DailyKind.pastExam => ('過去問の○×を12問ぶん記録', todayPastMarks >= 12),
      DailyKind.pomodoro => ('ポモドーロを2セット', todayPomodoro >= 2),
      DailyKind.trueFalse => ('○×問題で10問正解', todayTf >= 10),
    };
    return [
      QuestView('q5', '一問一答バトルで5問正解', 'EXP+30', questsDone.contains('q5')),
      QuestView('t30', '修行（学習）を30分', 'EXP+40', questsDone.contains('t30')),
      QuestView('tw', '復習の塔：今日の復習を完了', 'EXP+30',
          questsDone.contains('tw')),
      QuestView('daily', daily.$1, 'GOLD+50', questsDone.contains('daily'), daily: true),
    ];
  }

  // ================= 更新系 =================
  void _rollover() {
    final k = _dayKey(now);
    if (todayKey == k) return;
    todayKey = k;
    todayCorrect = todayTf = todayWeak = todayPomodoro = todayPastMarks = 0;
    noHintToday = 0;
    questsDone = {};
    chestOpened = false;
  }

  void _markActive(Reward r) {
    final n = now;
    final firstToday = lastActive == null || dateOnly(lastActive!) != dateOnly(n);
    if (lastActive != null && dateOnly(n).difference(dateOnly(lastActive!)).inDays >= 8) returned = 1;
    streak = bumpStreak(streak, lastActive, n);
    if (streak > bestStreak) bestStreak = streak;
    lastActive = n;
    if (firstToday) {
      if (n.hour >= 5 && n.hour < 7) mornings++;
      if (n.hour < 4) midnight = 1;
      if (n.hour == 4) dawn = 1;
      if (n.month == 1 && n.day == 1) newYear = 1;
    }
  }

  void _gainExp(int n, Reward r) {
    if (lv >= maxLevel) return;
    final (l, e, ups) = addExp(lv, exp, n);
    lv = l >= maxLevel ? maxLevel : l;
    exp = l >= maxLevel ? 0 : e;
    r.levelUps += ups;
  }

  void _checkQuests(Reward r) {
    void done(String k, String msg, void Function() give) {
      if (questsDone.contains(k)) return;
      questsDone.add(k);
      give();
      r.add('クエスト達成！ $msg');
    }

    if (todayCorrect >= 5) done('q5', 'EXP+30', () => _gainExp(30, r));
    if (todayMinutes >= 30) done('t30', 'EXP+40', () => _gainExp(40, r));
    if (dueReviews.isEmpty && (todayCorrect > 0 || todayMinutes > 0)) done('tw', 'EXP+30', () => _gainExp(30, r));
    if (_dailyMet) {
      done('daily', 'GOLD+50', () => totalGold += 50);
    }
    if (questsDone.length >= 4 && !chestOpened) {
      chestOpened = true;
      totalGold += 100;
      r.add('全クエスト達成！ 宝箱から GOLD+100');
    }
  }

  bool get _dailyMet => switch (dailyKind) {
        DailyKind.weakSubject => todayWeak >= 3,
        DailyKind.pastExam => todayPastMarks >= 12,
        DailyKind.pomodoro => todayPomodoro >= 2,
        DailyKind.trueFalse => todayTf >= 10,
      };

  /// 実績の判定に使う指標
  Map<String, int> get metrics {
    final mins = studyLog.values.fold<int>(0, (a, d) => a + d.values.fold(0, (x, y) => x + y));
    final ex2 = exam2Ids.where((id) => bossCleared.contains(id)).length;
    final m = <String, int>{
      'bestStreak': bestStreak,
      'hours': mins ~/ 60,
      'correct': totalCorrect,
      'done1': exam1Ids.where((id) => !isExempt(id) && bank.has(id)).every((id) => pctOf(id) >= 100) &&
              exam1Ids.any((id) => !isExempt(id) && bank.has(id))
          ? 1
          : 0,
      'doneAll': activeSubjects.isNotEmpty && activeSubjects.every((s) => pctOf(s.id) >= 100) ? 1 : 0,
      'bosses': bossCleared.where((id) => !id.startsWith('_')).length,
      'perfectBoss': perfectBoss ? 1 : 0,
      'towerBosses': ex2,
      'gate': bossCleared.contains('_gate') ? 1 : 0,
      'castle': bossCleared.contains('_castle') ? 1 : 0,
      'words': seenActiveWords,
      'wordsAll': activeWords.isNotEmpty && seenActiveWords >= activeWords.length ? 1 : 0,
      'known': knownWords.length,
      'mornings': mornings,
      'weekend': _hasWeekend ? 1 : 0,
      'crits': crits,
      'bestCombo': bestCombo,
      'bestNoHintDay': bestNoHintDay,
      'redo': redone.length,
      'redoMastered': redone.where(mastered).length,
      'shin': shinStage,
      'midnight': midnight,
      'newYear': newYear,
      'dawn': dawn,
      'returned': returned,
    };
    for (final s in subjects) {
      m['pct_${s.id}'] = pctOf(s.id);
    }
    return m;
  }

  bool get _hasWeekend {
    for (final k in studyLog.keys) {
      final d = DateTime.tryParse(k);
      if (d != null && d.weekday == DateTime.saturday && studyLog.containsKey(_dayKey(d.add(const Duration(days: 1))))) {
        return true;
      }
    }
    return false;
  }

  /// 一覧に出す実績（免除科目の習熟バッジは外す。1次をすべて免除なら「1次の覇者」も外す）
  List<Badge> get visibleBadges => allBadges
      .where((b) => !(b.subject != null && isExempt(b.subject!)) && !(b.key == 'all1' && allExam1Exempt))
      .toList();

  void _checkBadges(Reward r) {
    final m = metrics;
    for (final b in visibleBadges) {
      if (badges.contains(b.key)) continue;
      final v = m[b.metric] ?? 0;
      final ok = b.key == 'x_777' ? v == 777 : v >= b.target;
      if (!ok) continue;
      badges.add(b.key);
      totalGold += rankGold[b.rank]!;
      r.add('${rankNames[b.rank]}バッジ「${b.name}」を手に入れた！ GOLD+${rankGold[b.rank]}');
    }
  }

  Reward _finish(Reward r) {
    _checkQuests(r);
    _checkBadges(r);
    save();
    notifyListeners();
    return r;
  }

  /// 一問一答に回答したとき
  Reward answer(Question q, bool correct, {bool fromTower = false, bool hint = false}) {
    _rollover();
    final r = Reward();
    final st = stats.putIfAbsent(q.id, () => [0, 0]);
    if (st[0] - st[1] > 0) redone.add(q.id); // 前に間違えた問題を解き直した
    st[0]++;
    // 単語帳への登録
    for (final w in words.byQuestion[q.id] ?? const <Word>[]) {
      if (!isExempt(w.subject) && seenWords.add(w.id)) r.add('用語「${w.term}」を単語帳に登録！');
    }
    final idx = review.indexWhere((x) => x.qid == q.id);
    if (correct) {
      st[1]++;
      totalCorrect++;
      todayCorrect++;
      winStreak++;
      if (winStreak > bestCombo) bestCombo = winStreak;
      if (!hint) {
        final before = mastered(q.id);
        mDays[q.id] = addMasteryDay(mDays[q.id] ?? const [], _dayKey(now));
        if (!before && mastered(q.id)) r.add('この問題を習熟した！');
        noHintToday++;
        if (noHintToday > bestNoHintDay) bestNoHintDay = noHintToday;
        if (winStreak >= 3) crits++;
      }
      if (q.isTrueFalse) todayTf++;
      if (q.subject == weakSubject) todayWeak++;
      _gainExp(hint ? 10 : 15, r);
      if (idx >= 0 && (fromTower || isDue(review[idx], now))) {
        final next = onReviewCorrect(review[idx], now);
        if (next == null) {
          review.removeAt(idx);
          towerGraduated++;
          r.add('復習の塔から卒業！');
        } else {
          review[idx] = next;
        }
      }
    } else {
      winStreak = 0;
      final item = onReviewWrong(q.id, now);
      if (idx >= 0) {
        review[idx] = item;
      } else {
        review.add(item);
      }
    }
    _markActive(r);
    return _finish(r);
  }

  Reward monsterDefeated(String subject) {
    final r = Reward();
    totalGold += 40;
    r.add('${subjectById(subject).monster}をたおした！ GOLD+40');
    return _finish(r);
  }

  /// subject は科目ID、または '_gate'（1次試験の門）・'_castle'（合格の城）
  Reward bossFinished(String subject, int correct) {
    final r = Reward();
    if (bossWon(correct)) {
      bossCleared.add(subject);
      if (correct >= bossQuestions) perfectBoss = true;
      totalGold += 300;
      _gainExp(100, r);
      final name = subject == '_gate' ? '1次試験の門' : subject == '_castle' ? '合格の城' : subjectById(subject).short;
      r.add('ボス撃破！「$name」クリア GOLD+300');
    } else {
      r.add('正解$correct/10…あと${bossWinCorrect - correct}問で撃破だった');
    }
    return _finish(r);
  }

  /// 学習時間を記録（タイマー・手入力共通）
  Reward recordStudy(String subject, int minutes, {bool pomodoro = false}) {
    _rollover();
    final r = Reward();
    if (minutes <= 0) return r;
    final day = studyLog.putIfAbsent(_dayKey(now), () => {});
    day[subject] = (day[subject] ?? 0) + minutes;
    if (pomodoro) todayPomodoro++;
    _gainExp(minutes * 2, r);
    r.add('$minutes分の修行を記録 EXP+${minutes * 2}');
    _markActive(r);
    return _finish(r);
  }

  // ---- バトル中の学習時間の自動記録 ----
  /// 1問あたりに数える最大の時間（これを超えた分は放置とみなす）
  static const maxSecondsPerQuestion = 180;
  final Map<String, double> _battleSec = {};
  DateTime? _battleLast;
  bool _inBattle = false;

  /// バトル画面に入ったとき
  void battleEnter() {
    _inBattle = true;
    _battleLast = now;
  }

  /// 問題に答えたとき：前回からの経過時間（最大3分）をその科目に加える
  void battleTick(String subject) {
    final n = now;
    if (_battleLast != null) {
      final sec = n.difference(_battleLast!).inMilliseconds / 1000;
      _battleSec[subject] = (_battleSec[subject] ?? 0) + sec.clamp(0, maxSecondsPerQuestion.toDouble());
    }
    _battleLast = n;
  }

  /// アプリが閉じられたとき：その間の時間は数えない
  void battlePause() => _battleLast = null;

  /// アプリに戻ったとき
  void battleResume() {
    if (_inBattle) _battleLast = now;
  }

  /// バトル画面を離れたとき：1分以上たまった分を学習時間として記録する
  Reward flushBattleStudy() {
    _inBattle = false;
    _battleLast = null;
    _rollover();
    final r = Reward();
    var total = 0;
    final day = studyLog.putIfAbsent(_dayKey(now), () => {});
    for (final e in _battleSec.entries.toList()) {
      final m = e.value ~/ 60;
      if (m < 1) continue;
      day[e.key] = (day[e.key] ?? 0) + m;
      _battleSec[e.key] = e.value - m * 60;
      total += m;
    }
    if (total == 0) return r;
    _gainExp(total * 2, r);
    r.add('バトルの学習時間 $total分を自動で記録 EXP+${total * 2}');
    _markActive(r);
    return _finish(r);
  }

  /// 過去問の○△×を切り替える（空→○→△→×→空）
  Reward cyclePastMark(String subject, String year, int no) {
    _rollover();
    final k = '$subject|$year|$no';
    const next = {'': 'o', 'o': 't', 't': 'x', 'x': ''};
    final cur = pastMarks[k] ?? '';
    final nv = next[cur]!;
    if (nv.isEmpty) {
      pastMarks.remove(k);
    } else {
      pastMarks[k] = nv;
      if (cur.isEmpty) todayPastMarks++;
    }
    return _finish(Reward());
  }

  void completeOnboarding({required int target, required DateTime exam1, required int weeklyGoalHours}) {
    this.target = target;
    // 2次のみの場合、たずねたのは2次試験日
    if (target == 1) {
      exam2 = exam1;
    } else {
      this.exam1 = exam1;
    }
    this.weeklyGoalHours = weeklyGoalHours;
    onboarded = true;
    save();
    notifyListeners();
  }

  void updateSettings(void Function(GameState s) f) {
    f(this);
    save();
    notifyListeners();
  }

  void resetAll() {
    final keepOnboarded = onboarded;
    _fromJson({});
    onboarded = keepOnboarded;
    todayKey = '';
    _rollover();
    save();
    notifyListeners();
  }

  // ================= 保存 =================
  void save() => _prefs?.setString(_prefsKey, jsonEncode(toJson()));

  Map<String, dynamic> toJson() => {
        'onb': onboarded,
        'target': target,
        'e1': exam1.toIso8601String(),
        'e2': exam2.toIso8601String(),
        'goal': weeklyGoalHours,
        'nOn': notifOn,
        'nH': notifHour,
        'nM': notifMinute,
        'vib': vibration,
        'lv': lv,
        'exp': exp,
        'gold': totalGold,
        'streak': streak,
        'last': lastActive?.toIso8601String(),
        'tc': totalCorrect,
        'tg': towerGraduated,
        'log': studyLog,
        'stats': stats,
        'rev': [for (final r in review) r.toJson()],
        'past': pastMarks,
        'boss': bossCleared.toList(),
        'badges': badges.toList(),
        'today': todayKey,
        'tC': todayCorrect,
        'tTf': todayTf,
        'tW': todayWeak,
        'tP': todayPomodoro,
        'tK': todayPastMarks,
        'qd': questsDone.toList(),
        'chest': chestOpened,
        'ver': saveVersion,
        'ex': exempt.toList(),
        'exA': exemptAsked,
        'tut': tutorialDone,
        'md': mDays,
        'sw': seenWords.toList(),
        'kw': knownWords.toList(),
        'ss': storySeen.toList(),
        'rd': redone.toList(),
        'm': [bestStreak, crits, bestCombo, noHintToday, bestNoHintDay, mornings, midnight, newYear, dawn, returned, perfectBoss ? 1 : 0],
      };

  void _fromJson(Map<String, dynamic> j) {
    onboarded = j['onb'] ?? false;
    target = j['target'] ?? 2;
    exam1 = j['e1'] != null ? DateTime.parse(j['e1']) : DateTime(2027, 8, 7);
    exam2 = j['e2'] != null ? DateTime.parse(j['e2']) : DateTime(2027, 10, 24);
    weeklyGoalHours = j['goal'] ?? 15;
    notifOn = j['nOn'] ?? true;
    notifHour = j['nH'] ?? 20;
    notifMinute = j['nM'] ?? 30;
    vibration = j['vib'] ?? true;
    lv = j['lv'] ?? 1;
    exp = j['exp'] ?? 0;
    totalGold = j['gold'] ?? 0;
    streak = j['streak'] ?? 0;
    lastActive = j['last'] != null ? DateTime.parse(j['last']) : null;
    totalCorrect = j['tc'] ?? 0;
    towerGraduated = j['tg'] ?? 0;
    studyLog = {
      for (final e in ((j['log'] ?? {}) as Map).entries) e.key as String: Map<String, int>.from(e.value as Map)
    };
    stats = {for (final e in ((j['stats'] ?? {}) as Map).entries) e.key as String: List<int>.from(e.value as List)};
    review = [for (final r in (j['rev'] ?? []) as List) ReviewItem.fromJson(Map<String, dynamic>.from(r))];
    pastMarks = Map<String, String>.from(j['past'] ?? {});
    bossCleared = Set<String>.from(j['boss'] ?? []);
    badges = Set<String>.from(j['badges'] ?? []);
    todayKey = j['today'] ?? '';
    todayCorrect = j['tC'] ?? 0;
    todayTf = j['tTf'] ?? 0;
    todayWeak = j['tW'] ?? 0;
    todayPomodoro = j['tP'] ?? 0;
    todayPastMarks = j['tK'] ?? 0;
    questsDone = Set<String>.from(j['qd'] ?? []);
    chestOpened = j['chest'] ?? false;
    winStreak = 0;
    // 'ver' がない保存データは v1.0（新規の初期状態は v2）
    saveVersion = j.isEmpty ? 2 : (j['ver'] ?? 1);
    exempt = Set<String>.from(j['ex'] ?? []);
    exemptAsked = j['exA'] ?? false;
    tutorialDone = j['tut'] ?? false;
    mDays = {for (final e in ((j['md'] ?? {}) as Map).entries) e.key as String: List<String>.from(e.value as List)};
    seenWords = Set<String>.from(j['sw'] ?? []);
    knownWords = Set<String>.from(j['kw'] ?? []);
    storySeen = Set<String>.from(j['ss'] ?? []);
    redone = Set<String>.from(j['rd'] ?? []);
    final m = List<int>.from(j['m'] ?? List.filled(11, 0));
    while (m.length < 11) {
      m.add(0);
    }
    bestStreak = m[0];
    crits = m[1];
    bestCombo = m[2];
    noHintToday = m[3];
    bestNoHintDay = m[4];
    mornings = m[5];
    midnight = m[6];
    newYear = m[7];
    dawn = m[8];
    returned = m[9];
    perfectBoss = m[10] == 1;
  }

  @visibleForTesting
  static GameState fromSaveForTest(QuestionBank bank, Map<String, dynamic> save, {DateTime Function()? clock, WordBank? words}) =>
      GameState(null, bank, clock: clock, initial: save, words: words);

  @visibleForTesting
  static GameState inMemory(QuestionBank bank, {DateTime Function()? clock, WordBank? words}) =>
      GameState(null, bank, clock: clock, words: words);
}
