// 冒険タブ：ワールドマップ → 科目の地図（論点を下から登り、いちばん上でボス）
import 'dart:math';

import 'package:flutter/material.dart';

import '../logic/game_rules.dart';
import '../logic/mastery.dart';
import '../models/subjects.dart';
import '../state/game_state.dart';
import 'battle_screen.dart';
import 'pixel.dart';
import 'story.dart';
import 'theme.dart';
import 'tutorial.dart';
import 'widgets.dart';

/// ワールドマップ上の名所（タイル座標。content/export_game.js と同じ）
const worldNodes = {
  'start': (15, 78), 'fin': (5, 72), 'eco': (14, 71), 'mgt': (24, 73), 'ops': (24, 62), 'law': (15, 61), 'it': (6, 61),
  'sme': (9, 54), 'gate': (20, 54), 'c1': (7, 43), 'c2': (21, 42), 'c3': (23, 33), 'c4': (8, 33), 'castle': (15, 9),
};
Offset worldPx(String id) {
  final (x, y) = worldNodes[id]!;
  return Offset(x * 12 + 6.0, y * 12 + 12.0);
}

class AdventureTab extends StatefulWidget {
  final GameState g;
  final void Function(bool toBottom)? onJump; // 画面を切り替えたときのスクロール位置
  const AdventureTab(this.g, {super.key, this.onJump});
  @override
  State<AdventureTab> createState() => AdventureTabState();
}

class AdventureTabState extends State<AdventureTab> {
  String? subject; // null ならワールドマップ

  void showWorld() {
    setState(() => subject = null);
    WidgetsBinding.instance.addPostFrameCallback((_) => widget.onJump?.call(false));
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    if (subject != null) {
      return SubjectMap(g, subject!, onBack: showWorld);
    }
    final days = g.target == 1 || g.allExam1Exempt ? '2次まで${daysUntil(g.exam2, g.now)}日' : '1次まで${daysUntil(g.exam1, g.now)}日';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Text('合格の城まで', style: px(15))),
            Text(days, style: px(18, color: C.gold)),
          ]),
          Note('全科目の習熟 ${g.avgPct}%${g.exempt.isNotEmpty ? '（免除${g.exempt.length}科目をのぞく）' : ''}　・　好きな場所から挑戦できます'),
        ]),
      ),
      const SizedBox(height: 12),
      WorldMap(g, onSubject: (id) async {
        if (g.isExempt(id)) {
          await showTalk(context, g, [('シン', '${subjectById(id).name}は免除科目だよ。ここはもう達成済み！（設定で変えられるよ）')]);
          return;
        }
        if (!g.bank.has(id)) return;
        Tutorial.advance(TutStep.pickSubject);
        setState(() => subject = id);
        WidgetsBinding.instance.addPostFrameCallback((_) => widget.onJump?.call(true));
      }),
    ]);
  }
}

