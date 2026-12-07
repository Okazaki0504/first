// 単語帳タブ：間違えた問題（解き直す）と用語の図鑑（一覧・カード）
import 'package:flutter/material.dart';

import '../models/question.dart';
import '../models/subjects.dart';
import '../models/words.dart';
import '../state/game_state.dart';
import 'battle_screen.dart';
import 'theme.dart';
import 'widgets.dart';

class WordsTab extends StatefulWidget {
  final GameState g;
  const WordsTab(this.g, {super.key});
  @override
  State<WordsTab> createState() => _WordsTabState();
}

class _WordsTabState extends State<WordsTab> {
  int seg = 0; // 0:間違えた問題 1:用語の図鑑 2:カード
  @override
  Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Row(children: [
        for (final (i, l) in [(0, '間違えた問題'), (1, '用語の図鑑'), (2, 'カード')]) ...[
          if (i > 0) const SizedBox(width: 6),
          Expanded(child: Seg(l, seg == i, () => setState(() => seg = i))),
        ],
      ]),
      const SizedBox(height: 12),
      switch (seg) { 0 => _WrongList(widget.g), 1 => _WordDex(widget.g), _ => _Cards(widget.g) },
    ]);
  }
}

/// 切り替えボタン
class Seg extends StatelessWidget {
  final String label;
  final bool on;
  final VoidCallback tap;
  const Seg(this.label, this.on, this.tap, {super.key});
  @override
  Widget build(BuildContext context) => Material(
        color: on ? C.gold : C.deep,
        shape: RoundedRectangleBorder(side: BorderSide(color: on ? C.gold : C.edge), borderRadius: BorderRadius.circular(3)),
        child: InkWell(
          onTap: () {
            Haptics.light();
            tap();
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 7),
            child: Text(label, textAlign: TextAlign.center, style: px(13, color: on ? C.night : C.muted)),
          ),
        ),
      );
}

Widget subjectChips(GameState g, String? cur, void Function(String?) pick, {bool all = true}) => SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(children: [
        if (all) _pill('すべて', cur == null, () => pick(null)),
        for (final s in g.activeSubjects) _pill(s.short, cur == s.id, () => pick(s.id)),
      ]),
    );

Widget _pill(String label, bool on, VoidCallback tap) => Padding(
      padding: const EdgeInsets.only(right: 6),
      child: Material(
        color: on ? C.gold : C.deep,
        shape: RoundedRectangleBorder(side: BorderSide(color: on ? C.gold : C.edge), borderRadius: BorderRadius.circular(3)),
        child: InkWell(
          onTap: tap,
          child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              child: Text(label, style: px(13, color: on ? C.night : C.muted))),
        ),
      ),
    );

// ======================= 間違えた問題 =======================
class _WrongList extends StatefulWidget {
  final GameState g;
  const _WrongList(this.g);
  @override
  State<_WrongList> createState() => _WrongListState();
}

