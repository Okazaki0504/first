// 物語・会話・短い演出（タップでスキップ）・免除の選択
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';

import '../models/subjects.dart';
import '../state/game_state.dart';
import 'fx.dart';
import 'pixel.dart';
import 'theme.dart';
import 'widgets.dart';

typedef Line = (String who, String text);

class BossInfo {
  final String id, name, kind;
  final Color color;
  final List<Line> pre, post;
  BossInfo(this.id, this.name, this.kind, this.color, this.pre, this.post);
}

/// 物語・ボスの会話・街の人の声（assets/game/game_data.json）
class GameData {
  static final Map<String, BossInfo> boss = {};
  static final Map<String, List<Line>> story = {};
  static final List<List<Line>> town = [];

  static List<Line> _lines(dynamic l) => [for (final e in l as List) (e[0] as String, e[1] as String)];

  static Future<void> load(AssetBundle bundle) async {
    try {
      final j = jsonDecode(await bundle.loadString('assets/game/game_data.json'));
      (j['boss'] as Map).forEach((k, v) {
        boss[k] = BossInfo(k, v['n'], v['k'], Color(int.parse('FF${(v['c'] as String).substring(1)}', radix: 16)),
            _lines(v['pre']), _lines(v['post']));
      });
      (j['story'] as Map).forEach((k, v) => story[k] = _lines(v));
      town
        ..clear()
        ..addAll([for (final t in j['town'] as List) _lines(t)]);
    } catch (_) {/* テストなどでデータがないときは会話なし */}
  }
}

/// 背景（夜空・勝利・ボス）
BoxDecoration _bg(String kind) => BoxDecoration(
      gradient: RadialGradient(
        center: const Alignment(0, -0.2),
        radius: 0.9,
        colors: [
          switch (kind) { 'win' => const Color(0xFF6B5A1A), 'boss' => const Color(0xFF5A1A2A), _ => const Color(0xFF3A3F8A) },
          C.deeper,
        ],
      ),
    );

Future<T?> _overlay<T>(BuildContext context, Widget Function(BuildContext ctx) builder) => Navigator.of(context, rootNavigator: true)
    .push<T>(PageRouteBuilder(
      opaque: false,
      barrierDismissible: false,
      transitionDuration: const Duration(milliseconds: 180),
      reverseTransitionDuration: const Duration(milliseconds: 150),
      pageBuilder: (ctx, _, _) => builder(ctx),
      transitionsBuilder: (_, a, _, child) => FadeTransition(opacity: a, child: child),
    ));

class _MsgBox extends StatelessWidget {
  final Widget child;
  const _MsgBox({required this.child});
  @override
  Widget build(BuildContext context) => Positioned(
        left: 16,
        right: 16,
        bottom: MediaQuery.paddingOf(context).bottom + 36,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
              decoration: BoxDecoration(color: C.panel, border: Border.all(color: C.line, width: 3), borderRadius: BorderRadius.circular(6)),
              child: DefaultTextStyle(style: px(16).copyWith(height: 1.7), child: child),
            ),
          ),
        ),
      );
}

Widget faceOf(String who, GameState g) {
  if (who == 'シン') return ShinSprite(g.shinStage == 0 ? 1 : g.shinStage, scale: 3.4);
  if (who.startsWith('B:')) return BossSprite(who.substring(2), scale: 4.4);
  return ResidentSprite(who, scale: 7);
}

String nameOf(String who) => who.startsWith('B:') ? (GameData.boss[who.substring(2)]?.name ?? '') : who;

/// 会話（タップで次へ）
Future<void> showTalk(BuildContext context, GameState g, List<Line> lines) async {
  if (lines.isEmpty) return;
  await _overlay(context, (ctx) => _Talk(g, lines));
}

class _Talk extends StatefulWidget {
  final GameState g;
  final List<Line> lines;
  const _Talk(this.g, this.lines);
  @override
  State<_Talk> createState() => _TalkState();
}

