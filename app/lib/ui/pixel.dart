// v2.0 のドット絵（主人公・街・魔物・シン・ボス・街の人）
// シン・ボス・街の人・ワールドマップは content/export_game.js でモックから書き出した PNG を使う
import 'package:flutter/material.dart';

import '../logic/mastery.dart';
import '../models/subjects.dart';
import 'theme.dart';

typedef RectFn = void Function(double x, double y, double w, double h, Color c);

/// 矩形の集まりで描く絵（座標は viewBox 基準）
class RectArt extends StatelessWidget {
  final double vw, vh, ox, oy;
  final double scale;
  final void Function(RectFn r) draw;
  final Object? repaintKey;
  const RectArt({super.key, required this.vw, required this.vh, this.ox = 0, this.oy = 0, required this.scale, required this.draw, this.repaintKey});

  @override
  Widget build(BuildContext context) =>
      CustomPaint(size: Size(vw * scale, vh * scale), painter: _RectPainter(vw, vh, ox, oy, draw, repaintKey));
}

class _RectPainter extends CustomPainter {
  final double vw, vh, ox, oy;
  final void Function(RectFn r) draw;
  final Object? key;
  _RectPainter(this.vw, this.vh, this.ox, this.oy, this.draw, this.key);
  @override
  void paint(Canvas canvas, Size size) {
    final u = size.width / vw;
    final p = Paint()..isAntiAlias = false;
    draw((x, y, w, h, c) {
      p.color = c;
      canvas.drawRect(Rect.fromLTWH((x - ox) * u, (y - oy) * u, w * u + 0.3, h * u + 0.3), p);
    });
  }

  @override
  bool shouldRepaint(covariant _RectPainter old) => old.key != key || key == null;
}

/// 書き出した PNG のドット絵（拡大してもにじまない）
class PixelImage extends StatelessWidget {
  final String name;
  final double w, h, scale;
  final bool flip;
  const PixelImage(this.name, this.w, this.h, {super.key, this.scale = 4, this.flip = false});

  @override
  Widget build(BuildContext context) {
    final img = Image.asset('assets/game/$name.png',
        width: w * scale, height: h * scale, filterQuality: FilterQuality.none, isAntiAlias: false, fit: BoxFit.fill);
    return flip ? Transform.flip(flipX: true, child: img) : img;
  }
}

/// 相棒シン（0:たまご 1:幼竜 2:若竜 3:成竜）
class ShinSprite extends StatelessWidget {
  final int stage;
  final double scale;
  const ShinSprite(this.stage, {super.key, this.scale = 2.5});
  @override
  Widget build(BuildContext context) =>
      Semantics(label: 'シン（${shinStageNames[stage]}）', child: PixelImage('shin$stage', 64, 46, scale: scale));
}

/// 科目ボス
class BossSprite extends StatelessWidget {
  final String id;
  final double scale;
  const BossSprite(this.id, {super.key, this.scale = 4});
  @override
  Widget build(BuildContext context) => PixelImage('boss_$id', 48, 48, scale: scale);
}

/// 街の人
const residentKeys = {'長老': 'elder', '子ども': 'kid', '商人': 'merchant', '大工': 'carpenter', '町長': 'mayor', 'パン屋': 'baker'};

class ResidentSprite extends StatelessWidget {
  final String who;
  final double scale;
  const ResidentSprite(this.who, {super.key, this.scale = 5});
  @override
  Widget build(BuildContext context) => PixelImage('res_${residentKeys[who] ?? 'merchant'}', 16, 20, scale: scale);
}

// ---------- 装備の色（段階ごと。最後は免除の証＝白銀） ----------
const tierColors = [
  Color(0xFF8B5A2B), Color(0xFFC47A3A), Color(0xFF8F949E), Color(0xFFB9C8DC), Color(0xFFF2C14E), Color(0xFFB48CFF), Color(0xFFEAF6FF)
];
const tierLights = [
  Color(0xFFA8743E), Color(0xFFE09A5A), Color(0xFFB7BCC6), Color(0xFFE6EEF8), Color(0xFFFFE39A), Color(0xFFE3D2FF), Color(0xFFFFFFFF)
];