class _WrongListState extends State<_WrongList> {
  String? subject;
  String? topic;
  bool showMastered = false;
  final Set<String> open = {};

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final all = g.wrongQuestions(showMastered: showMastered);
    final inSubj = all.where((q) => subject == null || q.subject == subject).toList();
    final topics = {for (final q in inSubj) q.topic}.toList();
    if (topic != null && !topics.contains(topic)) topic = null;
    final list = inSubj.where((q) => topic == null || q.topic == topic).toList();
    final redo = list.where((q) => !g.mastered(q.id)).map((q) => q.id).take(20).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          subjectChips(g, subject, (v) => setState(() {
                subject = v;
                topic = null;
              })),
          const SizedBox(height: 8),
          if (subject != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(color: C.deep, border: Border.all(color: C.edge), borderRadius: BorderRadius.circular(4)),
              child: DropdownButton<String?>(
                value: topic,
                isExpanded: true,
                underline: const SizedBox(),
                dropdownColor: C.panel,
                items: [
                  const DropdownMenuItem(value: null, child: Text('すべての論点', style: TextStyle(fontSize: 13))),
                  for (final t in topics) DropdownMenuItem(value: t, child: Text(t, style: const TextStyle(fontSize: 13))),
                ],
                onChanged: (v) => setState(() => topic = v),
              ),
            ),
          Row(children: [
            Checkbox(value: showMastered, onChanged: (v) => setState(() => showMastered = v ?? false)),
            const Expanded(child: Text('習熟した問題も表示する', style: TextStyle(fontSize: 12))),
          ]),
          GoldButton(redo.isEmpty ? '解き直す問題はありません' : '解き直す（${redo.length}問）',
              onPressed: redo.isEmpty ? null : () => openBattle(context, g, BattleMode.list, ids: redo)),
          const SizedBox(height: 6),
          const Note('間違えた回数の多い順。ヒントなしで日を変えて2回正解すると「習熟」して一覧から消えます。'),
        ]),
      ),
      const SizedBox(height: 12),
      if (list.isEmpty)
        const RpgWindow(child: Note('間違えた問題はまだありません。冒険でバトルに挑戦しよう！'))
      else
        for (final q in list.take(150)) _item(g, q),
      if (list.length > 150) Note('ほか ${list.length - 150}問（科目や論点でしぼりこめます）'),
    ]);
  }

  Widget _item(GameState g, Question q) {
    final isOpen = open.contains(q.id);
    final m = g.mastered(q.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: C.panel,
        shape: RoundedRectangleBorder(side: BorderSide(color: m ? C.gold : C.edge, width: 2), borderRadius: BorderRadius.circular(6)),
        child: InkWell(
          borderRadius: BorderRadius.circular(6),
          onTap: () => setState(() => isOpen ? open.remove(q.id) : open.add(q.id)),
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                Expanded(child: Note('${subjectById(q.subject).short}・${q.topic}')),
                if (m) Text('★習熟 ', style: px(11, color: C.gold)),
                Text('×${g.wrongCount(q.id)}', style: px(12, color: C.hp)),
              ]),
              Text(q.text, maxLines: isOpen ? null : 2, overflow: isOpen ? null : TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, height: 1.5)),
              if (isOpen) ...[
                const SizedBox(height: 6),
                Text('正解：${q.choices[q.answer]}', style: px(13, color: C.ok)),
                Text(q.explanation, style: const TextStyle(fontSize: 12, color: C.muted, height: 1.6)),
              ],
            ]),
          ),
        ),
      ),
    );
  }
}

// ======================= 用語の図鑑 =======================
class _WordDex extends StatefulWidget {
  final GameState g;
  const _WordDex(this.g);
  @override
  State<_WordDex> createState() => _WordDexState();
}

