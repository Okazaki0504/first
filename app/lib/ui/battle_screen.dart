import 'dart:math';

import 'package:flutter/material.dart';

import '../logic/game_rules.dart';
import '../models/question.dart';
import '../models/subjects.dart';
import '../state/game_state.dart';
import 'fx.dart';
import 'pixel.dart';
import 'story.dart';
import 'tutorial.dart';
import 'theme.dart';
import 'widgets.dart';

enum BattleMode { normal, tower, boss, list }

/// 出題の順番を管理する
class BattleSession {
  final BattleMode mode;
  final String? subject; // normal: null なら全科目。boss: 科目ID か '_gate'・'_castle'
  final String? topic; // normal: 論点をしぼる
  final GameState g;
  final Random rnd;
  final List<String> _queue = [];
  int asked = 0, correct = 0;

  BattleSession(this.g, this.mode, {this.subject, this.topic, List<String>? ids, Random? rnd}) : rnd = rnd ?? Random() {
    if (mode == BattleMode.tower) {
      _queue.addAll(g.dueReviews.map((r) => r.qid));
    } else if (mode == BattleMode.list) {
      _queue.addAll(ids ?? const []);
    } else if (mode == BattleMode.boss) {
      final src = switch (subject) {
        '_gate' => [for (final id in exam1Ids) if (!g.isExempt(id)) ...g.bank.of(id)],
        '_castle' => [for (final s in g.activeSubjects) ...g.bank.of(s.id)],
        _ => g.bank.of(subject!),
      };
      final list = src.map((q) => q.id).toList()..shuffle(this.rnd);
      _queue.addAll(list.take(bossQuestions));
    }
  }

  int get total => mode == BattleMode.normal ? 0 : _queue.length + asked;
  bool get finished => mode != BattleMode.normal && _queue.isEmpty;

  List<Question> get _pool {
    final base = subject != null ? g.bank.of(subject!) : [for (final s in g.activeSubjects) ...g.bank.of(s.id)];
    return topic == null ? base : base.where((q) => q.topic == topic).toList();
  }

  // 通常バトルの出題順（山札）。まだ習熟していない問題を先に、それぞれランダムな順で出す
  final List<String> _deck = [];
  String? _lastId;

  void _refill() {
    final ids = _pool.map((q) => q.id).toList()..shuffle(rnd);
    final todo = ids.where((id) => !g.mastered(id)).toList(), done = ids.where((id) => g.mastered(id)).toList();
    final add = [...todo, ...done].where((id) => !_deck.contains(id)).toList();
    _deck.insertAll(0, add); // 間違えて後ろに回した問題より前に入れる
  }

  /// 答えた結果を出題順に反映する。間違えた問題は山札のいちばん後ろへ回す（連続では出さない）
  void result(String id, bool correct) {
    if (correct) return;
    _deck.remove(id);
    if (mode == BattleMode.normal) _deck.add(id);
  }

  /// 次の問題（4択は選択肢をシャッフル）。出せる問題がなければ null
  Question? next() {
    Question? q;
    if (mode == BattleMode.normal) {
      final pool = _pool;
      if (pool.isEmpty) return null;
      // 山札が空、または直前と同じ問題しか残っていなければ補充する
      if (_deck.every((id) => id == _lastId)) _refill();
      var i = _deck.indexWhere((id) => id != _lastId);
      if (i < 0) i = 0; // 問題が1問しかない論点
      q = g.bank.byId[_deck.removeAt(i)];
      if (q == null) return next();
    } else {
      if (_queue.isEmpty) return null;
      // 直前と同じ問題が先頭なら、ほかの問題と入れ替える
      if (_queue.length > 1 && _queue.first == _lastId) _queue.add(_queue.removeAt(0));
      q = g.bank.byId[_queue.removeAt(0)];
      if (q == null) return next();
    }
    _lastId = q.id;
    asked++;
    return q.shuffled(rnd);
  }
}

class BattleView extends StatefulWidget {
  final GameState g;
  final BattleMode mode;
  final String? subject;
  final String? topic;
  final List<String>? ids; // list：解き直す問題
  final bool standalone; // 別画面として開いたとき（戻るボタンを出す）
  const BattleView({super.key, required this.g, this.mode = BattleMode.normal, this.subject, this.topic, this.ids, this.standalone = true});