/// 主人公（装備の段階で見た目が変わる）。tiers は科目ID→段階(0〜6)
class HeroSprite extends StatelessWidget {
  final Map<String, int> tiers;
  final double scale;
  final bool crown; // 1次の覇者の冠
  const HeroSprite(this.tiers, {super.key, this.scale = 4, this.crown = false});

  @override
  Widget build(BuildContext context) {
    final glow = exam1Ids.any((id) => tiers[id] == 5);
    final art = RectArt(
      vw: 26,
      vh: 32,
      oy: -2,
      scale: scale,
      repaintKey: Object.hashAll([...exam1Ids.map((k) => tiers[k]), crown]),
      draw: (R) {
        int t(String id) => tiers[id] ?? 0;
        const k = C.night, skin = Color(0xFFF5D6B4), white = Colors.white;
        final tc = tierColors, tl = tierLights;
        final ct = t('sme');
        R(6, 11, 12, 9 + ct * 2.0, tc[ct]);
        if (ct >= 4) R(6, 11 + 9 + ct * 2.0 - 1, 12, 1, tl[ct]);
        final at = t('mgt');
        R(8, 11, 8, 9, tc[at]);
        R(9, 12, 6, 1, tl[at]);
        if (at >= 2) R(11, 13, 2, 5, tl[at]);
        if (at >= 4) {
          R(7, 11, 2, 3, tl[at]);
          R(15, 11, 2, 3, tl[at]);
        }
        R(6, 12, 2, 6, skin);
        R(16, 12, 2, 6, skin);
        R(9, 20, 2, 5, const Color(0xFF3F5FD1));
        R(13, 20, 2, 5, const Color(0xFF3F5FD1));
        final bt = t('ops');
        R(8, 25, 4, 3, tc[bt]);
        R(12, 25, 4, 3, tc[bt]);
        if (bt >= 3) {
          R(8, 25, 4, 1, tl[bt]);
          R(12, 25, 4, 1, tl[bt]);
        }
        if (bt == 5) {
          R(5, 24, 3, 2, white);
          R(16, 24, 3, 2, white);
        }
        R(9, 4, 6, 7, skin);
        R(10, 7, 1, 1, k);
        R(13, 7, 1, 1, k);
        final ht = t('law');
        R(8, 2, 8, 3, tc[ht]);
        R(8, 5, 1, 3, tc[ht]);
        R(15, 5, 1, 3, tc[ht]);
        if (ht >= 2) R(9, 2, 6, 1, tl[ht]);
        if (ht >= 3) R(11, 0, 2, 2, tc[ht]);
        if (ht >= 4) {
          R(6, 1, 2, 3, tl[ht]);
          R(16, 1, 2, 3, tl[ht]);
        }
        if (ht == 5) R(11, -1, 2, 1, white);
        if (crown) {
          R(9, -1, 6, 2, C.gold);
          R(9, -2, 1, 1, C.gold);
          R(12, -2, 1, 1, C.gold);
          R(14, -2, 1, 1, C.gold);
        }
        final st = t('fin'), l = 6 + st * 2.0;
        R(19, 14 - l, 2, l, tc[st]);
        R(19, 14 - l, 1, l, tl[st]);
        R(17, 14, 6, 1, st >= 4 ? C.gold : const Color(0xFF8B5A2B));
        R(19, 15, 2, 3, const Color(0xFF5A3B22));
        final sh = t('eco'), sw = 4.0 + sh, shh = 5.0 + sh;
        R(5 - sw + 2, 12, sw, shh, tc[sh]);
        R(5 - sw + 3, 13, sw - 2, 1, tl[sh]);
        if (sh >= 3) R(5 - sw / 2 + 1, 14, 2, shh - 4, tl[sh]);
        final it = t('it');
        R(18, 3, 5, 4, tc[it]);
        R(20, 3, 1, 4, tl[it]);
        if (it >= 4) {
          R(17, 2, 1, 1, white);
          R(23, 6, 1, 1, white);
        }
      },
    );
    if (!glow) return Semantics(label: '主人公', child: art);
    return Semantics(
      label: '主人公',
      child: DecoratedBox(
        decoration: BoxDecoration(boxShadow: [BoxShadow(color: const Color(0xFFB48CFF).withValues(alpha: 0.45), blurRadius: 14)]),
        child: art,
      ),
    );
  }
}