class WorldMap extends StatelessWidget {
  final GameState g;
  final void Function(String id) onSubject;
  const WorldMap(this.g, {super.key, required this.onSubject});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, cons) {
      final w = cons.maxWidth - 6;
      final s = w / 360;
      final tutSubject = [...exam1Ids, ...exam2Ids].firstWhere((id) => g.bank.has(id) && !g.isExempt(id), orElse: () => 'fin');
      Widget node(String id, String label, String sub, {bool exempt = false, double hit = 52, VoidCallback? onTap, Key? key}) {
        final p = worldPx(id) * s;
        return Positioned(
          left: p.dx - 70,
          top: p.dy - hit * s,
          width: 140,
          child: GestureDetector(
            key: key,
            behavior: HitTestBehavior.opaque,
            onTap: onTap == null
                ? null
                : () {
                    Haptics.light();
                    onTap();
                  },
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              SizedBox(height: hit * s, width: hit * s * 1.3),
              TutTarget(
                step: id == tutSubject ? TutStep.pickSubject : null,
                child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: const Color(0xD90C1024),
                  border: Border.all(color: exempt ? const Color(0xFFEAF6FF) : C.line, width: 2),
                  borderRadius: BorderRadius.circular(4),
                  boxShadow: exempt ? [const BoxShadow(color: Color(0x88EAF6FF), blurRadius: 8)] : null,
                ),
                child: Column(children: [
                  Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.bold, height: 1.2)),
                  Text(sub, style: px(10.5, color: exempt ? const Color(0xFFEAF6FF) : C.gold).copyWith(height: 1.2)),
                ]),
              ),
              ),
            ]),
          ),
        );
      }

      final hero = worldPx('start') * s;
      final remain = exam1Ids.where((id) => g.bank.has(id) && !g.bossDone(id)).length;
      return Container(
        decoration: BoxDecoration(border: Border.all(color: C.line, width: 3), borderRadius: BorderRadius.circular(6)),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(3),
          child: SizedBox(
            width: w,
            height: 984 * s,
            child: Stack(clipBehavior: Clip.none, children: [
              Positioned.fill(
                child: Image.asset('assets/game/world.png', filterQuality: FilterQuality.none, isAntiAlias: false, fit: BoxFit.fill),
              ),
              Positioned.fill(child: CustomPaint(painter: _WorldOverlay(g, s))),
              for (final (y, t) in [(960.0, '第1章　1次の大陸'), (590.0, '第2章　2次の大陸'), (26.0, '終章　合格の城')])
                Positioned(
                  left: 8,
                  top: y * s,
                  child: Text(t,
                      style: px(13, color: const Color(0xFFFFF8E0)).copyWith(shadows: const [
                        Shadow(color: C.deeper, offset: Offset(1.5, 1.5)),
                        Shadow(color: C.deeper, offset: Offset(-1.5, -1.5)),
                      ])),
                ),
              for (final sub in subjects)
                if (g.bank.has(sub.id))
                  node(
                    sub.id,
                    placeNames[sub.id]!,
                    g.isExempt(sub.id) ? '${sub.short} 免除' : '${sub.short} ${g.pctOf(sub.id)}%${g.bossCleared.contains(sub.id) ? ' ★' : ''}',
                    exempt: g.isExempt(sub.id),
                    key: ValueKey('world_${sub.id}'),
                    onTap: () => onSubject(sub.id),
                  ),
              node('gate', '1次試験の門',
                  g.allExam1Exempt ? '1次合格済み・通過' : g.bossCleared.contains('_gate') ? '突破済み ★' : g.gateOpen ? '挑戦できる' : '🔒 残り$remain体のボスで解放',
                  exempt: g.allExam1Exempt,
                  hit: 46, onTap: g.allExam1Exempt ? null : () => _gate(context)),
              node('castle', '合格の城（ラスボス）',
                  g.bossCleared.contains('_castle') ? '制覇 ★' : g.castleOpen ? '挑戦できる' : '🔒 全ボスで解放',
                  hit: 80, onTap: () => _castle(context)),
              Positioned(
                left: hero.dx + 16 * s,
                top: hero.dy - 34 * s,
                child: _Bob(
                  child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    HeroSprite(heroTiers(g), scale: 1.1 * s),
                    ShinSprite(g.shinStage, scale: 0.55 * s),
                  ]),
                ),
              ),
            ]),
          ),
        ),
      );
    });
  }

  Future<void> _gate(BuildContext context) async {
    if (!g.gateOpen) {
      await showTalk(context, g, [('シン', '1次の大陸のボスをぜんぶ倒すと、この門がひらくよ。ボスは科目の地図のいちばん上にいるんだ。')]);
      return;
    }
    if (!context.mounted) return;
    await _confirmBoss(context, '1次試験の門', '1次の科目（免除をのぞく）からランダム$bossQuestions問。$bossWinCorrect問正解で突破！', '_gate');
  }

  Future<void> _castle(BuildContext context) async {
    if (!g.castleOpen) {
      await showTalk(context, g, [('シン', '1次の門をひらいて、2次の4つの塔のボスもぜんぶ倒すと、合格の城に入れるよ。')]);
      return;
    }
    if (!context.mounted) return;
    await playStoryOnce(context, g, 'fin');
    if (!context.mounted) return;
    await _confirmBoss(context, '合格の城', 'これまでのすべての科目からランダム$bossQuestions問。$bossWinCorrect問正解で制覇！', '_castle');
  }

  Future<void> _confirmBoss(BuildContext context, String title, String body, String id) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: C.panel,
        title: Text(title, style: px(16)),
        content: Text(body),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('やめる')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('挑戦する')),
        ],
      ),
    );
    if (ok == true && context.mounted) openBattle(context, g, BattleMode.boss, subject: id);
  }
}