class _WordDexState extends State<_WordDex> {
  String? subject;
  String query = '';

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final words = g.activeWords;
    final total = words.length, got = g.seenActiveWords;
    var list = words.where((w) => subject == null || w.subject == subject).toList();
    if (query.isNotEmpty) {
      final qq = query.toLowerCase();
      list = list.where((w) => w.term.toLowerCase().contains(qq) || w.reading.contains(qq) || w.meaning.contains(qq)).toList();
    }
    list.sort((a, b) => a.no.compareTo(b.no));
    final byTopic = <String, List<Word>>{};
    for (final w in list) {
      byTopic.putIfAbsent('${w.subject}|${w.topic}', () => []).add(w);
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        title: '用語の図鑑　$got / $total',
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Bar(value: total == 0 ? 0 : got / total, color: C.gold),
          const SizedBox(height: 8),
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 6,
            crossAxisSpacing: 6,
            childAspectRatio: 1.5,
            children: [
              for (final s in g.activeSubjects)
                if (g.words.of(s.id).isNotEmpty)
                  InkWell(
                    onTap: () => setState(() => subject = subject == s.id ? null : s.id),
                    child: Container(
                      decoration: BoxDecoration(
                        color: subject == s.id ? C.panel2 : C.deep,
                        border: Border.all(color: subject == s.id ? C.gold : C.edge),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      alignment: Alignment.center,
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Text(s.short, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                        Text('${g.words.of(s.id).where((w) => g.seenWords.contains(w.id)).length}/${g.words.of(s.id).length}',
                            style: px(11, color: C.gold)),
                      ]),
                    ),
                  ),
            ],
          ),
          const SizedBox(height: 8),
          TextField(
            onChanged: (v) => setState(() => query = v.trim()),
            style: const TextStyle(fontSize: 14),
            decoration: InputDecoration(
              isDense: true,
              prefixIcon: const Icon(Icons.search, size: 18, color: C.muted),
              hintText: '用語をさがす（例：流動比率）',
              hintStyle: const TextStyle(fontSize: 13, color: C.muted),
              filled: true,
              fillColor: C.deep,
              border: OutlineInputBorder(borderSide: const BorderSide(color: C.edge), borderRadius: BorderRadius.circular(4)),
            ),
          ),
          const SizedBox(height: 6),
          const Note('バトルでその用語が出る問題を解くと登録されます。未登録の用語も「？？？」をタップすれば読めます。'),
        ]),
      ),
      const SizedBox(height: 12),
      if (list.isEmpty) const RpgWindow(child: Note('見つかりませんでした。')),
      for (final e in byTopic.entries) ...[
        Padding(
          padding: const EdgeInsets.fromLTRB(2, 6, 2, 4),
          child: Text('${subjectById(e.key.split('|')[0]).short}　${e.key.split('|')[1]}', style: px(13, color: C.mp)),
        ),
        for (final w in e.value) _row(g, w),
      ],
    ]);
  }

  Widget _row(GameState g, Word w) {
    final seen = g.seenWords.contains(w.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Material(
        color: seen ? C.panel : C.deep,
        shape: RoundedRectangleBorder(side: BorderSide(color: seen ? C.line : C.edge, width: seen ? 2 : 1), borderRadius: BorderRadius.circular(5)),
        child: InkWell(
          onTap: () => showWordSheet(context, g, w),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
            child: Row(children: [
              Text('No.${w.no.toString().padLeft(4, '0')}', style: px(11, color: C.muted)),
              const SizedBox(width: 10),
              Expanded(
                child: Text(seen ? w.term : '？？？', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: seen ? C.ink : C.muted)),
              ),
              if (g.knownWords.contains(w.id)) Text('覚えた', style: px(11, color: C.ok)),
              const Icon(Icons.chevron_right, size: 18, color: C.muted),
            ]),
          ),
        ),
      ),
    );
  }
}

