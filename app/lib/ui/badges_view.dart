// 実績バッジ（60個・金銀銅）の一覧
import 'package:flutter/material.dart' hide Badge;

import '../logic/badges.dart';
import '../state/game_state.dart';
import 'theme.dart';
import 'widgets.dart';

const rankColor = {Rank.bronze: Color(0xFFC47A3A), Rank.silver: Color(0xFFC4C7D8), Rank.gold: Color(0xFFF2C14E)};

class BadgesView extends StatelessWidget {
  final GameState g;
  const BadgesView(this.g, {super.key});

  @override
  Widget build(BuildContext context) {
    final list = g.visibleBadges;
    final m = g.metrics;
    final got = list.where((b) => g.badges.contains(b.key)).length;
    final cats = <String>[];
    for (final b in list) {
      if (!cats.contains(b.cat)) cats.add(b.cat);
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Text('実績バッジ', style: px(16))),
            Text('$got / ${list.length}', style: px(18, color: C.gold)),
          ]),
          const SizedBox(height: 4),
          Bar(value: list.isEmpty ? 0 : got / list.length, color: C.gold),
        ]),
      ),
      for (final c in cats) ...[
        Padding(padding: const EdgeInsets.fromLTRB(2, 14, 2, 6), child: Text(c, style: px(14, color: C.mp))),
        GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 0.74,
          children: [for (final b in list.where((b) => b.cat == c)) _card(context, b, m[b.metric] ?? 0)],
        ),
      ],
    ]);
  }

  Widget _card(BuildContext context, Badge b, int v) {
    final have = g.badges.contains(b.key);
    final secret = b.hidden && !have;
    final col = rankColor[b.rank]!;
    final prog = b.key == 'x_777' ? 0.0 : (v / b.target).clamp(0.0, 1.0);
    return InkWell(
      onTap: () => _detail(context, b, v, have, secret),
      child: Container(
        padding: const EdgeInsets.fromLTRB(6, 8, 6, 6),
        decoration: BoxDecoration(
          color: have ? C.panel2 : C.deep,
          border: Border.all(color: have ? col : C.edge, width: have ? 2 : 1),
          borderRadius: BorderRadius.circular(5),
        ),
        child: Column(children: [
          _Medal(have ? col : const Color(0xFF3B4683), have ? rankNames[b.rank]! : '？'), // 銅・銀・金は取ってからのお楽しみ
          const SizedBox(height: 4),
          Text(secret ? '？？？' : b.name,
              textAlign: TextAlign.center,
              maxLines: 2,
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: have ? C.ink : C.muted, height: 1.3)),
          const Spacer(),
          if (!have && !secret) ...[
            Bar(value: prog, color: C.mp, height: 6),
            const SizedBox(height: 2),
            Text(b.unit.isEmpty ? (v >= b.target ? '達成' : '未達成') : '${v.clamp(0, b.target)}/${b.target}${b.unit}',
                style: const TextStyle(fontSize: 9, color: C.muted)),
          ] else
            Text(have ? '獲得済み' : '隠しバッジ', style: px(10, color: have ? col : C.muted)),
        ]),
      ),
    );
  }

  void _detail(BuildContext context, Badge b, int v, bool have, bool secret) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: C.panel,
        title: Text(secret ? '？？？' : b.name, style: px(16, color: have ? rankColor[b.rank]! : C.ink)),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(have ? '${rankNames[b.rank]}バッジ（${b.cat}）' : '実績バッジ（${b.cat}）', style: const TextStyle(fontSize: 12, color: C.muted)),
          const SizedBox(height: 6),
          Text(secret ? '条件はひみつ。ふだんとちがう冒険をすると見つかるかも……？' : '条件：${b.cond}'),
          if (!have && !secret && b.unit.isNotEmpty) Text('いま：${v.clamp(0, b.target)}${b.unit}', style: px(13, color: C.gold)),
          // ほうびは手に入れてからのお楽しみ（ネタバレしない）
          if (have) ...[
            const SizedBox(height: 6),
            Text('ほうび：GOLD+${rankGold[b.rank]}${b.deco != null ? '\n飾り：${b.deco}' : ''}', style: const TextStyle(fontSize: 12)),
          ],
        ]),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('とじる'))],
      ),
    );
  }
}

class _Medal extends StatelessWidget {
  final Color c;
  final String label;
  const _Medal(this.c, this.label);
  @override
  Widget build(BuildContext context) => Container(
        width: 38,
        height: 38,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: c,
          border: Border.all(color: C.deeper, width: 3),
          boxShadow: const [BoxShadow(color: C.deeper, offset: Offset(0, 3))],
        ),
        child: Text(label, style: px(14, color: C.night)),
      );
}
