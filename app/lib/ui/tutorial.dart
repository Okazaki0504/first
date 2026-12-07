// 体験型チュートリアル：シンが「次にタップする場所」を光らせて案内する
import 'dart:math';

import 'package:flutter/material.dart';

import '../state/game_state.dart';
import 'pixel.dart';
import 'theme.dart';

enum TutStep { intro, tabAdventure, pickSubject, pickTopic, hint, answer, tabHome, done }

const _texts = {
  TutStep.intro: 'ようこそ！ ぼくはシン。いっしょに最初のバトルをやってみよう！',
  TutStep.tabAdventure: 'まずは下の「冒険」をタップしてね。',
  TutStep.pickSubject: '光っている場所をタップ！ 1次の大陸のダンジョンだよ。',
  TutStep.pickTopic: '論点を選ぶとバトル開始！ 光っている論点をタップしてね。',
  TutStep.hint: 'わからないときは「ヒント」。ぼくがキーワードを教えるよ（そのかわり、その問題は習熟に数えないよ）。',
  TutStep.answer: '答えを選んでみよう！',
  TutStep.tabHome: 'おつかれさま！ 左上の←でもどって、下の「拠点」をタップしてね。装備や街の成長を見られるよ。',
  TutStep.done: 'これで準備はばっちり。毎日少しずつ、いっしょに進もう！',
};

class Tutorial {
  static final ValueNotifier<TutStep?> step = ValueNotifier(null);
  static GameState? _g;

  static void start(GameState g) {
    _g = g;
    step.value = TutStep.intro;
  }

  /// 指定の段階にいるときだけ次へ進む
  static void advance(TutStep from) {
    if (step.value != from) return;
    step.value = TutStep.values[from.index + 1];
  }

  static void finish() {
    step.value = null;
    _g?.finishTutorial();
  }
}

/// 案内の吹き出し（すべての画面の上に表示）
class TutorialBubble extends StatelessWidget {
  final GameState g;
  const TutorialBubble(this.g, {super.key});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<TutStep?>(
      valueListenable: Tutorial.step,
      builder: (context, st, _) {
        if (st == null) return const SizedBox.shrink();
        final needsButton = st == TutStep.intro || st == TutStep.hint || st == TutStep.done;
        // 光らせる場所が下のほうにある段階は、吹き出しを上に出す
        final top = st == TutStep.tabAdventure || st == TutStep.tabHome || st == TutStep.pickSubject || st == TutStep.pickTopic;
        // バトル中（ヒント・回答）は、魔物と問題が隠れないよう下の空いた場所に出す
        final box = Material(
          color: Colors.transparent,
          child: Container(
            constraints: const BoxConstraints(maxWidth: 420),
            padding: const EdgeInsets.fromLTRB(10, 10, 12, 10),
            decoration: BoxDecoration(
              color: C.panel,
              border: Border.all(color: C.mp, width: 3),
              borderRadius: BorderRadius.circular(8),
              boxShadow: const [BoxShadow(color: Color(0xAA000000), blurRadius: 12)],
            ),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              ShinSprite(g.shinStage == 0 ? 1 : g.shinStage, scale: 1.2),
              const SizedBox(width: 8),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Text('シン', style: px(12, color: C.mp)),
                  Text(st == TutStep.pickSubject && g.allExam1Exempt ? '光っている場所をタップ！ 2次の大陸の塔だよ。' : _texts[st]!, style: const TextStyle(fontSize: 13.5, height: 1.5, color: C.ink, decoration: TextDecoration.none)),
                  const SizedBox(height: 4),
                  Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                    TextButton(
                      onPressed: Tutorial.finish,
                      child: Text('スキップ', style: px(12, color: C.muted)),
                    ),
                    if (needsButton)
                      FilledButton(
                        style: FilledButton.styleFrom(backgroundColor: C.gold, foregroundColor: C.night),
                        onPressed: () => st == TutStep.done ? Tutorial.finish() : Tutorial.advance(st),
                        child: Text(st == TutStep.done ? 'はじめる' : 'つぎへ', style: px(13, color: C.night)),
                      ),
                  ]),
                ]),
              ),
            ]),
          ),
        );
        final pad = MediaQuery.paddingOf(context);
        return Positioned(
          left: 12,
          right: 12,
          top: top ? pad.top + 60 : null,
          bottom: top ? null : pad.bottom + 84,
          child: Center(child: box),
        );
      },
    );
  }
}

/// 光る枠（チュートリアルの「ここをタップ」）
class TutGlow extends StatefulWidget {
  final bool circle;
  final Widget? child;
  const TutGlow({super.key, this.circle = false, this.child});
  @override
  State<TutGlow> createState() => _TutGlowState();
}

class _TutGlowState extends State<TutGlow> with SingleTickerProviderStateMixin {
  late final AnimationController c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200))..repeat();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: c,
        builder: (_, child) {
          final v = (sin(c.value * pi * 2) + 1) / 2;
          return Container(
            decoration: BoxDecoration(
              shape: widget.circle ? BoxShape.circle : BoxShape.rectangle,
              borderRadius: widget.circle ? null : BorderRadius.circular(8),
              border: Border.all(color: Color.lerp(C.gold, Colors.white, v)!, width: 3),
              boxShadow: [BoxShadow(color: C.gold.withValues(alpha: 0.3 + 0.4 * v), blurRadius: 10 + 8 * v)],
            ),
            child: child,
          );
        },
        child: widget.child,
      );
}

/// step のときだけ子を光らせる
class TutTarget extends StatelessWidget {
  final TutStep? step; // null なら光らせない
  final Widget child;
  final bool circle;
  const TutTarget({super.key, required this.step, required this.child, this.circle = false});
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<TutStep?>(
        valueListenable: Tutorial.step,
        builder: (_, st, c) => st != null && st == step ? TutGlow(circle: circle, child: c) : c!,
        child: child,
      );
}
