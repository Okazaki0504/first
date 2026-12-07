// 拠点タブ：主人公・シン・装備・街・クエスト・復習の塔
import 'package:flutter/material.dart';

import '../logic/game_rules.dart';
import '../logic/mastery.dart';
import '../models/subjects.dart';
import '../state/game_state.dart';
import 'battle_screen.dart';
import 'pixel.dart';
import 'story.dart';
import 'theme.dart';
import 'widgets.dart';

const _gap = SizedBox(height: 16);

/// 金バッジでつく飾り（シン・主人公）
const _shinDecos = {'st100': '伝説のスカーフ', 'h300': '賢者の首飾り', 'castle': '王者の角飾り', 'shin3': '炎の翼'};

class HomeTab extends StatelessWidget {
  final GameState g;
  const HomeTab(this.g, {super.key});

  String _shinLine() {
    if (g.todayCorrect == 0) return g.streak > 1 ? '連続${g.streak}日！ 今日も1問からいこう！' : '今日も1問からいこう！';
    if (g.todayCorrect < 5) return '今日は${g.todayCorrect}問正解！ その調子！';
    if (g.dueReviews.isNotEmpty) return '復習の塔に${g.dueReviews.length}問たまってるよ。いっしょにのぼろう！';
    return '今日は${g.todayCorrect}問も正解！ すごいよ！';
  }