  @override
  State<BattleView> createState() => _BattleViewState();
}

class _BattleViewState extends State<BattleView> with TickerProviderStateMixin {
  late BattleSession session;
  Question? q;
  int? picked;
  int monsterHp = 100;
  bool busy = false; // 撃破演出の間はボタンを押せない
  bool hintOpen = false, hintUsed = false;
  int fxId = 0; // 演出を再生するたびに増やす（新しいキーで作り直す）
  bool lastCrit = false;
  int lastDamage = 0;
  late final AnimationController hit = AnimationController(vsync: this, duration: const Duration(milliseconds: 400));
  late final AnimationController shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 350));
  late final AnimationController dying = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
  NavigatorState? _nav;

  bool get _boss => widget.mode == BattleMode.boss;
  String? get _bossId => _boss ? widget.subject : null;

  @override
  void initState() {
    super.initState();
    _start();
    if (widget.standalone) widget.g.battleEnter();
    if (q != null && (widget.mode == BattleMode.normal || _boss)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        if (_boss && bossNames.containsKey(_bossId)) {
          bossIntro(context, widget.g, _bossId!);
        } else if (_boss) {
          Haptics.big();
          showBossWarning(context);
        } else {
          introMovie(context, _monsterName, _monsterSprite(10));
        }
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _nav = Navigator.maybeOf(context);
  }

  void _start() {
    session = BattleSession(widget.g, widget.mode, subject: widget.subject, topic: widget.topic, ids: widget.ids);
    monsterHp = 100;
    picked = null;
    q = session.next();
  }

  @override
  void dispose() {
    // チュートリアルのバトル中に戻ったときは、「拠点へもどる」案内に進める（吹き出しが残らないように）
    if (Tutorial.step.value == TutStep.hint || Tutorial.step.value == TutStep.answer) {
      final st = Tutorial.step;
      WidgetsBinding.instance.addPostFrameCallback((_) => st.value = TutStep.tabHome);
    }
    // バトルを閉じたら、学習時間を記録する
    if (widget.standalone) {
      final r = widget.g.flushBattleStudy();
      final nav = _nav;
      if (nav != null && nav.mounted) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (nav.mounted) showReward(nav.context, r, widget.g);
        });
      }
    }
    hit.dispose();
    shake.dispose();
    dying.dispose();
    super.dispose();
  }

  String get _subjectForLook => _boss ? (widget.subject!.startsWith('_') ? 'fin' : widget.subject!) : (widget.subject ?? q?.subject ?? 'fin');

  String get _monsterName {
    if (_boss) {
      return switch (widget.subject) { '_gate' => '1次試験の門番', '_castle' => '霧の大魔王', _ => bossNames[widget.subject] ?? 'ボス' };
    }
    if (widget.mode == BattleMode.tower) return '復習の塔の番兵';
    if (widget.mode == BattleMode.list) return 'やり直しの影';
    if (widget.topic != null) return '「${widget.topic}」の魔物';
    return subjectById(_subjectForLook).monster;
  }

  Widget _monsterSprite(double scale) {
    if (_boss) {
      if (bossNames.containsKey(widget.subject)) return BossSprite(widget.subject!, scale: scale * 0.42);
      return MonsterSprite(widget.subject == '_castle' ? const Color(0xFF8A2A4A) : const Color(0xFFB9BFCC), kind: 'ghost', scale: scale * 1.4);
    }
    final topics = widget.g.bank.topicsOf(_subjectForLook);
    final i = widget.topic == null ? 0 : max(0, topics.indexOf(widget.topic!));
    final color = widget.topic == null ? subjectById(_subjectForLook).color : monColors[i % monColors.length];
    final kind = widget.mode == BattleMode.tower ? 'ghost' : widget.mode == BattleMode.list ? 'bat' : monKinds[i % 3];
    return MonsterSprite(color, kind: kind, scale: scale);
  }

  void _answer(int i) {
    if (picked != null || q == null || busy) return;
    final g = widget.g;
    final ok = i == q!.answer;
    Tutorial.advance(TutStep.hint);
    Tutorial.advance(TutStep.answer);
    g.battleTick(q!.subject);
    final r = g.answer(q!, ok, fromTower: widget.mode == BattleMode.tower, hint: hintUsed);
    session.result(q!.id, ok);
    setState(() {
      picked = i;
      hintOpen = false;
      if (ok) {
        session.correct++;
        lastCrit = !hintUsed && g.winStreak >= 3; // 3問連続正解から会心の一撃（ヒントを使うと出ない）
        lastDamage = lastCrit ? 50 : 25;
        if (widget.mode == BattleMode.normal) monsterHp = max(0, monsterHp - lastDamage);
        fxId++;
      }
    });
    if (ok) {
      lastCrit ? Haptics.big() : Haptics.success();
      hit.forward(from: 0);
      shake.forward(from: 0);
      if (lastCrit) showFxOverlay(context, const FlashFx(), const Duration(milliseconds: 300));
    } else {
      Haptics.wrong();
    }
    showReward(context, r, g);
  }

  Future<void> _next() async {
    final g = widget.g;
    if (busy) return;
    if (widget.mode == BattleMode.normal && monsterHp <= 0) {
      // 撃破：点滅して砕け散る → 勝利の演出
      setState(() => busy = true);
      Haptics.big();
      dying.forward(from: 0);
      await Future.delayed(const Duration(milliseconds: 900));
      if (!mounted) return;
      final r = g.monsterDefeated(_subjectForLook);
      await winMovie(context, g, _monsterName, 'GOLD +40');
      if (!mounted) return;
      showReward(context, r, g);
      dying.reset();
      monsterHp = 100;
      busy = false;
    }
    if (session.finished) {
      final nav = Navigator.of(context);
      if (_boss) {
        final id = widget.subject!;
        final wasCleared = g.bossCleared.contains(id);
        final r = g.bossFinished(id, session.correct);
        if (g.bossCleared.contains(id)) {
          setState(() => busy = true);
          if (bossNames.containsKey(id)) {
            await bossOutro(context, g, id);
          } else {
            Haptics.big();
            showVictory(context, id == '_gate' ? '1次試験の門を突破！' : '合格の城を制覇！');
            await Future.delayed(const Duration(milliseconds: 2300));
          }
          if (!mounted) return;
          if (!wasCleared && id == '_gate') await playStoryOnce(context, g, 'ch2');
          if (!mounted) return;
        }
        nav.pop();
        if (nav.mounted) showReward(nav.context, r, g);
        return;
      }
      nav.pop();
      return;
    }
    setState(() {
      picked = null;
      hintUsed = false;
      hintOpen = false;
      q = session.next();
    });
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final boss = _boss;
    final tower = widget.mode == BattleMode.tower;
    final list = widget.mode == BattleMode.list;
    if (q == null) {
      return _wrap(RpgWindow(
        child: Column(children: [
          Text(tower ? '今日の復習はすべて終わった！' : list ? '解き直す問題はありません' : 'この論点の問題は準備中です', style: px(15)),
          const SizedBox(height: 12),
          if (widget.standalone) GoldButton('もどる', onPressed: () => Navigator.of(context).pop()),
        ]),
      ));
    }
    final question = q!;
    final name = boss ? 'BOSS $_monsterName' : _monsterName;
    final counted = tower || list;
    final hpValue = boss
        ? max(0.0, 1 - session.correct / bossWinCorrect)
        : counted
            ? 1 - (session.asked - 1) / max(1, session.total)
            : monsterHp / 100;
    final hpLabel = boss
        ? '${session.asked}/$bossQuestions問　正解${session.correct}（$bossWinCorrectで撃破）'
        : counted
            ? '${session.asked}/${session.total}問'
            : 'HP $monsterHp';
    final hint = question.hint.isNotEmpty ? question.hint : '論点は「${question.topic}」。キーワードを思い出してみて！';

    return _wrap(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      AnimatedBuilder(
        animation: shake,
        builder: (_, child) {
          final t = shake.value;
          final dx = (t == 0 || t == 1) ? 0.0 : sin(t * pi * 6) * 6 * (1 - t);
          return Transform.translate(offset: Offset(dx, -dx / 2), child: child);
        },
        child: Container(
          height: boss ? 220 : 180,
          decoration: BoxDecoration(
            border: Border.all(color: C.line, width: 3),
            borderRadius: BorderRadius.circular(6),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              stops: const [0.6, 0.6],
              colors: boss ? const [Color(0xFF4A1F3A), Color(0xFF2A1A2A)] : const [Color(0xFF2B2F6B), Color(0xFF3A3A55)],
            ),
          ),
          child: Stack(children: [
            Positioned(
              left: 10,
              right: 10,
              top: 8,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Row(children: [Expanded(child: Text(name, style: px(13))), Text(hpLabel, style: const TextStyle(fontSize: 10))]),
                const SizedBox(height: 3),
                Bar(value: hpValue, color: C.hp),
              ]),
            ),
            Align(
              alignment: const Alignment(0, 0.45),
              child: AnimatedBuilder(
                animation: Listenable.merge([hit, dying]),
                builder: (_, child) {
                  final d = dying.value;
                  var opacity = 1.0, scale = 1.0, angle = 0.0;
                  if (d > 0) {
                    if (d < 0.5) {
                      opacity = ((d * 10).floor() % 2 == 0) ? 1.0 : 0.2;
                    } else if (d < 0.7) {
                      scale = 1 + (d - 0.5) / 0.2 * 0.15;
                    } else {
                      final k = (d - 0.7) / 0.3;
                      scale = 1.15 - k * 0.95;
                      opacity = 1 - k;
                      angle = k * 0.45;
                    }
                  }
                  return Opacity(
                    opacity: opacity.clamp(0, 1),
                    child: Transform.translate(
                      offset: Offset(sin(hit.value * pi * 4) * 8, 0),
                      child: Transform.rotate(angle: angle, child: Transform.scale(scale: scale, child: child)),
                    ),
                  );
                },
                child: _monsterSprite(boss ? 8 : 8),
              ),
            ),
            // 相棒のシン（左下）
            Positioned(left: 6, bottom: 4, child: ShinSprite(g.shinStage, scale: 1.1)),
            if (picked != null && picked == question.answer) ...[
              Positioned.fill(child: SlashFx(key: ValueKey('slash$fxId'))),
              Positioned.fill(
                child: ParticleBurst(
                  key: ValueKey('spark$fxId'),
                  colors: lastCrit ? const [C.gold, Colors.white, Color(0xFFFF9F6B)] : const [Colors.white, C.gold],
                  count: lastCrit ? 50 : 24,
                  duration: const Duration(milliseconds: 800),
                ),
              ),
              Positioned.fill(
                child: DamagePop(
                  key: ValueKey('dmg$fxId'),
                  text: lastCrit ? '会心の一撃！ -$lastDamage' : '-$lastDamage',
                  crit: lastCrit,
                ),
              ),
              if (g.winStreak >= 2)
                Positioned(
                  right: 10,
                  bottom: 8,
                  child: Text('${g.winStreak} COMBO!',
                      style: px(16, color: C.gold).copyWith(shadows: const [Shadow(color: Colors.black, offset: Offset(2, 2))])),
                ),
            ],
            if (busy && dying.value > 0)
              Positioned.fill(
                child: ParticleBurst(
                  key: ValueKey('defeat$fxId'),
                  colors: const [C.ok, Colors.white, C.mp, C.gold],
                  count: 70,
                  speed: 6,
                  duration: const Duration(milliseconds: 1100),
                ),
              ),
          ]),
        ),
      ),
      const SizedBox(height: 16),
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Note('${subjectById(question.subject).short}・${question.topic}　連続正解 ${g.winStreak}${g.mastered(question.id) ? '　★習熟済み' : ''}')),
            Text('⏱ 自動記録中', style: px(11, color: C.ok)),
          ]),
          const SizedBox(height: 4),
          Text(question.text, style: px(14).copyWith(height: 1.7)),
          const SizedBox(height: 10),
          if (question.isTrueFalse)
            Row(children: [
              for (var i = 0; i < 2; i++) ...[
                if (i > 0) const SizedBox(width: 8),
                Expanded(child: _choice(i, question.choices[i], big: true)),
              ]
            ])
          else
            for (var i = 0; i < question.choices.length; i++)
              Padding(padding: const EdgeInsets.only(bottom: 8), child: _choice(i, '${'ABCD'[i]}．${question.choices[i]}')),
          if (picked == null) ...[
            if (hintOpen)
              Container(
                margin: const EdgeInsets.only(top: 2, bottom: 8),
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: C.deep, border: Border.all(color: C.mp, width: 2), borderRadius: BorderRadius.circular(8)),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  ShinSprite(g.shinStage == 0 ? 1 : g.shinStage, scale: 0.9),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      Text('シン', style: px(12, color: C.mp)),
                      Text(hint, style: const TextStyle(fontSize: 13, height: 1.5)),
                    ]),
                  ),
                ]),
              ),
            Align(
              alignment: Alignment.centerRight,
              child: TutTarget(
                step: TutStep.hint,
                child: TextButton.icon(
                key: const ValueKey('hintBtn'),
                onPressed: hintUsed
                    ? null
                    : () {
                        Haptics.light();
                        Tutorial.advance(TutStep.hint);
                        setState(() {
                          hintUsed = true;
                          hintOpen = true;
                        });
                      },
                icon: const Icon(Icons.lightbulb_outline, size: 18, color: C.mp),
                label: Text(hintUsed ? 'ヒントを使用中（EXP−5・習熟に数えない）' : 'ヒント', style: px(12, color: C.mp)),
              ),
              ),
            ),
          ],
          if (picked != null) ...[
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.only(left: 8),
              decoration: const BoxDecoration(border: Border(left: BorderSide(color: C.gold, width: 3))),
              child: Text('${picked == question.answer ? (lastCrit ? '会心の一撃！' : '正解！') : 'ダメージを受けた…'}　${question.explanation}',
                  style: const TextStyle(fontSize: 12, color: C.muted, height: 1.6)),
            ),
            const SizedBox(height: 12),
            GoldButton(
              session.finished
                  ? (boss ? 'ボス戦の結果を見る' : tower ? '塔をおりる' : '終わる')
                  : (widget.mode == BattleMode.normal && monsterHp <= 0 ? 'とどめをさす' : 'つぎの問題へ'),
              onPressed: busy ? null : _next,
            ),
          ],
        ]),
      ),
      const SizedBox(height: 10),
      Note(boss
          ? 'ボス戦：ランダム$bossQuestions問。$bossWinCorrect問正解で撃破。'
          : tower
              ? '間違えた問題は1→3→7→14日後に再出題。3回連続正解で卒業。'
              : '習熟＝ヒントなしで、日を変えて2回正解。3問連続正解で会心の一撃。バトル中の時間は学習時間に自動で記録（1問あたり最大3分）。'),
    ]));
  }

  Widget _choice(int i, String label, {bool big = false}) {
    final q = this.q!;
    Color border = C.edge, bg = C.deep;
    if (picked != null) {
      if (i == q.answer) {
        border = C.ok;
        bg = const Color(0xFF173A2A);
      } else if (i == picked) {
        border = C.hp;
        bg = const Color(0xFF3A1A24);
      }
    }
    return Material(
      color: bg,
      shape: RoundedRectangleBorder(side: BorderSide(color: border, width: 2), borderRadius: BorderRadius.circular(4)),
      child: InkWell(
        onTap: picked == null ? () => _answer(i) : null,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 12, vertical: big ? 6 : 10),
          child: Text(label,
              textAlign: big ? TextAlign.center : TextAlign.start,
              style: big ? px(28) : const TextStyle(fontSize: 13, height: 1.45)),
        ),
      ),
    );
  }

  Widget _wrap(Widget child) {
    if (!widget.standalone) return child;
    final title = switch (widget.mode) {
      BattleMode.boss => 'ボス戦',
      BattleMode.tower => '復習の塔',
      BattleMode.list => '解き直し',
      BattleMode.normal => widget.topic ?? 'バトル',
    };
    return Scaffold(
      appBar: AppBar(backgroundColor: C.deeper, title: Text(title, style: px(16))),
      body: SafeArea(
        child: ListView(padding: const EdgeInsets.all(16), children: [
          Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 430), child: child)),
        ]),
      ),
    );
  }
}

/// バトル画面を開く
void openBattle(BuildContext context, GameState g, BattleMode mode, {String? subject, String? topic, List<String>? ids}) {
  Navigator.of(context).push(MaterialPageRoute(
    builder: (_) => ListenableBuilder(
      listenable: g,
      builder: (_, _) => BattleView(g: g, mode: mode, subject: subject, topic: topic, ids: ids),
    ),
  ));
}
