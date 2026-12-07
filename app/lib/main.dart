import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models/question.dart';
import 'models/words.dart';
import 'services/notifications.dart';
import 'state/game_state.dart';
import 'ui/adventure_tab.dart';
import 'ui/home_tab.dart';
import 'ui/screens.dart';
import 'ui/story.dart';
import 'ui/theme.dart';
import 'ui/tutorial.dart';
import 'ui/words_tab.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // スクリーンショット撮影用：Web版で ?slowfx=1 のときだけ演出をゆっくり再生する（iPhoneアプリには影響なし）
  if (kIsWeb && Uri.base.queryParameters['slowfx'] == '1') timeDilation = 6;
  final prefs = await SharedPreferences.getInstance();
  final bank = await QuestionBank.load(rootBundle);
  final words = await WordBank.load(rootBundle);
  await GameData.load(rootBundle);
  final g = GameState(prefs, bank, words: words);
  Haptics.enabled = g.vibration;
  runApp(ShindanApp(g));
  if (g.onboarded) {
    DailyNotifier.schedule(on: g.notifOn, hour: g.notifHour, minute: g.notifMinute, streak: g.streak);
  }
}

class ShindanApp extends StatelessWidget {
  final GameState g;
  const ShindanApp(this.g, {super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '中小企業診断士 学習アプリ',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      locale: const Locale('ja'),
      supportedLocales: const [Locale('ja')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      builder: (context, child) => Stack(children: [child!, TutorialBubble(g)]),
      home: ListenableBuilder(
        listenable: g,
        builder: (context, _) => g.onboarded ? RootScreen(g) : OnboardingScreen(g, onDone: _afterOnboarding),
      ),
    );
  }

  void _afterOnboarding() =>
      DailyNotifier.schedule(on: g.notifOn, hour: g.notifHour, minute: g.notifMinute, streak: g.streak);
}

class RootScreen extends StatefulWidget {
  final GameState g;
  const RootScreen(this.g, {super.key});
  @override
  State<RootScreen> createState() => _RootScreenState();
}

class _RootScreenState extends State<RootScreen> with WidgetsBindingObserver {
  int tab = 0;
  final advKey = GlobalKey<AdventureTabState>();
  final scroll = [for (var i = 0; i < 4; i++) ScrollController()];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) => _firstRun());
  }

  /// はじめての起動（またはアップデート後）：免除の確認 → チュートリアル
  Future<void> _firstRun() async {
    final g = widget.g;
    if (!mounted) return;
    if (!g.exemptAsked) {
      if (g.storySeen.contains('v1') && !g.storySeen.contains('v2intro')) {
        // v1.0 から引き継いだ人への、アップデートのあいさつ
        g.markStory('v2intro');
        await showTalk(context, g, const [
          ('シン', 'はじめまして！ ぼくはシン。きみの冒険の相棒になる、見習いのドラゴンだよ。'),
          ('シン', 'アプリが新しくなって、ワールドマップや単語帳、実績バッジが加わったんだ。'),
          ('シン', 'これまでの記録はぜんぶ引き継いでいるよ。2回以上正解した問題は「習熟済み」にしておいたからね。'),
        ]);
        if (!mounted) return;
      }
      await showExemptPicker(context, g);
      if (!g.exemptAsked) g.setExempt(g.exempt); // 閉じた場合も確認済みにする
    }
    if (!mounted) return;
    if (!g.tutorialDone && Tutorial.step.value == null) Tutorial.start(g);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    for (final c in scroll) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // 日付をまたいで復帰したときに表示を更新
    if (state == AppLifecycleState.resumed) {
      widget.g.battleResume();
      widget.g.updateSettings((_) {});
    } else if (state == AppLifecycleState.paused || state == AppLifecycleState.inactive) {
      widget.g.battlePause(); // アプリを閉じている間は学習時間に数えない
    }
  }

  static const _tabs = [
    (Icons.home_outlined, '拠点'),
    (Icons.map_outlined, '冒険'),
    (Icons.menu_book_outlined, '単語帳'),
    (Icons.bar_chart, '記録'),
  ];

  /// 冒険タブのスクロール：地図は今いる大陸、科目の地図はいちばん下（最初の論点）へ
  void _advJump(bool toBottom) {
    final c = scroll[1];
    if (!c.hasClients) return;
    final g = widget.g, max = c.position.maxScrollExtent;
    c.jumpTo(toBottom ? max : (g.castleOpen ? 0 : g.gateOpen ? max * 0.45 : max));
  }

  Future<void> _select(int i) async {
    final g = widget.g;
    Haptics.light();
    if (i == tab && i == 1) advKey.currentState?.showWorld();
    if (i == tab && scroll[i].hasClients) scroll[i].animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    final first = i == 1 && tab != 1;
    setState(() => tab = i);
    if (first && advKey.currentState?.subject == null) WidgetsBinding.instance.addPostFrameCallback((_) => _advJump(false));
    if (i == 1) {
      // チュートリアル中は、物語の会話と吹き出しが重ならないよう、会話のあいだ案内を隠す
      final tut = Tutorial.step.value == TutStep.tabAdventure;
      if (tut) {
        Tutorial.step.value = null;
        advKey.currentState?.showWorld();
        WidgetsBinding.instance.addPostFrameCallback((_) => _advJump(false));
      }
      // 1次がすべて免除なら、1次の大陸の説明は飛ばして2次の大陸の話から
      if (g.allExam1Exempt) {
        g.markStory('ch1');
      } else {
        await playStoryOnce(context, g, 'ch1');
      }
      if (mounted && g.gateOpen && g.storySeen.contains('ch1')) await playStoryOnce(context, g, 'ch2');
      if (tut) Tutorial.step.value = TutStep.pickSubject;
    }
    if (i == 0) Tutorial.advance(TutStep.tabHome);
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final pages = [HomeTab(g), AdventureTab(g, key: advKey, onJump: _advJump), WordsTab(g), LogTab(g)];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          Container(
            padding: const EdgeInsets.fromLTRB(16, 4, 4, 4),
            decoration: const BoxDecoration(color: C.deeper, border: Border(bottom: BorderSide(color: C.line, width: 2))),
            child: Row(children: [
              Expanded(child: Text(_tabs[tab].$2, style: px(16))),
              Text('Lv ${g.lv}　GOLD ${g.totalGold}', style: px(12, color: C.gold)),
              IconButton(
                tooltip: '設定',
                icon: const Icon(Icons.settings, color: C.muted),
                onPressed: () => SettingsScreen.open(context, g),
              ),
            ]),
          ),
          Expanded(
            child: IndexedStack(
              index: tab,
              children: [
                for (var i = 0; i < pages.length; i++)
                  ListView(
                    controller: scroll[i],
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
                    children: [Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 430), child: pages[i]))],
                  ),
              ],
            ),
          ),
        ]),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(color: C.deeper, border: Border(top: BorderSide(color: C.line, width: 3))),
        child: SafeArea(
          top: false,
          child: Row(children: [
            for (var i = 0; i < _tabs.length; i++)
              Expanded(
                child: InkWell(
                  key: ValueKey('tab$i'),
                  onTap: () => _select(i),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: TutTarget(
                      step: i == 1 ? TutStep.tabAdventure : i == 0 ? TutStep.tabHome : null,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 2),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Icon(_tabs[i].$1, color: tab == i ? C.gold : C.muted, size: 22),
                          const SizedBox(height: 2),
                          Text(_tabs[i].$2, style: px(11, color: tab == i ? C.gold : C.muted)),
                        ]),
                      ),
                    ),
                  ),
                ),
              ),
          ]),
        ),
      ),
    );
  }
}