class _WorldOverlay extends CustomPainter {
  final GameState g;
  final double s;
  _WorldOverlay(this.g, this.s);
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..isAntiAlias = false;
    void r(Offset o, double x, double y, double w, double h, Color c) {
      p.color = c;
      canvas.drawRect(Rect.fromLTWH((o.dx + x) * s, (o.dy + y) * s, w * s, h * s), p);
    }

    for (final sub in subjects) {
      if (!g.bank.has(sub.id)) continue;
      final o = worldPx(sub.id);
      if (g.isExempt(sub.id)) {
        canvas.drawCircle(Offset(o.dx * s, (o.dy - 20) * s), 26 * s, Paint()..color = const Color(0x2EEAF6FF));
        r(o, 14, -52, 1, 18, Colors.white);
        r(o, 15, -52, 10, 6, const Color(0xFFEAF6FF));
        r(o, 17, -50, 6, 2, const Color(0xFF9FB8D8));
      } else if (g.bossCleared.contains(sub.id)) {
        r(o, 14, -48, 1, 14, const Color(0xFFC4C7D8));
        r(o, 15, -48, 8, 5, C.gold);
      }
    }
    // 門：ひらくまでは鎖と錠前
    final gt = worldPx('gate');
    if (!g.gateOpen) {
      for (var k = 0; k < 8; k++) {
        r(gt, -12 + k * 3.0, -30 + k * 3.0, 3, 3, const Color(0xFFDFE3EC));
        r(gt, 9 - k * 3.0, -30 + k * 3.0, 3, 3, const Color(0xFFDFE3EC));
      }
      r(gt, -4, -16, 8, 7, C.gold);
    } else if (g.gatePassed) {
      r(gt, -26, -44, 52, 2, C.gold);
      r(gt, 24, -58, 1, 14, const Color(0xFFC4C7D8));
      r(gt, 25, -58, 8, 5, C.gold);
    }
    final cs = worldPx('castle');
    if (!g.castleOpen) r(cs, -3, -14, 6, 5, C.gold);
    if (g.bossCleared.contains('_castle')) {
      canvas.drawCircle(Offset(cs.dx * s, (cs.dy - 40) * s), 50 * s, Paint()..color = const Color(0x33F2C14E));
    }
  }

  @override
  bool shouldRepaint(covariant _WorldOverlay old) => true;
}

class _Bob extends StatefulWidget {
  final Widget child;
  const _Bob({required this.child});
  @override
  State<_Bob> createState() => _BobState();
}

class _BobState extends State<_Bob> with SingleTickerProviderStateMixin {
  late final AnimationController c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600))..repeat();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: c,
        builder: (_, child) => Transform.translate(offset: Offset(0, -3 * sin(c.value * pi * 2).abs()), child: child),
        child: widget.child,
      );
}

// ======================= 科目の地図 =======================
class _Theme {
  final String name;
  final Color sky1, sky2, ground;
  final String deco;
  const _Theme(this.name, this.sky1, this.sky2, this.ground, this.deco);
}

const _themes = {
  'fin': _Theme('黄金の鉱山', Color(0xFF3A2A1A), Color(0xFF6B4A2A), Color(0xFF5A4630), 'mine'),
  'eco': _Theme('平原の風車村', Color(0xFF1D3B5A), Color(0xFF2E6B4A), Color(0xFF3D7A3A), 'river'),
  'mgt': _Theme('城下町', Color(0xFF2B2F6B), Color(0xFF3A3F7A), Color(0xFF4A5A3A), 'town'),
  'ops': _Theme('工房の谷', Color(0xFF3A2F2A), Color(0xFF5A4A3A), Color(0xFF4A4038), 'gear'),
  'law': _Theme('白亜の神殿', Color(0xFF2A3A5A), Color(0xFF4A5A7A), Color(0xFF6A7088), 'temple'),
  'it': _Theme('水晶の洞窟', Color(0xFF1A1030), Color(0xFF2A1A4A), Color(0xFF2A2050), 'crystal'),
  'sme': _Theme('霧の港町', Color(0xFF1A3A5A), Color(0xFF2A5A7A), Color(0xFFC9B27A), 'sea'),
  'c1': _Theme('組織の塔', Color(0xFF2A1A2A), Color(0xFF4A2A3A), Color(0xFF3A3040), 'tower'),
  'c2': _Theme('市場の塔', Color(0xFF2A1A2A), Color(0xFF4A2A3A), Color(0xFF3A3040), 'tower'),
  'c3': _Theme('工程の塔', Color(0xFF2A1A2A), Color(0xFF4A2A3A), Color(0xFF3A3040), 'tower'),
  'c4': _Theme('財宝の塔', Color(0xFF2A1A2A), Color(0xFF4A2A3A), Color(0xFF3A3040), 'tower'),
};