/// 街（2次の4事例の段階で発展）。tiers は c1〜c4 の段階（0〜5）
class TownScene extends StatelessWidget {
  final List<int> tiers;
  final Set<String> decos; // 金バッジの飾り（バッジのキー）
  const TownScene(this.tiers, {super.key, this.decos = const {}});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, cons) {
      final w = cons.maxWidth;
      return Container(
        decoration: BoxDecoration(border: Border.all(color: C.line, width: 2), borderRadius: BorderRadius.circular(4)),
        child: RectArt(
          vw: 120,
          vh: 60,
          scale: (w - 4) / 120,
          repaintKey: Object.hashAll([...tiers, ...decos]),
          draw: (R) => _drawTown(R, tiers, decos),
        ),
      );
    });
  }
}

void _drawTown(RectFn R, List<int> ts, Set<String> decos) {
  Color c(int v) => Color(0xFF000000 | v);
  final sum = ts.fold(0, (a, b) => a + b);
  R(0, 0, 120, 44, c(0x2B2F6B));
  R(0, 44, 120, 16, c(0x3D6B3A));
  R(96, 6, 6, 6, c(0xF3EFE0));
  for (var k = 0; k < 6; k++) {
    R(9 + k * 19.0, 3 + (k * 7) % 9.0, 1, 1, c(0xF3EFE0));
  }
  R(0, 50, 120, 4, sum >= 8 ? c(0x8A8FA8) : c(0x7A5A36));
  if (sum >= 8) {
    for (var x = 2.0; x < 120; x += 6) {
      R(x, 51, 3, 1, c(0xA7ACC0));
    }
  }
  final roof = [c(0xB5523B), c(0x3F5FD1), c(0x7A3FD1), c(0x2E8B57)];
  for (var i = 0; i < 4; i++) {
    final t = ts[i];
    final x = 4 + i * 29.0;
    const base = 44.0;
    if (t == 0) {
      // テント（三角形をドットで）
      for (var k = 0; k < 9; k++) {
        final half = (k + 1) * 7 / 9;
        R(x + 13 - half, base - 9 + k.toDouble(), half * 2, 1, c(0xC9A26B));
      }
      R(x + 12, base - 4, 2, 4, c(0x3B2A1A));
      continue;
    }
    final h = [0, 11, 15, 19, 24, 29][t].toDouble(), w = [0, 12, 14, 16, 18, 20][t].toDouble(), bx = x + (25 - w) / 2;
    R(bx, base - h, w, h, t >= 3 ? c(0xC4C7D8) : c(0xC9A26B));
    if (t >= 3) {
      for (var k = 0.0; k < w; k += 4) {
        R(bx + k, base - h + 6, 2, 1, c(0xAEB2C6));
      }
    }
    R(bx - 1, base - h - 3, w + 2, 3, t >= 5 ? C.gold : roof[i]);
    R(bx + w / 2 - 2, base - 6, 4, 6, c(0x3B2A1A));
    for (var k = 0; k < (t + 1).clamp(0, 4); k++) {
      R(bx + 2 + k * 4, base - h + 3, 2, 2, C.gold);
    }
    if (t >= 4) {
      R(bx - 1, base - h - 7, 2, h + 7, c(0xC4C7D8));
      R(bx + w - 1, base - h - 7, 2, h + 7, c(0xC4C7D8));
    }
    if (t >= 2) {
      R(bx + w / 2, base - h - 10, 1, 7, c(0xF3EFE0));
      R(bx + w / 2 + 1, base - h - 10, 4, 3, roof[i]);
    }
    if (t == 5) {
      R(bx - 2, base - h - 9, 2, 1, C.gold);
      R(bx + w, base - h - 9, 2, 1, C.gold);
    }
  }
  // 屋台
  final stalls = (ts[1] + sum ~/ 6).clamp(0, 5);
  final awn = [c(0xFF6B6B), c(0x5EC8F2), c(0xF2C14E), c(0x7EE08A), c(0xFF9F6B)];
  for (var k = 0; k < stalls; k++) {
    final x = 6 + k * 23.0;
    R(x, 46, 8, 3, c(0x8B5A2B));
    R(x - 1, 44, 10, 2, awn[k]);
    for (var j = 0; j < 10; j += 2) {
      R(x - 1 + j, 44, 1, 2, c(0xF3EFE0));
    }
  }
  // 街灯
  final lamps = (sum ~/ 3).clamp(0, 6);
  for (var k = 0; k < lamps; k++) {
    final x = 15 + k * 19.0;
    R(x, 40, 1, 10, c(0x3B4683));
    R(x - 1, 39, 3, 2, c(0xFFE39A));
  }
  // 金バッジの飾り
  if (decos.contains('st60')) {
    R(108, 36, 6, 8, c(0xC4C7D8));
    R(109, 32, 4, 4, c(0xC4C7D8));
    R(107, 44, 8, 2, c(0x8A8FA8));
  }
  if (decos.contains('h200')) {
    R(1, 18, 6, 26, c(0x6B6FAE));
    R(0, 15, 8, 3, c(0x3F5FD1));
    R(3, 22, 2, 2, C.gold);
  }
  if (decos.contains('c3000')) {
    R(56, 42, 2, 8, C.gold);
    R(62, 42, 2, 8, C.gold);
    R(56, 41, 8, 2, C.gold);
  }
  if (decos.contains('wAll')) {
    R(30, 2, 20, 6, c(0xE6D6B0));
    R(29, 0, 22, 2, c(0x7A3FD1));
    R(32, 4, 2, 3, c(0x3B2A1A));
    R(37, 4, 2, 3, c(0x3B2A1A));
    R(42, 4, 2, 3, c(0x3B2A1A));
  }
  if (decos.contains('allAll')) {
    R(76, 0, 14, 6, C.gold);
    R(75, 0, 16, 1, c(0xFFE39A));
  }
  // 住人
  final people = (1 + sum).clamp(0, 14);
  final cloth = [c(0xFF6B6B), c(0x5EC8F2), c(0xF2C14E), c(0x7EE08A), c(0xB48CFF), c(0xFF9F6B), c(0xF3EFE0)];
  for (var k = 0; k < people; k++) {
    final x = 3 + ((k * 37) % 112).toDouble(), y = 53 + (k % 2) * 3.0;
    R(x, y - 4, 2, 2, c(0xF5D6B4));
    R(x, y - 2, 2, 3, cloth[k % cloth.length]);
  }
}

