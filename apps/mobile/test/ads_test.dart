import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:solutiontee_cbt/core/providers.dart' show adsConsent, adsConsentChosen;
import 'package:solutiontee_cbt/core/ads.dart';
import 'package:solutiontee_cbt/core/house_ads.dart';
import 'package:solutiontee_cbt/features/premium/content_offer.dart';
import 'package:solutiontee_cbt/features/study/note_screens.dart' show NoteView;
import 'package:solutiontee_cbt/widgets/note_markdown.dart' show NoteDoc;

/// Big update 2, step B: what the server's ads config means in the app.
void main() {
  test('off and Premium: nothing shows', () {
    final c = AdsConfig.off;
    expect(c.on, isFalse);
    expect(c.bannerOn('study'), isFalse);
    expect(c.nativeEvery, 0);
    expect(c.interstitialPerDay, 0);
    expect(c.rewardedLeft, 0);
  });

  test('a level: banners only on its screens, formats can be switched off, test units in test mode', () {
    final c = AdsConfig({
      'on': true,
      'test': true,
      'formats': {'banner': true, 'native': false, 'interstitial': true, 'rewarded': true},
      'units': {'banner': 'ca-app-pub-1111111111111111/2222222222'},
      'banner_screens': ['study', 'news'],
      'native_every': 6,
      'interstitial_gap_s': 240,
      'interstitial_per_day': 6,
      'rewarded_left': 4,
      'personalised': false,
      'age_group': 'teen',
      'rewards': {'ai_prompts': 2},
    });
    expect(c.bannerOn('study'), isTrue);
    expect(c.bannerOn('me'), isFalse);
    expect(c.nativeEvery, 0, reason: 'card ads switched off by the admin');
    expect(c.interstitialPerDay, 6);
    expect(c.rewardedLeft, 4);
    expect(c.reward('ai_prompts'), 2);
    expect(c.unit('banner'), 'ca-app-pub-3940256099942544/6300978111', reason: 'test mode always uses Google test ads');
    expect(c.request.nonPersonalizedAds, isTrue, reason: 'under 18: never personalised');
  });

  test('live mode uses real units only; never serves test ads for empty units', () {
    final c = AdsConfig({
      'on': true,
      'test': false,
      'units': {'rewarded': 'ca-app-pub-1111111111111111/3333333333'},
      'personalised': true,
    });
    expect(c.unit('rewarded'), 'ca-app-pub-1111111111111111/3333333333');
    expect(c.unit('banner'), isEmpty, reason: 'live mode must never fall back to Google sample test ad units');
    expect(c.request.nonPersonalizedAds, isTrue, reason: 'outside EEA/UK/CH: adults need clear NDPA consent first (D-110)');
    adsConsent = true;
    addTearDown(() => adsConsent = false);
    expect(c.request.nonPersonalizedAds, isFalse);
  });

  test('EEA/UK/Switzerland UMP consent governs personalised ads for adults, never under-18s', () {
    final adult = AdsConfig({'on': true, 'test': false, 'personalised': true, 'age_group': 'adult'});
    final teen = AdsConfig({'on': true, 'test': false, 'personalised': false, 'age_group': 'teen'});
    Ads.umpManaged = true;
    adsConsent = false;
    adsConsentChosen = false;
    addTearDown(() {
      Ads.umpManaged = false;
      adsConsent = false;
      adsConsentChosen = false;
    });
    expect(adult.request.nonPersonalizedAds, isFalse, reason: 'UMP TCF string governs personalised ads without being forced off');
    expect(teen.request.nonPersonalizedAds, isTrue, reason: 'under-18s never get personalised ads even under UMP');
    adsConsentChosen = true;
    expect(adult.request.nonPersonalizedAds, isTrue, reason: 'explicit Settings opt-out overrides even under UMP');
  });

  test('onPaidEvent revenue micros batch cleanly into pending ad logs', () {
    Ads.instance.logPaid('banner', 'home_rev_test', 'ca-app-pub-1/2', 4250.0, 'USD');
    expect(debugPendingAds(), contains('"revenue_micros":4250'));
  });

  test('the red line blocks ads while an exam or checkout is open', () {
    expect(AdsGate.blocked, isFalse);
    AdsGate.enter();
    expect(AdsGate.blocked, isTrue);
    AdsGate.leave();
    expect(AdsGate.blocked, isFalse);
    AdsGate.leave();
    expect(AdsGate.blocked, isFalse, reason: 'never below zero');
  });

  testWidgets('a banner takes no space when ads are off', (t) async {
    await t.pumpWidget(
      ProviderScope(
        overrides: [adsConfigProvider.overrideWith((_) async => AdsConfig.off)],
        child: const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                AdBanner(screen: 'study'),
                Text('content'),
              ],
            ),
          ),
        ),
      ),
    );
    await t.pump();
    expect(find.text('content'), findsOneWidget);
    expect(t.getSize(find.byType(AdBanner)).height, 0);
  });

  test('ads v2 extras: sticky banners, random breaks and cards inside notes follow the formats', () {
    final c = AdsConfig({
      'on': true,
      'formats': {'banner': true, 'native': true},
      'banner_sticky': 'both',
      'random_break_pct': 15,
      'note_cards_every': 3,
      'home_cards': 4,
      'inter_spots': ['video_start', 'note'],
      'rint_spots': ['test'],
      'xp_left': 7,
    });
    expect(c.sticky, 'both');
    expect(c.randomBreakPct, 15);
    expect(c.noteCardsEvery, 3);
    expect(c.homeCards, 4);
    expect(c.interSpots, contains('note'));
    expect(c.earnSpots, ['test']);
    expect(c.xpLeft, 7);
    final noBanner = AdsConfig({
      'on': true,
      'formats': {'banner': false, 'native': false},
      'banner_sticky': 'top',
      'note_cards_every': 3,
    });
    expect(noBanner.sticky, 'off', reason: 'banners switched off: no sticky banner');
    expect(noBanner.noteCardsEvery, 0);
    expect(AdsConfig.off.sticky, 'off');
  });

  test('cards inside a note go before a heading, never first or last', () {
    final doc = NoteDoc.parse(
      ['# Title', 'p1', 'p2', 'p3', '## Part two', 'p4', 'p5', '## Part three', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12'].join('\n\n'),
    );
    expect(NoteView.adSpots(doc, 0), isEmpty);
    final spots = NoteView.adSpots(doc, 3);
    expect(spots, contains(4), reason: 'before "Part two" after 4 blocks');
    expect(spots.contains(0), isFalse);
    expect(spots.contains(doc.blocks.length - 1), isFalse);
    for (final i in spots) {
      expect(i, greaterThan(0));
    }
  });

  testWidgets('sticky banners add nothing when the level has none', (t) async {
    await t.pumpWidget(
      ProviderScope(
        overrides: [adsConfigProvider.overrideWith((_) async => AdsConfig.off)],
        child: const MaterialApp(home: StickyAds(child: Text('app'))),
      ),
    );
    await t.pump();
    expect(find.text('app'), findsOneWidget);
    expect(find.byType(Column), findsNothing);
  });

  test('brand campaigns: only where they show, with views left and the file; share 100 always takes the slot', () {
    HouseAd ad(Map<String, dynamic> m) => HouseAd({
      'id': 'a',
      'brand': 'Brand',
      'placements': ['banner', 'card', 'video_pre'],
      'share': 100,
      'weight': 1,
      'left': 2,
      'banner': 'public/ads/2026/11/b.webp',
      'card': 'public/ads/2026/11/c.webp',
      'card_title': 'Hello',
      'video': null,
      ...m,
    });
    expect(House.pick('banner', list: [ad({})])?.id, 'a');
    expect(House.pick('card', list: [ad({})])?.id, 'a');
    expect(House.pick('break', list: [ad({})]), isNull, reason: 'not one of its places');
    expect(House.pick('video_pre', list: [ad({})]), isNull, reason: 'no video uploaded');
    expect(
      House.pick(
        'banner',
        list: [
          ad({'left': 0}),
        ],
      ),
      isNull,
      reason: 'daily cap reached',
    );
    expect(
      House.pick(
        'card',
        list: [
          ad({'card_title': null}),
        ],
      ),
      isNull,
      reason: 'a card needs its title',
    );
    expect(House.pick('banner', list: const []), isNull);
    final rare = ad({'share': 1});
    var taken = 0;
    for (var i = 0; i < 400; i++) {
      if (House.pick('banner', list: [rare]) != null) taken++;
    }
    expect(taken, lessThan(40), reason: 'a 1% share leaves almost every slot to AdMob');
  });

  test('how locked content opens: watch, pay or only Premium, as the server says', () {
    final watchItem = ContentOffer({'mode': 'ads', 'kind': 'note', 'ads': 3, 'hours': 0, 'ads_on': true, 'rewarded_left': 5, 'premium': false});
    expect(watchItem.canWatch, isTrue);
    expect(watchItem.rewardKind, 'item');
    expect(watchItem.minutes, 0, reason: '0 hours = open for good');
    expect(watchItem.canPay, isFalse);
    final payItem = ContentOffer({'mode': 'pay', 'kind': 'lesson', 'price_kobo': 20000, 'premium': true, 'premium_pays': false});
    expect(payItem.canPay, isFalse, reason: 'Premium already opens it');
    expect(ContentOffer({'mode': 'pay', 'kind': 'lesson', 'price_kobo': 20000, 'premium': true, 'premium_pays': true}).canPay, isTrue);
    expect(ContentOffer({'mode': 'pay', 'kind': 'lesson', 'price_kobo': 2000, 'premium': false}).canPay, isFalse, reason: 'below ₦50');
    final defaultYear = ContentOffer({'mode': 'default', 'ads': 1, 'minutes': 60, 'ads_on': true, 'rewarded_left': 2});
    expect(defaultYear.rewardKind, 'year');
    expect(defaultYear.minutes, 60);
    final defaultNote = ContentOffer({'mode': 'default', 'kind': 'note', 'ads_on': true, 'rewarded_left': 2}, itemKind: 'note');
    expect(defaultNote.rewardKind, 'note');
    final premiumOnly = ContentOffer({'mode': 'premium', 'kind': 'note', 'ads_on': true, 'rewarded_left': 2});
    expect(premiumOnly.canWatch || premiumOnly.canPay, isFalse);
    expect(ContentOffer({'mode': 'ads', 'kind': 'note', 'ads_on': true, 'rewarded_left': 0}).canWatch, isFalse, reason: 'no videos left today');
  });

  test('Windows desktop never offers Android-only AdMob rewarded unlocks', () {
    debugDefaultTargetPlatformOverride = TargetPlatform.windows;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);
    final watchYear = ContentOffer({'mode': 'default', 'ads': 3, 'minutes': 120, 'ads_on': true, 'rewarded_left': 5, 'premium': false});
    expect(watchYear.canWatch, isFalse);
  });

  test('AdReward carries failure reason separately from counted and granted states', () {
    const failed = AdReward(error: 'No ad is ready right now.');
    expect(failed.granted, isFalse);
    expect(failed.counted, isFalse);
    expect(failed.error, 'No ad is ready right now.');
    const counted = AdReward(counted: true, count: 1, need: 3);
    expect(counted.granted, isFalse);
    expect(counted.counted, isTrue);
    expect(counted.error, isNull);
  });
}
