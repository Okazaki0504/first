import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:shindan_quest/logic/badges.dart';
import 'package:shindan_quest/logic/mastery.dart';
import 'package:shindan_quest/state/game_state.dart';

import 'game_state_test.dart' show loadBank;

void main() {
  final bank = loadBank();

  test('実績バッジは60個・キーの重複なし', () {
    expect(allBadges.length, 60);
    expect(allBadges.map((b) => b.key).toSet().length, 60);
  });

  test('習熟：ヒントなしで日を変えて2回正解', () {
    var now = DateTime(2027, 1, 4, 9);
    final g = GameState.inMemory(bank, clock: () => now);
    final q = bank.of('fin').first;
    g.answer(q, true);
    g.answer(q, true); // 同じ日は1回分
    expect(g.mastered(q.id), isFalse);
    now = DateTime(2027, 1, 5, 9);
    g.answer(q, true, hint: true); // ヒントありは数えない
    expect(g.mastered(q.id), isFalse);
    g.answer(q, true);
    expect(g.mastered(q.id), isTrue);
    expect(g.pctOf('fin'), percentOf(1, bank.of('fin').length));
  });

  test('免除：平均から外す・装備は免除の証・門の解放・単語帳と実績から除外', () {
    final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9));
    g.setExempt({'it', 'sme', 'c1'}); // 2次は免除できない
    expect(g.exempt, {'it', 'sme'});
    expect(g.tierFor('it'), exemptTier);
    expect(g.activeSubjects.any((s) => s.id == 'it'), isFalse);
    expect(g.visibleBadges.any((b) => b.key == 'm_it'), isFalse);
    expect(g.visibleBadges.length, 58);
    expect(g.gateOpen, isFalse);
    g.setExempt({'fin', 'eco', 'mgt', 'ops', 'law', 'it', 'sme'});
    expect(g.gateOpen, isTrue);
    expect(g.visibleBadges.any((b) => b.key == 'all1'), isFalse);
    // 免除をやめると本当の成績に戻る
    g.setExempt({});
    expect(g.tierFor('it'), tierOf(g.pctOf('it')));
  });

  test('v1.0 の保存データを引き継ぐ（2回以上正解は習熟済み）', () {
    final q1 = bank.of('fin')[0].id, q2 = bank.of('fin')[1].id;
    final v1 = {
      'onb': true, 'lv': 5, 'streak': 4, 'gold': 100,
      'stats': {q1: [3, 2], q2: [1, 1]},
      'badges': ['s7'],
    };
    final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9));
    // inMemory は保存先がないので、復元の流れを直接たどる
    final g2 = GameState.fromSaveForTest(bank, jsonDecode(jsonEncode(v1)), clock: () => DateTime(2027, 1, 4, 9));
    expect(g.saveVersion, 2);
    expect(g2.mastered(q1), isTrue);
    expect(g2.mastered(q2), isFalse);
    expect(g2.mDays[q2]!.length, 1);
    expect(g2.lv, 5);
    expect(g2.tutorialDone, isFalse); // 画面が一新されたので v1.0 の利用者にもチュートリアルを出す
    expect(g2.badges.contains('s7'), isFalse); // 新しい実績で付け直し
    expect(g2.badges.contains('st3'), isTrue); // 連続4日 → はじめの一歩
  });

  test('称号とシンの成長', () {
    expect(titleIndexFor(0), 0);
    expect(titleIndexFor(99), 18);
    expect(titleIndexFor(100), 19);
    expect(shinStageFor(0), 0);
    expect(shinStageFor(1), 1);
    expect(shinStageFor(40), 2);
    expect(shinStageFor(80), 3);
  });
}