  @override
  Widget build(BuildContext context) {
    final ti = g.titleIndex;
    final avg = g.avgPct;
    final next = ti < 19 ? titles20[ti + 1] : null;
    final toNext = ti < 18 ? (ti + 1) * 5 - avg : 100 - avg;
    final need = expToNext(g.lv);
    final due = g.dueReviews.length;
    final st = g.shinStage;
    final decos = _shinDecos.entries.where((e) => g.badges.contains(e.key)).map((e) => e.value).toList();
    final townTiers = [for (final id in exam2Ids) tierOf(g.pctOf(id))];
    final townTier = (townTiers.fold(0, (a, b) => a + b) / 4).floor().clamp(0, 5);

    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Container(
              padding: const EdgeInsets.fromLTRB(8, 6, 8, 4),
              decoration: BoxDecoration(
                border: Border.all(color: C.line, width: 2),
                borderRadius: BorderRadius.circular(4),
                gradient: const LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    stops: [0.75, 0.75],
                    colors: [Color(0xFF2B2F6B), Color(0xFF3D6B3A)]),
              ),
              child: HeroSprite(heroTiers(g), scale: 3.6, crown: g.badges.contains('all1')),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('受験者　Lv ${g.lv} / $maxLevel', style: px(15)),
                Text(g.title, style: px(14, color: C.gold)),
                Note('全科目の習熟 $avg%${next != null ? '　次の称号「$next」まで あと$toNext%' : ''}'),
                const SizedBox(height: 3),
                Bar(value: avg / 100, color: C.mp),
                const SizedBox(height: 6),
                Row(children: [
                  const Text('EXP ', style: TextStyle(fontSize: 10, color: C.muted)),
                  Expanded(child: Bar(value: g.lv >= maxLevel ? 1 : g.exp / need, color: C.gold, height: 6)),
                ]),
              ]),
            ),
          ]),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            Chip2('連続', '${g.streak} 日'),
            Chip2('GOLD', '${g.totalGold}'),
            if (g.target != 1 && !g.allExam1Exempt)
              Chip2('1次まで', '${daysUntil(g.exam1, g.now)} 日')
            else
              Chip2('2次まで', '${daysUntil(g.exam2, g.now)} 日'),
          ]),
        ]),
      ),
      _gap,
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            ShinSprite(st, scale: 2.2),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('シン（${shinStageNames[st]}）', style: px(14, color: C.mp)),
                Text(_shinLine(), style: const TextStyle(fontSize: 13, height: 1.5)),
                if (decos.isNotEmpty) Note('飾り：${decos.join('・')}'),
              ]),
            ),
          ]),
          const SizedBox(height: 4),
          const Note('シンは全科目の習熟度で育ちます：たまご → 幼竜（1%〜）→ 若竜（40%〜）→ 成竜（80%〜）'),
        ]),
      ),
      _gap,
      RpgWindow(
        title: '装備（1次の科目で進化）',
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (final id in exam1Ids)
            if (g.bank.has(id))
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(children: [
                  Container(
                    width: 16,
                    height: 16,
                    decoration: BoxDecoration(
                      color: tierColors[g.tierFor(id)],
                      border: Border.all(color: tierLights[g.tierFor(id)], width: 2),
                      borderRadius: BorderRadius.circular(2),
                      boxShadow: g.isExempt(id) ? const [BoxShadow(color: Color(0xFFEAF6FF), blurRadius: 6)] : null,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text.rich(TextSpan(children: [
                      TextSpan(text: slotNames[id], style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                      TextSpan(text: '　${subjectById(id).name}', style: const TextStyle(fontSize: 11, color: C.muted)),
                    ])),
                  ),
                  Text(
                    g.isExempt(id) ? '免除の証の${slotNames[id]}' : '${tierNames[g.tierFor(id)]}の${slotNames[id]}  ${g.pctOf(id)}%',
                    style: px(11.5, color: g.isExempt(id) ? const Color(0xFFEAF6FF) : C.gold),
                  ),
                ]),
              ),
          const SizedBox(height: 4),
          const Note('習熟度 0・20・40・60・80・100% で 木→銅→鉄→鋼→金→伝説 に進化。免除した科目は「免除の証」になります。'),
        ]),
      ),
      _gap,
      RpgWindow(
        title: '街（2次の事例で発展）',
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          TownScene(townTiers, decos: g.badges),
          const SizedBox(height: 8),
          Row(children: [
            for (final id in exam2Ids)
              Expanded(
                child: Column(children: [
                  Text(slotNames[id]!, style: px(13)),
                  Text(subjectById(id).short, style: const TextStyle(fontSize: 10, color: C.muted)),
                  Text(townStageNames[tierOf(g.pctOf(id))], style: px(11, color: C.gold)),
                ]),
              ),
          ]),
          const SizedBox(height: 8),
          GoldButton('街の人と話す', ghost: true, onPressed: () => showTalk(context, g, GameData.town.isEmpty ? const [] : GameData.town[townTier])),
        ]),
      ),
      _gap,
      RpgWindow(
        title: '本日のクエスト',
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (final q in g.quests) _QuestRow(q),
          const SizedBox(height: 6),
          Note(g.chestOpened ? '全クエスト達成！ 宝箱を開けた。' : '定番3つ＋日替わり1つ。毎朝更新、全達成でボーナス宝箱（GOLD+100）。'),
        ]),
      ),
      _gap,
      RpgWindow(
        title: '復習の塔',
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text.rich(TextSpan(children: [
            const TextSpan(text: '今日の復習：'),
            TextSpan(text: '$due問', style: px(15, color: due > 0 ? C.hp : C.ok)),
            TextSpan(text: '　（塔にいる問題 ${g.review.length}問）', style: const TextStyle(fontSize: 11, color: C.muted)),
          ])),
          const SizedBox(height: 8),
          GoldButton(due > 0 ? '塔にのぼる' : '今日の復習はなし', onPressed: due > 0 ? () => openBattle(context, g, BattleMode.tower) : null),
          const SizedBox(height: 6),
          const Note('間違えた問題は、忘れかけるタイミング（1→3→7→14日後）で自動出題。3回連続正解で卒業します。'),
        ]),
      ),
    ]);
  }
}

class _QuestRow extends StatelessWidget {
  final QuestView q;
  const _QuestRow(this.q);
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(children: [
          Container(
            width: 18,
            height: 18,
            decoration: BoxDecoration(
              color: q.done ? C.ok : null,
              border: Border.all(color: q.done ? C.ok : C.line, width: 2),
              borderRadius: BorderRadius.circular(2),
            ),
            child: q.done ? const Icon(Icons.check, size: 12, color: C.night) : null,
          ),
          const SizedBox(width: 8),
          if (q.daily) Padding(padding: const EdgeInsets.only(right: 4), child: Text('日替', style: px(12, color: C.mp))),
          Expanded(
            child: Text(q.label,
                style: TextStyle(
                  fontSize: 13,
                  color: q.done ? C.muted : C.ink,
                  decoration: q.done ? TextDecoration.lineThrough : null,
                )),
          ),
          Text(q.reward, style: px(11, color: C.gold)),
        ]),
      );
}
