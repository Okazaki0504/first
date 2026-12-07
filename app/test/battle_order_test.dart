import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:shindan_quest/state/game_state.dart';
import 'package:shindan_quest/ui/battle_screen.dart';

import 'game_state_test.dart' show loadBank;

void main() {
  final bank = loadBank();

  test('通常バトル：同じ問題を連続で出さない・ひと回りするまで重複しない（何度間違えても）', () {
    for (final s in bank.bySubject.keys) {
      final topics = bank.of(s).map((q) => q.topic).toSet();
      for (final t in topics) {
        final n = bank.of(s).where((q) => q.topic == t).length;
        for (var seed = 0; seed < 5; seed++) {
          final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9));
          final ses = BattleSession(g, BattleMode.normal, subject: s, topic: t, rnd: Random(seed));
          String? last;
          final firstRound = <String>{};
          for (var k = 0; k < 40; k++) {
            final q = ses.next()!;
            if (n > 1) expect(q.id, isNot(last), reason: '$s/$t で連続出題');
            if (k < n) firstRound.add(q.id);
            last = q.id;
            g.answer(q, false);
            ses.result(q.id, false); // ずっと間違え続けても
          }
          expect(firstRound.length, n, reason: '$s/$t ひと回り目に全問が出る');
        }
      }
    }
  });

  test('通常バトル：間違えた問題は後ろに回る（ほかの問題が先に出る）', () {
    final s = bank.bySubject.keys.first;
    final t = bank.of(s).map((q) => q.topic).firstWhere((t) => bank.of(s).where((q) => q.topic == t).length >= 4);
    final n = bank.of(s).where((q) => q.topic == t).length;
    final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9));
    final ses = BattleSession(g, BattleMode.normal, subject: s, topic: t, rnd: Random(1));
    final wrong = ses.next()!.id;
    ses.result(wrong, false);
    final next = [for (var k = 0; k < n - 1; k++) ses.next()!.id];
    expect(next, isNot(contains(wrong)));
    expect(next.toSet().length, n - 1);
  });

  test('解き直し：同じ問題を連続で出さない', () {
    final g = GameState.inMemory(bank, clock: () => DateTime(2027, 1, 4, 9));
    final ids = bank.of('fin').take(5).map((q) => q.id).toList();
    final ses = BattleSession(g, BattleMode.list, ids: ids, rnd: Random(0));
    final got = <String>[];
    while (true) {
      final q = ses.next();
      if (q == null) break;
      got.add(q.id);
    }
    expect(got, ids);
  });
}