// ---------- 魔物（12×10ドット・3種類） ----------
const _mon = {
  'slime': ['....1111....', '..11222211..', '.1222222221.', '122322223221', '122332233221', '122222222221', '122244442221', '122222222221', '.1222222221.', '..11111111..'],
  'bat': ['1..........1', '21........12', '221.1111.122', '222122221222', '.2222222222.', '..23322332..', '..22222222..', '...244442...', '....2222....', '....1..1....'],
  'ghost': ['...111111...', '..12222221..', '.1222222221.', '.1233223321.', '.1222222221.', '.1222442221.', '.1222222221.', '.1222222221.', '.1212212121.', '..1.1..1.1..'],
};
const monKinds = ['slime', 'bat', 'ghost'];
const monColors = [Color(0xFF7EE08A), Color(0xFF5EC8F2), Color(0xFFB48CFF), Color(0xFFFF9F6B), Color(0xFFFF6B6B), Color(0xFFC9A26B)];

class MonsterSprite extends StatelessWidget {
  final Color color;
  final String kind;
  final double scale;
  const MonsterSprite(this.color, {super.key, this.kind = 'slime', this.scale = 6});
  @override
  Widget build(BuildContext context) {
    final rows = _mon[kind] ?? _mon['slime']!;
    return RectArt(
      vw: 12,
      vh: 10,
      scale: scale,
      repaintKey: Object.hash(color, kind),
      draw: (R) {
        for (var y = 0; y < rows.length; y++) {
          for (var x = 0; x < rows[y].length; x++) {
            final ch = rows[y][x];
            final col = switch (ch) { '1' || '4' => C.deeper, '2' => color, '3' => Colors.white, _ => null };
            if (col != null) R(x.toDouble(), y.toDouble(), 1, 1, col);
          }
        }
      },
    );
  }
}