/// 用語の詳しい説明（比較表つき）
void showWordSheet(BuildContext context, GameState g, Word w) {
  final seen = g.seenWords.contains(w.id);
  showModalBottomSheet(
    context: context,
    backgroundColor: C.panel,
    isScrollControlled: true,
    shape: const RoundedRectangleBorder(
        side: BorderSide(color: C.line, width: 3), borderRadius: BorderRadius.vertical(top: Radius.circular(10))),
    builder: (ctx) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.6,
      maxChildSize: 0.92,
      builder: (ctx, sc) => ListView(controller: sc, padding: const EdgeInsets.fromLTRB(16, 14, 16, 30), children: [
        Row(children: [
          Text('No.${w.no.toString().padLeft(4, '0')}', style: px(12, color: C.muted)),
          const SizedBox(width: 8),
          Expanded(child: Note('${subjectById(w.subject).short}・${w.topic}')),
          if (!seen) Text('未登録', style: px(11, color: C.hp)),
        ]),
        const SizedBox(height: 4),
        Text(w.term, style: px(22, color: C.gold)),
        if (w.reading.isNotEmpty) Text(w.reading, style: const TextStyle(fontSize: 12, color: C.muted)),
        const SizedBox(height: 10),
        Text(w.meaning, style: const TextStyle(fontSize: 14, height: 1.7)),
        if (w.cols.isNotEmpty && w.rows.isNotEmpty) ...[
          const SizedBox(height: 14),
          Text('関連する用語とくらべる', style: px(13, color: C.mp)),
          const SizedBox(height: 6),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Table(
              defaultColumnWidth: const IntrinsicColumnWidth(),
              border: TableBorder.all(color: C.edge),
              children: [
                TableRow(decoration: const BoxDecoration(color: C.panel2), children: [
                  for (final c in w.cols) _cell(c, head: true),
                ]),
                for (final r in w.rows)
                  TableRow(children: [
                    for (var i = 0; i < r.length; i++) _cell(r[i], head: i == 0, hit: r.isNotEmpty && i > 0 && r[0] == w.term),
                  ]),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),
        Note(seen ? 'この用語はバトルで出会って登録済みです。' : 'この用語が出てくる問題をバトルで解くと登録されます。'),
      ]),
    ),
  );
}

Widget _cell(String t, {bool head = false, bool hit = false}) => Container(
      constraints: const BoxConstraints(maxWidth: 190),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      color: hit ? const Color(0x33F2C14E) : null,
      child: Text(t, style: TextStyle(fontSize: 12, height: 1.45, fontWeight: head ? FontWeight.bold : FontWeight.normal)),
    );

// ======================= カード =======================
class _Cards extends StatefulWidget {
  final GameState g;
  const _Cards(this.g);
  @override
  State<_Cards> createState() => _CardsState();
}

class _CardsState extends State<_Cards> {
  String? subject;
  bool onlyNotKnown = true;
  int i = 0;
  bool flipped = false;

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final deck = g.activeWords
        .where((w) => g.seenWords.contains(w.id) && (subject == null || w.subject == subject) && (!onlyNotKnown || !g.knownWords.contains(w.id)))
        .toList()
      ..sort((a, b) => a.no.compareTo(b.no));
    if (i >= deck.length) i = 0;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      RpgWindow(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          subjectChips(g, subject, (v) => setState(() {
                subject = v;
                i = 0;
                flipped = false;
              })),
          Row(children: [
            Checkbox(value: onlyNotKnown, onChanged: (v) => setState(() => onlyNotKnown = v ?? true)),
            const Expanded(child: Text('「覚えた」用語はのぞく', style: TextStyle(fontSize: 12))),
            Text('のこり ${deck.length}語', style: px(12, color: C.gold)),
          ]),
        ]),
      ),
      const SizedBox(height: 12),
      if (deck.isEmpty)
        const RpgWindow(child: Note('カードにできる用語がありません。バトルで用語を集めよう！（登録済みの用語だけがカードになります）'))
      else ...[
        GestureDetector(
          onTap: () {
            Haptics.light();
            setState(() => flipped = !flipped);
          },
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 250),
            transitionBuilder: (c, a) => ScaleTransition(scale: Tween(begin: 0.9, end: 1.0).animate(a), child: FadeTransition(opacity: a, child: c)),
            child: Container(
              key: ValueKey('${deck[i].id}$flipped'),
              constraints: const BoxConstraints(minHeight: 220),
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: flipped ? C.panel2 : C.panel,
                border: Border.all(color: C.gold, width: 3),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                Note('${subjectById(deck[i].subject).short}・${deck[i].topic}　No.${deck[i].no.toString().padLeft(4, '0')}'),
                const SizedBox(height: 10),
                if (!flipped) ...[
                  Text(deck[i].term, textAlign: TextAlign.center, style: px(24, color: C.gold)),
                  const SizedBox(height: 16),
                  const Note('タップでめくる'),
                ] else
                  Text(deck[i].meaning, style: const TextStyle(fontSize: 14, height: 1.7)),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: GoldButton('まだ', ghost: true, onPressed: () => _answer(deck, false))),
          const SizedBox(width: 10),
          Expanded(child: GoldButton('覚えた', onPressed: () => _answer(deck, true))),
        ]),
        const SizedBox(height: 6),
        TextButton(onPressed: () => showWordSheet(context, g, deck[i]), child: Text('比較表を見る', style: px(12, color: C.mp))),
      ],
    ]);
  }

  void _answer(List<Word> deck, bool known) {
    final r = widget.g.cardAnswer(deck[i].id, known);
    showReward(context, r, widget.g);
    setState(() {
      flipped = false;
      if (!(known && onlyNotKnown)) i++;
    });
  }
}