class _TalkState extends State<_Talk> {
  int i = 0;
  @override
  Widget build(BuildContext context) {
    final (who, text) = widget.lines[i];
    final boss = who.startsWith('B:');
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Haptics.light();
        if (i + 1 >= widget.lines.length) {
          Navigator.of(context).pop();
        } else {
          setState(() => i++);
        }
      },
      child: Material(
        type: MaterialType.transparency,
        child: Stack(children: [
          Positioned.fill(child: DecoratedBox(decoration: _bg(boss ? 'boss' : ''))),
          Align(alignment: const Alignment(0, -0.35), child: _Pop(key: ValueKey(who), child: faceOf(who, widget.g))),
          _MsgBox(
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
              Text(nameOf(who), style: px(13, color: boss ? C.hp : C.mp)),
              Text(text),
              Align(
                alignment: Alignment.centerRight,
                child: Text('▼ タップで次へ（${i + 1}/${widget.lines.length}）', style: px(11, color: C.muted)),
              ),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _Pop extends StatelessWidget {
  final Widget child;
  const _Pop({super.key, required this.child});
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.6, end: 1),
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutBack,
        builder: (_, v, c) => Transform.scale(scale: v, child: c),
        child: child,
      );
}

/// 短い演出（指定の時間で自動で閉じる・タップでスキップ）
Future<void> showMovie(BuildContext context, {required String bg, required Widget child, Widget? message, int ms = 2400}) {
  return _overlay(context, (ctx) => _Movie(bg: bg, ms: ms, message: message, child: child));
}

class _Movie extends StatefulWidget {
  final String bg;
  final int ms;
  final Widget child;
  final Widget? message;
  const _Movie({required this.bg, required this.ms, required this.child, this.message});
  @override
  State<_Movie> createState() => _MovieState();
}

class _MovieState extends State<_Movie> {
  Timer? t;
  bool closed = false;
  @override
  void initState() {
    super.initState();
    t = Timer(Duration(milliseconds: widget.ms), _close);
  }

  void _close() {
    if (closed || !mounted) return;
    closed = true;
    t?.cancel();
    Navigator.of(context).pop();
  }

  @override
  void dispose() {
    t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: _close,
        child: Material(
          type: MaterialType.transparency,
          child: Stack(children: [
            Positioned.fill(child: DecoratedBox(decoration: _bg(widget.bg))),
            Align(alignment: const Alignment(0, -0.25), child: widget.child),
            if (widget.message != null) _MsgBox(child: widget.message!),
            Positioned(
              top: MediaQuery.paddingOf(context).top + 12,
              right: 16,
              child: Text('タップでスキップ', style: px(12, color: C.muted)),
            ),
          ]),
        ),
      );
}

/// 右から飛びこんでくる
class _Enter extends StatelessWidget {
  final Widget child;
  const _Enter({required this.child});
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 1, end: 0),
        duration: const Duration(milliseconds: 600),
        curve: Curves.elasticOut,
        builder: (_, v, c) => Transform.translate(offset: Offset(v * 400, 0), child: c),
        child: child,
      );
}

/// 上下にはねる
class Jump extends StatefulWidget {
  final Widget child;
  final Duration delay;
  const Jump({super.key, required this.child, this.delay = Duration.zero});
  @override
  State<Jump> createState() => _JumpState();
}

class _JumpState extends State<Jump> with SingleTickerProviderStateMixin {
  late final AnimationController c = AnimationController(vsync: this, duration: const Duration(milliseconds: 600));
  @override
  void initState() {
    super.initState();
    Future.delayed(widget.delay, () {
      if (mounted) c.repeat(reverse: true);
    });
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: c,
        builder: (_, child) => Transform.translate(offset: Offset(0, -20 * Curves.easeOut.transform(c.value)), child: child),
        child: widget.child,
      );
}

Future<void> introMovie(BuildContext context, String name, Widget monster) => showMovie(
      context,
      bg: '',
      child: _Enter(child: monster),
      message: Text.rich(TextSpan(children: [
        TextSpan(text: name, style: px(16, color: C.gold)),
        const TextSpan(text: ' があらわれた！'),
      ])),
    );

Future<void> winMovie(BuildContext context, GameState g, String name, String reward) => showMovie(
      context,
      bg: 'win',
      ms: 2600,
      child: Row(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.end, children: [
        Jump(child: HeroSprite(heroTiers(g), scale: 5)),
        const SizedBox(width: 18),
        Jump(delay: const Duration(milliseconds: 150), child: ShinSprite(g.shinStage, scale: 3)),
      ]),
      message: Text.rich(TextSpan(children: [
        TextSpan(text: name, style: px(16, color: C.gold)),
        const TextSpan(text: ' をたおした！\n'),
        TextSpan(text: reward, style: px(14, color: C.gold)),
      ])),
    );

/// ボス戦の前：WARNING → 会話 → 登場
Future<void> bossIntro(BuildContext context, GameState g, String id) async {
  final b = GameData.boss[id];
  Haptics.big();
  await showMovie(context, bg: 'boss', ms: 1800, child: const _Warning());
  if (!context.mounted) return;
  if (b != null) await showTalk(context, g, b.pre);
  if (!context.mounted) return;
  await showMovie(
    context,
    bg: 'boss',
    ms: 2200,
    child: _Enter(child: BossSprite(id, scale: 5)),
    message: Text.rich(TextSpan(children: [
      TextSpan(text: b?.name ?? bossNames[id] ?? 'ボス', style: px(16, color: C.hp)),
      const TextSpan(text: ' があらわれた！\n'),
      TextSpan(text: '10問中8問正解で勝利', style: px(12, color: C.muted)),
    ])),
  );
}

/// ボスに勝ったあと：VICTORY → 会話
Future<void> bossOutro(BuildContext context, GameState g, String id) async {
  Haptics.big();
  await showMovie(
    context,
    bg: 'win',
    ms: 2000,
    child: Stack(alignment: Alignment.center, children: [
      const SizedBox(width: 320, height: 200, child: ParticleBurst(colors: [C.gold, Colors.white, C.mp], count: 70, speed: 6)),
      Text('VICTORY!', style: px(42, color: C.gold).copyWith(shadows: const [Shadow(color: C.gold, blurRadius: 18)])),
    ]),
  );
  if (!context.mounted) return;
  final b = GameData.boss[id];
  if (b != null) await showTalk(context, g, b.post);
}

class _Warning extends StatefulWidget {
  const _Warning();
  @override
  State<_Warning> createState() => _WarningState();
}

class _WarningState extends State<_Warning> with SingleTickerProviderStateMixin {
  late final AnimationController c = AnimationController(vsync: this, duration: const Duration(milliseconds: 400))..repeat();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: c,
        builder: (_, _) => Opacity(
          opacity: c.value < 0.5 ? 1 : 0.2,
          child: Text('⚠ WARNING ⚠', style: px(36, color: C.hp).copyWith(shadows: const [Shadow(color: C.hp, blurRadius: 16)])),
        ),
      );
}

