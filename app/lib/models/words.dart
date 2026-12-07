import 'dart:convert';

import 'package:flutter/services.dart';

import 'subjects.dart';

/// 単語帳の用語（関連用語との比較表つき）
class Word {
  final String id; // 例: it-001
  final int no; // 通し番号（No.0001〜）
  final String subject, topic, term, reading, meaning;
  final List<String> cols; // 比較表の列見出し
  final List<List<String>> rows; // 比較表の行（先頭は項目名）
  final bool headRow; // true なら cols の先頭も見出し列として表示
  final List<String> qids; // この用語が出てくる問題（解くと登録）

  const Word({
    required this.id,
    required this.no,
    required this.subject,
    required this.topic,
    required this.term,
    required this.reading,
    required this.meaning,
    this.cols = const [],
    this.rows = const [],
    this.headRow = false,
    this.qids = const [],
  });

  factory Word.fromJson(Map<String, dynamic> j) => Word(
        id: j['id'],
        no: j['no'] ?? 0,
        subject: j['s'],
        topic: j['tp'] ?? '',
        term: j['t'],
        reading: j['y'] ?? '',
        meaning: j['m'] ?? '',
        cols: List<String>.from(j['cols'] ?? const []),
        rows: [for (final r in (j['rows'] ?? const []) as List) List<String>.from(r)],
        headRow: j['head'] ?? false,
        qids: List<String>.from(j['q'] ?? const []),
      );
}

class WordBank {
  final List<Word> all;
  final Map<String, List<Word>> byQuestion; // 問題ID -> 用語
  WordBank(this.all) : byQuestion = _index(all);

  static Map<String, List<Word>> _index(List<Word> all) {
    final m = <String, List<Word>>{};
    for (final w in all) {
      for (final q in w.qids) {
        m.putIfAbsent(q, () => []).add(w);
      }
    }
    return m;
  }

  List<Word> of(String subject) => all.where((w) => w.subject == subject).toList();

  /// assets/words/<科目>.json をすべて読み込む（ないファイルは空）
  static Future<WordBank> load(AssetBundle bundle) async {
    final list = <Word>[];
    for (final s in subjects) {
      try {
        final raw = await bundle.loadString('assets/words/${s.id}.json');
        list.addAll((jsonDecode(raw) as List).map((e) => Word.fromJson(e)));
      } catch (_) {/* 未作成の科目は空 */}
    }
    return WordBank(list);
  }
}
