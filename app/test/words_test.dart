import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:shindan_quest/models/subjects.dart';
import 'package:shindan_quest/models/words.dart';
import 'package:shindan_quest/state/game_state.dart';

import 'game_state_test.dart' show loadBank;

WordBank loadWords() {
  final list = <Word>[];
  for (final s in subjects) {
    final f = File('assets/words/${s.id}.json');
    list.addAll((jsonDecode(f.readAsStringSync()) as List).map((e) => Word.fromJson(e)));
  }
  return WordBank(list);
}

void main() {
  final bank = loadBank();
  final words = loadWords();

  test('単語帳：全科目にあり、ID・通し番号の重複がなく、問題とつながっている', () {
    for (final s in subjects) {
      expect(words.of(s.id).length, greaterThanOrEqualTo(60), reason: s.id);
    }
    expect(words.all.map((w) => w.id).toSet().length, words.all.length);
    expect(words.all.map((w) => w.no).toSet().length, words.all.length);
    for (final w in words.all) {
      expect(w.qids, isNotEmpty, reason: w.term);
      for (final q in w.qids) {
        expect(bank.byId.containsKey(q), isTrue, reason: '${w.term} → $q');
      }
      for (final r in w.rows) {
        expect(r.length, w.cols.length, reason: '${w.term} の比較表の列数');
      }
    }
  });

  test('全問題にヒントがある', () {
    for (final q in bank.byId.values) {
      expect(q.hint.trim(), isNotEmpty, reason: q.id);
    }
  });

  test('問題を解くと用語が登録され、v1.0 から引き継ぐと解いた問題の用語が登録済みになる', () {
    final q = bank.of('fin').firstWhere((q) => words.byQuestion.containsKey(q.id));
    final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9), words: words);
    g.answer(q, false);
    expect(g.seenWords, containsAll(words.byQuestion[q.id]!.map((w) => w.id)));

    final v1 = {'onb': true, 'stats': {q.id: [1, 1]}};
    final g2 = GameState.fromSaveForTest(bank, v1, clock: () => DateTime(2027, 1, 4, 9), words: words);
    expect(g2.seenWords, containsAll(words.byQuestion[q.id]!.map((w) => w.id)));
  });
}