const _shadow = [Shadow(color: C.deeper, offset: Offset(1.5, 1.5)), Shadow(color: C.deeper, offset: Offset(-1.5, -1.5))];

class SubjectMap extends StatelessWidget {
  final GameState g;
  final String id;
  final VoidCallback onBack;
  const SubjectMap(this.g, this.id, {super.key, required this.onBack});

  static const double _w = 360, _step = 78;

  @override
  Widget build(BuildContext context) {
    final sub = subjectById(id);
    final topics = g.bank.topicsOf(id);
    final pcts = [for (final t in topics) g.topicPct(id, t)];
    final pct = g.pctOf(id), t = tierOf(pct);
    final done = pcts.where((p) => p >= 100).length;
    final slot = slotNames[id]!;
    final isEquip = sub.exam == 1;
    final h = 150 + topics.length * _step;
    Offset pos(int i) => Offset(_w / 2 + sin(i * 1.1) * 105, h - 70 - i * _step);
    var cur = pcts.indexWhere((p) => p < 100);
    if (cur < 0) cur = topics.length - 1;
    final cleared = g.bossCleared.contains(id);

    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Align(
        alignment: Alignment.centerLeft,
        child: OutlinedButton.icon(
          onPressed: onBack,
          style: OutlinedButton.styleFrom(side: const BorderSide(color: C.line, width: 2), foregroundColor: C.ink),
          icon: const Icon(Icons.arrow_back, size: 16),
          label: Text('ワールドマップ', style: px(13)),
        ),
      ),
      const SizedBox(height: 10),
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(
              child: Text.rich(TextSpan(children: [
                TextSpan(text: _themes[id]!.name, style: px(16)),
                TextSpan(text: '　${sub.name}', style: const TextStyle(fontSize: 11, color: C.muted)),
              ])),
            ),
            Text('$pct%', style: px(22, color: C.gold)),
          ]),
          const SizedBox(height: 4),
          Bar(value: pct / 100, color: C.mp),
          const SizedBox(height: 4),
          Note('論点 $done / ${topics.length} クリア ・ ${isEquip ? '${tierNames[t]}の$slot' : '$slot：${townStageNames[t]}'}'
              '${t < 5 ? '（${(t + 1) * 20}%で${isEquip ? '${tierNames[t + 1]}の$slot' : townStageNames[t + 1]}へ）' : ''}'),
        ]),
      ),
      const SizedBox(height: 12),
      LayoutBuilder(builder: (context, cons) {
        final w = cons.maxWidth - 6;
        final s = w / _w;
        return Container(
          decoration: BoxDecoration(border: Border.all(color: C.line, width: 3), borderRadius: BorderRadius.circular(6)),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(3),
            child: SizedBox(
              width: w,
              height: h * s,
              child: Stack(children: [
                Positioned.fill(child: CustomPaint(painter: _MapPainter(id, pcts, h, s, pos))),
                // ボス（いちばん上・いつでも挑戦できる）
                Positioned(
                  left: (_w / 2 - 70) * s,
                  top: 4 * s,
                  width: 140 * s,
                  child: GestureDetector(
                    key: const ValueKey('bossNode'),
                    onTap: () => _boss(context),
                    child: Column(children: [
                      Stack(alignment: Alignment.topRight, children: [
                        BossSprite(id, scale: 1.3 * s),
                        if (cleared) Text('★', style: px(20 * s, color: C.gold)),
                      ]),
                      Text(cleared ? 'BOSS 撃破済み' : 'BOSS　10問中8問',
                          style: px(12, color: cleared ? C.gold : C.hp).copyWith(shadows: const [Shadow(color: C.deeper, offset: Offset(1, 1))])),
                    ]),
                  ),
                ),
                // 論点のステージ（タップでバトル）
                for (var i = 0; i < topics.length; i++)
                  Positioned(
                    left: pos(i).dx * s - 30 * s,
                    top: pos(i).dy * s - 30 * s,
                    width: 60 * s,
                    height: 60 * s,
                    child: GestureDetector(
                      key: ValueKey('topic_$i'),
                      behavior: HitTestBehavior.opaque,
                      onTap: () {
                        Haptics.light();
                        Tutorial.advance(TutStep.pickTopic);
                        openBattle(context, g, BattleMode.normal, subject: id, topic: topics[i]);
                      },
                      child: i == cur && Tutorial.step.value == TutStep.pickTopic ? const TutGlow(circle: true) : null,
                    ),
                  ),
                // 論点の名前と習熟度
                for (var i = 0; i < topics.length; i++)
                  Positioned(
                    left: pos(i).dx < _w / 2 ? (pos(i).dx + 32) * s : null,
                    right: pos(i).dx < _w / 2 ? null : (_w - pos(i).dx + 32) * s,
                    top: pos(i).dy * s - 17,
                    child: IgnorePointer(
                      child: Column(
                        crossAxisAlignment: pos(i).dx < _w / 2 ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                        children: [
                          Text(topics[i],
                              style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.bold,
                                  color: pcts[i] > 0 ? C.ink : C.muted,
                                  shadows: _shadow)),
                          Text('${pcts[i]}%', style: px(11.5, color: C.gold).copyWith(shadows: _shadow)),
                        ],
                      ),
                    ),
                  ),
                // 論点の魔物（習熟100%で消える）
                for (var i = 0; i < topics.length; i++)
                  if (pcts[i] < 100)
                    Positioned(
                      left: (pos(i).dx < _w / 2 ? pos(i).dx - 74 : pos(i).dx + 38).clamp(6, _w - 42) * s,
                      top: (pos(i).dy - 48) * s,
                      child: IgnorePointer(
                        child: MonsterSprite(monColors[i % monColors.length], kind: monKinds[i % 3], scale: 3 * s),
                      ),
                    ),
                // 主人公（いま挑戦中の論点の上）
                Positioned(
                  left: (pos(cur).dx - 13) * s,
                  top: (pos(cur).dy - 76) * s,
                  child: IgnorePointer(child: _Bob(child: HeroSprite(heroTiers(g), scale: 1.6 * s))),
                ),
              ]),
            ),
          ),
        );
      }),
      const SizedBox(height: 8),
      const Note('論点をタップすると、その論点の問題でバトル。習熟100%の論点は★になり、魔物が消えます。いちばん上のボスにはいつでも挑戦できます。'),
    ]);
  }

  Future<void> _boss(BuildContext context) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: C.panel,
        title: Text(bossNames[id]!, style: px(16)),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          BossSprite(id, scale: 2.5),
          const SizedBox(height: 8),
          Text('この科目からランダム$bossQuestions問。$bossWinCorrect問正解で撃破！'
              '${g.bossCleared.contains(id) ? '\n（撃破済み。何度でも挑戦できます）' : ''}'),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('やめる')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('挑戦する')),
        ],
      ),
    );
    if (ok == true && context.mounted) openBattle(context, g, BattleMode.boss, subject: id);
  }
}