/// 主人公の装備の段階
Map<String, int> heroTiers(GameState g) => {for (final id in exam1Ids) id: g.tierFor(id)};

/// 章の物語（まだ見ていなければ1回だけ流す）
Future<void> playStoryOnce(BuildContext context, GameState g, String key) async {
  if (g.storySeen.contains(key)) return;
  g.markStory(key);
  await showTalk(context, g, GameData.story[key] ?? const []);
}

// ======================= 1次試験の免除の選択 =======================
Future<void> showExemptPicker(BuildContext context, GameState g, {bool fromSettings = false}) =>
    _overlay(context, (ctx) => _ExemptPicker(g, fromSettings));

class _ExemptPicker extends StatefulWidget {
  final GameState g;
  final bool fromSettings;
  const _ExemptPicker(this.g, this.fromSettings);
  @override
  State<_ExemptPicker> createState() => _ExemptPickerState();
}

class _ExemptPickerState extends State<_ExemptPicker> {
  // 初回で「2次試験のみ」を選んだ人は、1次をすべて免除にした状態から始める
  late final Set<String> sel = !widget.fromSettings && !widget.g.exemptAsked && widget.g.exempt.isEmpty && widget.g.target == 1
      ? {...exam1Ids}
      : {...widget.g.exempt};
  late final Set<String> before = {...widget.g.exempt};

  @override
  Widget build(BuildContext context) {
    final all1 = exam1Ids.every(sel.contains);
    final back = before.where((k) => !sel.contains(k)).toList();
    Widget opt(String label, bool on, VoidCallback tap) => Padding(
          padding: const EdgeInsets.only(top: 8),
          child: Material(
            color: on ? const Color(0xFF3A4A6A) : C.panel2,
            shape: RoundedRectangleBorder(
                side: BorderSide(color: on ? const Color(0xFFEAF6FF) : C.line, width: 2), borderRadius: BorderRadius.circular(6)),
            child: InkWell(
              borderRadius: BorderRadius.circular(6),
              onTap: () {
                Haptics.light();
                setState(tap);
              },
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
                decoration: on
                    ? BoxDecoration(boxShadow: [BoxShadow(color: const Color(0xFFEAF6FF).withValues(alpha: 0.3), blurRadius: 8)])
                    : null,
                child: Row(children: [
                  Icon(on ? Icons.check_box : Icons.check_box_outline_blank, size: 18, color: on ? const Color(0xFFEAF6FF) : C.muted),
                  const SizedBox(width: 6),
                  Expanded(child: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold))),
                ]),
              ),
            ),
          ),
        );
    return Material(
      type: MaterialType.transparency,
      child: Stack(children: [
        Positioned.fill(child: DecoratedBox(decoration: _bg(''))),
        SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: RpgWindow(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      ShinSprite(widget.g.shinStage == 0 ? 1 : widget.g.shinStage, scale: 1.6),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                          Text('シン', style: px(13, color: C.mp)),
                          Text(widget.fromSettings ? '免除の科目を変えるんだね。' : 'ところで、1次試験で免除されている科目はある？',
                              style: const TextStyle(fontSize: 14)),
                          const SizedBox(height: 4),
                          const Note('免除した科目は「達成済み」になって、単語帳や出題から外れるよ。あとから設定で変えられるからね。'),
                        ]),
                      ),
                    ]),
                    opt('免除はない', sel.isEmpty, sel.clear),
                    // 2列（長い科目名は折り返して全部見せる）
                    for (var i = 0; i < exam1Ids.length; i += 2)
                      IntrinsicHeight(
                        child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                          for (final id in exam1Ids.skip(i).take(2)) ...[
                            if (id != exam1Ids[i]) const SizedBox(width: 6),
                            Expanded(
                                child: opt(subjectById(id).name, sel.contains(id),
                                    () => sel.contains(id) ? sel.remove(id) : sel.add(id))),
                          ],
                          if (i + 1 >= exam1Ids.length) const Expanded(child: SizedBox()),
                        ]),
                      ),
                    opt('1次は合格済み（2次だけ受ける）', all1, () => all1 ? sel.clear() : sel.addAll(exam1Ids)),
                    if (back.isNotEmpty)
                      Container(
                        margin: const EdgeInsets.only(top: 10),
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(color: const Color(0xFF3A2A1A), borderRadius: BorderRadius.circular(6)),
                        child: Text(
                          '免除をやめる科目：${back.map((k) => subjectById(k).name).join('・')}\nこれまでの解答の記録から、習熟度を計算し直します（記録がなければ0%から）。',
                          style: const TextStyle(fontSize: 12, color: Color(0xFFFFD9A8), height: 1.5),
                        ),
                      ),
                    const SizedBox(height: 12),
                    GoldButton(widget.fromSettings ? 'この内容で変更する' : 'これで決定', onPressed: () async {
                      if (back.isNotEmpty) {
                        final ok = await showDialog<bool>(
                          context: context,
                          builder: (ctx) => AlertDialog(
                            backgroundColor: C.panel,
                            title: Text('免除をやめますか？', style: px(16)),
                            content: Text('${back.map((k) => subjectById(k).name).join('・')}の免除をやめます。習熟度は、これまでの実際の解答の記録で計算し直します。'),
                            actions: [
                              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('やめる')),
                              TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('変更する')),
                            ],
                          ),
                        );
                        if (ok != true) return;
                      }
                      widget.g.setExempt(sel);
                      if (context.mounted) Navigator.of(context).pop();
                    }),
                  ]),
                ),
              ),
            ),
          ),
        ),
      ]),
    );
  }
}