class _MapPainter extends CustomPainter {
  final String id;
  final List<int> pcts;
  final double h, s;
  final Offset Function(int) pos;
  _MapPainter(this.id, this.pcts, this.h, this.s, this.pos);

  @override
  void paint(Canvas canvas, Size size) {
    final th = _themes[id]!;
    const w = SubjectMap._w;
    canvas.scale(s);
    canvas.drawRect(
        Rect.fromLTWH(0, 0, w, h),
        Paint()
          ..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [th.sky1, th.sky2])
              .createShader(Rect.fromLTWH(0, 0, w, h)));
    final p = Paint()..isAntiAlias = false;
    void r(double x, double y, double ww, double hh, Color c) {
      p.color = c;
      canvas.drawRect(Rect.fromLTWH(x, y, ww, hh), p);
    }

    void tri(double x1, double y1, double x2, double y2, double x3, double y3, Color c) =>
        canvas.drawPath(Path()..moveTo(x1, y1)..lineTo(x2, y2)..lineTo(x3, y3)..close(), Paint()..color = c);
    if (th.deco == 'river') {
      canvas.drawPath(
          Path()
            ..moveTo(w - 30, h)
            ..cubicTo(w - 120, h * 0.7, 60, h * 0.5, w - 40, 0),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 18
            ..color = const Color(0x8C5EC8F2));
    }
    final n = (h / 60).round();
    for (var k = 0; k < n; k++) {
      final x = ((k * 97) % w).toDouble(), y = 60 + ((k * 151) % (h - 120));
      if ((x - w / 2).abs() <= 70) continue;
      switch (th.deco) {
        case 'mine':
          tri(x - 30, y + 26, x, y - 16, x + 30, y + 26, const Color(0xFF7A5A36));
          r(x - 3, y + 6, 6, 6, C.gold);
        case 'river':
          canvas.drawCircle(Offset(x, y), 12, Paint()..color = const Color(0xFF2E8B57));
          r(x - 2, y + 10, 4, 8, const Color(0xFF5A3B22));
        case 'town':
          r(x - 10, y - 8, 20, 16, const Color(0xFFC9A26B));
          r(x - 12, y - 12, 24, 5, const Color(0xFFB5523B));
        case 'gear':
          canvas.drawCircle(
              Offset(x, y),
              11,
              Paint()
                ..style = PaintingStyle.stroke
                ..strokeWidth = 5
                ..color = const Color(0xFF8F949E));
          r(x + 14, y - 20, 6, 24, const Color(0xFF5A4A3A));
        case 'temple':
          r(x - 14, y - 14, 28, 4, const Color(0xFFE6EEF8));
          for (final o in [-10.0, -2.0, 6.0]) {
            r(x + o, y - 10, 4, 18, const Color(0xFFC4C7D8));
          }
        case 'crystal':
          tri(x - 6, y + 14, x, y - 14, x + 6, y + 14, const Color(0xFFB48CFF));
          tri(x + 6, y + 14, x + 12, y - 2, x + 16, y + 14, const Color(0xFF5EC8F2));
        case 'sea':
          r(x - 18, y, 36, 4, const Color(0x805EC8F2));
          r(x - 8, y - 2, 16, 6, const Color(0xFF8B5A2B));
          r(x, y - 16, 2, 14, const Color(0xFFF3EFE0));
        default:
          r(x - 8, y - 22, 16, 40, const Color(0xFF4A4058));
          r(x - 3, y - 14, 6, 6, C.gold);
      }
    }
    // 道
    final path = Path()..moveTo(pos(0).dx, h);
    for (var i = 0; i < pcts.length; i++) {
      path.lineTo(pos(i).dx, pos(i).dy);
    }
    path.lineTo(w / 2, 70);
    canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 26
          ..strokeJoin = StrokeJoin.round
          ..strokeCap = StrokeCap.round
          ..color = th.ground);
    // 論点のステージ
    for (var i = 0; i < pcts.length; i++) {
      final o = pos(i), pr = pcts[i];
      canvas.drawCircle(o, 27, Paint()..color = C.deeper);
      canvas.drawCircle(o, 22, Paint()..color = pr >= 100 ? C.gold : pr > 0 ? C.panel2 : const Color(0xFF1A2042));
      if (pr > 0 && pr < 100) {
        canvas.drawArc(
            Rect.fromCircle(center: o, radius: 22),
            -pi / 2,
            2 * pi * pr / 100,
            false,
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 6
              ..color = C.gold);
      }
      _text(canvas, pr >= 100 ? '★' : '${i + 1}', o, px(13, color: pr >= 100 ? C.night : C.ink), center: true);
    }
  }

  void _text(Canvas canvas, String t, Offset o, TextStyle st, {bool center = false}) {
    final tp = TextPainter(text: TextSpan(text: t, style: st), textDirection: TextDirection.ltr)..layout();
    tp.paint(canvas, center ? o - Offset(tp.width / 2, tp.height / 2) : o);
  }

  @override
  bool shouldRepaint(covariant _MapPainter old) => true;
}
