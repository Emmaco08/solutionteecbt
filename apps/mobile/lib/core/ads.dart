import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show Supabase;

import '../data/db.dart';
import '../features/setup/age_gate.dart' show blockUnder13;

import 'analytics.dart';
import 'earn_offer.dart';
import 'house_ads.dart';
import 'providers.dart';

/// Google AdMob (big update 2, step B, D-101, upgraded D-190). The admin sets a level (Off … Ultra) and the server
/// answers with what this student may see (`ads_config`): Premium and "Off" mean no ads. Rules kept here:
/// - never during a running exam, on the CBT question screen or at checkout ([AdsGate]);
/// - adaptive banners at the top of lists, card (native) ads between list items, break (interstitial) ads only at breaks
///   with gaps and a daily cap, rewarded "watch to unlock" always the student's choice and granted by the server;
/// - personalised ads only for 18+ with consent (UMP in EEA/UK/Switzerland; NDPA prompt elsewhere), non-personalised
///   under 18, child-directed under 13 (birth year asked once).
class AdsConfig {
  AdsConfig(this.j);
  final Map<String, dynamic> j;
  static final off = AdsConfig(const {'on': false});

  bool get on => j['on'] == true;
  bool get test => j['test'] != false;
  bool get askBirthYear => j['ask_birth_year'] == true;
  String get ageGroup => '${j['age_group'] ?? 'unknown'}';
  bool get personalised => j['personalised'] == true;
  bool format(String f) => on && (j['formats'] as Map?)?[f] != false;
  int _i(String k) => (j[k] as num?)?.toInt() ?? 0;
  List<String> _l(String k) => [for (final x in (j[k] as List? ?? const [])) '$x'];
  int get nativeEvery => format('native') ? _i('native_every') : 0;
  int get homeCards => format('native') ? _i('home_cards') : 0;
  bool get newsCard => format('native') && j['news_card'] == true;
  int get interstitialGapS => _i('interstitial_gap_s');
  int get interstitialPerDay => format('interstitial') ? _i('interstitial_per_day') : 0;
  int get interEveryTests => _i('inter_every_tests');
  int get aiEvery => _i('ai_every');
  List<String> get interSpots => _l('inter_spots');
  int get appOpenAfterMin => format('app_open') ? _i('app_open_after_min') : 0;
  List<String> get earnSpots => format('rewarded_interstitial') ? _l('rint_spots') : const [];
  int get rewardedLeft => format('rewarded') ? _i('rewarded_left') : 0;
  int get xpLeft => _i('xp_left');
  int get xpProgress => _i('xp_progress');
  bool get afterVideo => j['after_video'] == true;

  /// Sticky banner: stays at the top/bottom of the screen while scrolling ('off', 'top', 'bottom' or 'both').
  String get sticky => format('banner') ? '${j['banner_sticky'] ?? 'off'}' : 'off';
  int get randomBreakPct => _i('random_break_pct');
  int get noteCardsEvery => format('native') ? _i('note_cards_every') : 0;
  bool bannerOn(String screen) => format('banner') && _l('banner_screens').contains(screen);
  int reward(String k) => ((j['rewards'] as Map?)?[k] as num?)?.toInt() ?? 0;

  /// Real ad unit in live mode (empty = not configured yet; NEVER serve Google sample test ads in live production).
  /// Google's official sample units are used only while test mode is enabled.
  String unit(String f) {
    if (!test) return '${(j['units'] as Map?)?[f] ?? ''}'.trim();
    return switch (f) {
      'banner' => 'ca-app-pub-3940256099942544/6300978111',
      'native' => 'ca-app-pub-3940256099942544/2247696110',
      'interstitial' => 'ca-app-pub-3940256099942544/1033173712',
      'app_open' => 'ca-app-pub-3940256099942544/9257395921',
      'rewarded_interstitial' => 'ca-app-pub-3940256099942544/5354046379',
      _ => 'ca-app-pub-3940256099942544/5224354917',
    };
  }

  /// Whether personalised ads may be requested for this student:
  /// - Under 18 / unknown age: NEVER personalised.
  /// - 18+ in EEA / UK / Switzerland ([Ads.umpManaged]): governed natively by Google's certified UMP TCF v2.2 consent
  ///   string unless the student explicitly switched Personalised ads off in Settings.
  /// - 18+ outside EEA / UK / Switzerland: requires clear NDPA consent (`adsConsent == true`, D-110).
  bool get allowPersonalised => personalised && (Ads.umpManaged ? !(adsConsentChosen && !adsConsent) : adsConsent);

  /// Personalised only when allowed by age and consent.
  AdRequest get request => AdRequest(nonPersonalizedAds: !allowPersonalised);
}

/// What the server says this student sees. Read when the app opens (and after sign-in / Premium changes).
final adsConfigProvider = FutureProvider<AdsConfig>((ref) async {
  final s = currentSession(ref);
  if (s == null || kIsWeb || defaultTargetPlatform != TargetPlatform.android) return AdsConfig.off;
  try {
    final j = await ref.read(supabaseProvider).rpc('ads_config').timeout(const Duration(seconds: 12));
    final c = AdsConfig(Map<String, dynamic>.from((j as Map?) ?? const {}));
    Ads.instance._db = ref.read(dbProvider);
    // No ads until Google's consent check says ads may be requested (EEA/UK/Switzerland UMP message, D-119).
    if (c.on && !await Ads.instance._init(c)) return AdsConfig.off;
    if (!c.on) {
      unawaited(Analytics.instance.syncConsent(ageGroup: c.ageGroup, personalizedAdsAllowed: false));
    }
    return c;
  } catch (_) {
    return AdsConfig.off;
  }
});

/// Screens where no ad may ever show (running exam, CBT, checkout). Each such screen calls [enter] / [leave].
class AdsGate {
  static final notifier = ValueNotifier<int>(0);
  static void enter() => notifier.value++;
  static void leave() => notifier.value = (notifier.value - 1).clamp(0, 1 << 20);
  static bool get blocked => notifier.value > 0;
}

class Ads {
  Ads._();
  static final instance = Ads._();
  static const _adExpiry = Duration(minutes: 55);
  bool _started = false;
  String? _lastAgeGroup;
  bool? _lastPersonalised;
  AdsConfig _c = AdsConfig.off;
  AppDb? _db;
  final _rand = math.Random();
  InterstitialAd? _inter;
  DateTime? _interLoadedAt;
  bool _loadingInter = false;
  int _interFails = 0;
  DateTime? _interRetryAfter;
  AppOpenAd? _open;
  DateTime? _openLoadedAt;
  bool _loadingOpen = false;
  DateTime? _openRetryAfter;
  RewardedAd? _rewarded;
  DateTime? _rewardedLoadedAt;
  bool _loadingRewarded = false;
  DateTime? _rewardedRetryAfter;
  DateTime? _lastFull, _pausedAt;
  int _interToday = 0;
  String _interDay = '';
  int _tests = 0, _ai = 0;
  final _pending = <String, Map<String, int>>{};
  Timer? _flush;

  /// True when Google says this student can change their consent choice (EEA/UK/Switzerland): Settings shows "Ad privacy choices".
  static final privacyOptions = ValueNotifier<bool>(false);

  /// True when Google's certified UMP CMP handled consent for this user (EEA, UK, or Switzerland).
  static bool umpManaged = false;

  /// Google's User Messaging Platform (lawyer's list, D-119). Students in the EEA, UK and Switzerland see Google's
  /// consent message (set up in AdMob → Privacy & messaging) before any ad loads; everywhere else Google answers "not
  /// required" and nothing shows. Under-18s are tagged as under the age of consent. Never throws; false = no ads now.
  Future<bool> _consent(AdsConfig c) async {
    try {
      final info = Completer<void>();
      ConsentInformation.instance.requestConsentInfoUpdate(
        ConsentRequestParameters(tagForUnderAgeOfConsent: c.ageGroup != 'adult'),
        () {
          if (!info.isCompleted) info.complete();
        },
        (_) {
          if (!info.isCompleted) info.complete();
        },
      );
      await info.future.timeout(const Duration(seconds: 10));
      final form = Completer<void>();
      unawaited(
        ConsentForm.loadAndShowConsentFormIfRequired((_) {
          if (!form.isCompleted) form.complete();
        }),
      );
      await form.future.timeout(const Duration(minutes: 5));
    } catch (_) {}
    try {
      final privacyReq = await ConsentInformation.instance.getPrivacyOptionsRequirementStatus() == PrivacyOptionsRequirementStatus.required;
      final consentStatus = await ConsentInformation.instance.getConsentStatus();
      final canAds = await ConsentInformation.instance.canRequestAds();
      privacyOptions.value = privacyReq;
      umpManaged = privacyReq || consentStatus == ConsentStatus.obtained;
      unawaited(Analytics.instance.syncConsent(ageGroup: c.ageGroup, personalizedAdsAllowed: c.allowPersonalised, analyticsAllowed: canAds || !umpManaged));
      return canAds;
    } catch (_) {
      return false;
    }
  }

  /// Opens Google's consent choices again (Settings → Ad privacy choices) and refreshes ad & analytics consent state.
  static Future<void> showPrivacyOptions([WidgetRef? ref]) async {
    final done = Completer<void>();
    unawaited(
      ConsentForm.showPrivacyOptionsForm((_) {
        if (!done.isCompleted) done.complete();
      }),
    );
    try {
      await done.future.timeout(const Duration(minutes: 5));
    } catch (_) {}
    try {
      final privacyReq = await ConsentInformation.instance.getPrivacyOptionsRequirementStatus() == PrivacyOptionsRequirementStatus.required;
      final consentStatus = await ConsentInformation.instance.getConsentStatus();
      final canAds = await ConsentInformation.instance.canRequestAds();
      privacyOptions.value = privacyReq;
      umpManaged = privacyReq || consentStatus == ConsentStatus.obtained;
      final c = instance._c;
      unawaited(Analytics.instance.syncConsent(ageGroup: c.ageGroup, personalizedAdsAllowed: c.allowPersonalised, analyticsAllowed: canAds || !umpManaged));
      instance._clearPreloaded();
      ref?.invalidate(adsConfigProvider);
    } catch (_) {}
  }

  void _clearPreloaded() {
    _inter?.dispose();
    _inter = null;
    _interLoadedAt = null;
    _open?.dispose();
    _open = null;
    _openLoadedAt = null;
    _rewarded?.dispose();
    _rewarded = null;
    _rewardedLoadedAt = null;
  }

  Future<bool> _init(AdsConfig c) async {
    _c = c;
    final ageChanged = _lastAgeGroup != c.ageGroup;
    final consentChanged = _lastPersonalised != null && _lastPersonalised != c.allowPersonalised;
    if (!_started || ageChanged) {
      if (!await _consent(c)) return false;
      if (!_started) {
        _started = true;
        await MobileAds.instance.initialize();
      }
      _lastAgeGroup = c.ageGroup;
      await MobileAds.instance.updateRequestConfiguration(
        RequestConfiguration(
          // Under 13: child treatment; 13-17 or unknown: teen treatment (never personalised); 18+: no restriction.
          ageRestrictedTreatment: c.ageGroup == 'child'
              ? AgeRestrictedTreatment.child
              : c.ageGroup == 'adult'
              ? AgeRestrictedTreatment.unspecified
              : AgeRestrictedTreatment.teen,
          maxAdContentRating: c.ageGroup == 'adult' ? MaxAdContentRating.t : MaxAdContentRating.g,
        ),
      );
      _clearPreloaded();
    } else if (consentChanged) {
      _clearPreloaded();
    }
    _lastPersonalised = c.allowPersonalised;
    unawaited(Analytics.instance.syncConsent(ageGroup: c.ageGroup, personalizedAdsAllowed: c.allowPersonalised));
    // Preload break and rewarded ads so they open immediately when needed.
    unawaited(_loadInter());
    unawaited(preloadRewarded());
    return true;
  }

  /// Load results for the admin report and for finding problems: "news#ok", or "news#e3" (Google's error code; 3 = no
  /// ad to show, 0 = internal, 1 = bad request, 2 = network).
  void result(String format, String placement, {int? error}) => log(format, '$placement#${error == null ? 'ok' : 'e$error'}');

  /// Counts sent to the server in small batches (admin report).
  void log(String format, String placement, {bool click = false, int revenueMicros = 0}) {
    final k = '$format|$placement';
    final m = _pending.putIfAbsent(k, () => {'impressions': 0, 'clicks': 0, 'revenue_micros': 0});
    if (revenueMicros > 0) {
      m['revenue_micros'] = m['revenue_micros']! + revenueMicros;
    } else if (click) {
      m['clicks'] = m['clicks']! + 1;
    } else {
      m['impressions'] = m['impressions']! + 1;
    }
    _flush ??= Timer(const Duration(seconds: 8), _send);
  }

  /// Impression-Level Ad Revenue callback (`onPaidEvent`): reports micro-USD revenue to both Firebase Analytics
  /// (`ad_impression` for Google Ads/AdMob LTV) and our admin daily report (`ad_daily.revenue_micros`).
  void logPaid(String format, String placement, String adUnitId, double valueMicros, String currencyCode, {String? adSource}) {
    final micros = valueMicros.isFinite && valueMicros > 0 ? valueMicros.round() : 0;
    if (micros > 0) {
      log(format, placement, revenueMicros: micros);
    }
    Analytics.instance.logAdImpression(
      format: format,
      placement: placement,
      adUnitId: adUnitId,
      valueUsd: micros / 1000000.0,
      currency: currencyCode,
      adSource: adSource,
    );
  }

  Future<void> _send() async {
    _flush = null;
    if (_pending.isEmpty) return;
    final events = [
      for (final e in _pending.entries) {'format': e.key.split('|')[0], 'placement': e.key.split('|')[1], ...e.value},
    ];
    _pending.clear();
    try {
      await Supabase.instance.client.rpc('ads_log', params: {'p_events': events});
    } catch (_) {}
  }

  String _today() => DateTime.now().toIso8601String().substring(0, 10);

  Future<void> _loadDayCount(AppDb db) async {
    if (_interDay == _today()) return;
    _interDay = _today();
    try {
      _interToday = int.tryParse(await db.kvGet('ads:inter:$_interDay') ?? '') ?? 0;
      _tests = int.tryParse(await db.kvGet('ads:tests') ?? '') ?? 0;
    } catch (_) {
      _interToday = 0;
    }
  }

  Future<void> _loadInter() async {
    final c = _c;
    final unitId = c.unit('interstitial');
    if (c.interstitialPerDay == 0 || unitId.isEmpty || _loadingInter) return;
    if (_inter != null) {
      if (_interLoadedAt != null && DateTime.now().difference(_interLoadedAt!) < _adExpiry) return;
      _inter?.dispose();
      _inter = null;
      _interLoadedAt = null;
    }
    if (_interRetryAfter != null && DateTime.now().isBefore(_interRetryAfter!)) return;
    _loadingInter = true;
    await InterstitialAd.load(
      adUnitId: unitId,
      request: c.request,
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) {
          _inter = ad;
          _interLoadedAt = DateTime.now();
          _loadingInter = false;
          _interFails = 0;
          _interRetryAfter = null;
          result('interstitial', 'break');
        },
        onAdFailedToLoad: (e) {
          _loadingInter = false;
          _interFails = (_interFails + 1).clamp(1, 4);
          _interRetryAfter = DateTime.now().add(Duration(seconds: 20 * _interFails));
          result('interstitial', 'break', error: e.code);
        },
      ),
    );
  }

  /// Preloads a standard rewarded ad so tapping "Watch to unlock" opens instantly with no spinner wait.
  Future<void> preloadRewarded() async {
    final c = _c;
    final unitId = c.unit('rewarded');
    if (!c.format('rewarded') || c.rewardedLeft <= 0 || unitId.isEmpty || _loadingRewarded) return;
    if (_rewarded != null) {
      if (_rewardedLoadedAt != null && DateTime.now().difference(_rewardedLoadedAt!) < _adExpiry) return;
      _rewarded?.dispose();
      _rewarded = null;
      _rewardedLoadedAt = null;
    }
    if (_rewardedRetryAfter != null && DateTime.now().isBefore(_rewardedRetryAfter!)) return;
    _loadingRewarded = true;
    await RewardedAd.load(
      adUnitId: unitId,
      request: c.request,
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          _rewarded = ad;
          _rewardedLoadedAt = DateTime.now();
          _loadingRewarded = false;
          _rewardedRetryAfter = null;
          result('rewarded', 'preload');
        },
        onAdFailedToLoad: (e) {
          _loadingRewarded = false;
          _rewardedRetryAfter = DateTime.now().add(const Duration(seconds: 45));
          result('rewarded', 'preload', error: e.code);
        },
      ),
    );
  }

  RewardedAd? _takePreloadedRewarded() {
    final ad = _rewarded;
    final at = _rewardedLoadedAt;
    _rewarded = null;
    _rewardedLoadedAt = null;
    if (ad == null) return null;
    if (at != null && DateTime.now().difference(at) >= _adExpiry) {
      ad.dispose();
      return null;
    }
    return ad;
  }

  /// Gets a break ad ready (call when a break is near, e.g. when results open).
  Future<void> prepareBreak(WidgetRef ref) async {
    _c = ref.read(adsConfigProvider).value ?? _c;
    await _loadInter();
  }

  /// No full-screen ad within 30 s of another (AdMob: no ad right before/after another full-screen ad).
  bool get _recentFull => _lastFull != null && DateTime.now().difference(_lastFull!).inSeconds < 30;

  /// Is this break one where the level shows a break ad? test = after every Nth test; ai = every Nth AI answer.
  Future<bool> _spotAllowed(String spot) async {
    final c = _c;
    final db = _db;
    switch (spot) {
      case 'test':
        if (c.interEveryTests <= 0) return false;
        _tests++;
        try {
          await db?.kvSet('ads:tests', '$_tests');
        } catch (_) {}
        return _tests % c.interEveryTests == 0;
      case 'challenge':
        return c.interEveryTests > 0;
      case 'ai':
        // At the next break after every N AI answers (never on top of an answer the student is reading).
        if (c.aiEvery <= 0 || _ai < c.aiEvery) return false;
        _ai = 0;
        return true;
      case 'video_end':
        return c.interSpots.contains('video_end') || c.afterVideo;
      case 'random':
        return c.randomBreakPct > 0 && _rand.nextInt(100) < c.randomBreakPct;
      default:
        return c.interSpots.contains(spot);
    }
  }

  /// A natural break (after a test, around a video, after a note or quiz, an AI answer, a section change): shows a
  /// full-screen (mostly video) ad when the level allows this spot, the gap and the daily cap. Returns true when shown.
  Future<bool> breakPoint(WidgetRef ref, String spot) async {
    _c = ref.read(adsConfigProvider).value ?? _c;
    if (!breaksOn) return false;
    _db ??= ref.read(dbProvider);
    return breakAt(spot);
  }

  /// The level shows break ads at all (and the red line is not up).
  bool get breaksOn => _c.interstitialPerDay > 0 && !AdsGate.blocked;

  /// One more AI tutor answer finished (counts toward the "ai" break).
  void aiAnswered() => _ai++;

  /// The same, from outside a widget (the route observer for Ultra's random breaks).
  Future<bool> breakAt(String spot) async {
    final c = _c;
    if (AdsGate.blocked || c.interstitialPerDay == 0 || _recentFull) return false;
    final db = _db;
    if (db != null) await _loadDayCount(db);
    if (!await _spotAllowed(spot)) return false;
    if (_interToday >= c.interstitialPerDay) return false;
    if (_lastFull != null && DateTime.now().difference(_lastFull!).inSeconds < c.interstitialGapS) return false;
    // A brand campaign may take this break (its share); it counts toward the same gap and daily cap.
    final house = House.pick('break');
    if (house != null) {
      _lastFull = DateTime.now();
      _interToday++;
      try {
        await db?.kvSet('ads:inter:$_interDay', '$_interToday');
      } catch (_) {}
      final shown = await House.breakNow(house);
      _lastFull = DateTime.now();
      if (shown) return true;
    }
    var ad = _inter;
    if (ad != null && _interLoadedAt != null && DateTime.now().difference(_interLoadedAt!) >= _adExpiry) {
      ad.dispose();
      ad = null;
      _inter = null;
      _interLoadedAt = null;
    }
    if (ad == null) {
      unawaited(_loadInter());
      return false;
    }
    _inter = null;
    _interLoadedAt = null;
    ad.onPaidEvent = (a, v, _, cur) => logPaid('interstitial', spot, a.adUnitId, v, cur, adSource: a.responseInfo?.loadedAdapterResponseInfo?.adSourceName);
    final closed = Completer<void>();
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdShowedFullScreenContent: (_) => log('interstitial', spot),
      onAdClicked: (_) => log('interstitial', spot, click: true),
      onAdDismissedFullScreenContent: (a) {
        a.dispose();
        _lastFull = DateTime.now();
        if (!closed.isCompleted) closed.complete();
        unawaited(_loadInter());
      },
      onAdFailedToShowFullScreenContent: (a, _) {
        a.dispose();
        if (!closed.isCompleted) closed.complete();
        unawaited(_loadInter());
      },
    );
    _lastFull = DateTime.now();
    _interToday++;
    try {
      await db?.kvSet('ads:inter:$_interDay', '$_interToday');
    } catch (_) {}
    await ad.show();
    // Callers that wait (e.g. before a video) carry on when the ad is closed.
    await closed.future.timeout(const Duration(minutes: 3), onTimeout: () {});
    return true;
  }

  /// The app went to the background: remember when, and get an app-open ad ready.
  void paused() {
    _pausedAt = DateTime.now();
    final c = _c;
    final unitId = c.unit('app_open');
    if (c.appOpenAfterMin <= 0 || unitId.isEmpty || _loadingOpen) return;
    if (_open != null) {
      if (_openLoadedAt != null && DateTime.now().difference(_openLoadedAt!) < _adExpiry) return;
      _open?.dispose();
      _open = null;
      _openLoadedAt = null;
    }
    if (_openRetryAfter != null && DateTime.now().isBefore(_openRetryAfter!)) return;
    _loadingOpen = true;
    AppOpenAd.load(
      adUnitId: unitId,
      request: c.request,
      adLoadCallback: AppOpenAdLoadCallback(
        onAdLoaded: (ad) {
          _open = ad;
          _openLoadedAt = DateTime.now();
          _loadingOpen = false;
          _openRetryAfter = null;
          result('app_open', 'resume');
        },
        onAdFailedToLoad: (e) {
          _loadingOpen = false;
          _openRetryAfter = DateTime.now().add(const Duration(seconds: 60));
          result('app_open', 'resume', error: e.code);
        },
      ),
    );
  }

  /// The student came back: an app-open ad when they were away at least the level's minutes (never over an exam,
  /// checkout or right after another full-screen ad).
  void resumed() {
    final away = _pausedAt == null ? Duration.zero : DateTime.now().difference(_pausedAt!);
    _pausedAt = null;
    final c = _c;
    final ad = _open;
    final expired = _openLoadedAt != null && DateTime.now().difference(_openLoadedAt!) >= _adExpiry;
    if (ad == null || expired) {
      if (expired) {
        _open?.dispose();
        _open = null;
        _openLoadedAt = null;
      }
      return;
    }
    if (c.appOpenAfterMin <= 0 || away.inMinutes < c.appOpenAfterMin || AdsGate.blocked || _recentFull) return;
    _open = null;
    _openLoadedAt = null;
    ad.onPaidEvent = (a, v, _, cur) => logPaid('app_open', 'resume', a.adUnitId, v, cur, adSource: a.responseInfo?.loadedAdapterResponseInfo?.adSourceName);
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdShowedFullScreenContent: (_) => log('app_open', 'resume'),
      onAdClicked: (_) => log('app_open', 'resume', click: true),
      onAdDismissedFullScreenContent: (a) {
        a.dispose();
        _lastFull = DateTime.now();
      },
      onAdFailedToShowFullScreenContent: (a, _) => a.dispose(),
    );
    _lastFull = DateTime.now();
    ad.show();
  }
}

/// The result of watching a rewarded video: [granted] = the reward is given; [counted] = one more video counted toward a
/// reward that needs several ([count] of [need]); [error] = a plain-English reason when nothing could be granted.
class AdReward {
  const AdReward({this.granted = false, this.counted = false, this.count = 0, this.need = 0, this.error});
  final bool granted, counted;
  final int count, need;
  final String? error;
  static const none = AdReward();
}

/// "Watch to earn" (rewarded video, or a skippable "earn" video at a break when [interstitial] is true). The server
/// makes a nonce, AdMob tells the server the video was watched (server-side verification), and only then is the reward
/// given or counted.
Future<AdReward> watchForReward(
  BuildContext context,
  WidgetRef ref, {
  required String kind,
  String? itemRef,
  String placement = '',
  bool interstitial = false,
}) async {
  if (AdsGate.blocked || kIsWeb || defaultTargetPlatform != TargetPlatform.android) {
    return const AdReward(error: 'Reward videos are only available on the Android app.');
  }
  var c = ref.read(adsConfigProvider).value ?? AdsConfig.off;
  if (!c.on) {
    try {
      c = await ref.refresh(adsConfigProvider.future);
    } catch (_) {}
  }
  final formatName = interstitial ? 'rewarded_interstitial' : 'rewarded';
  final unitId = c.unit(formatName);
  if (!c.format(formatName) || unitId.isEmpty) {
    return const AdReward(error: 'Reward videos are not available right now.');
  }
  final sb = ref.read(supabaseProvider);
  final uid = sb.auth.currentUser?.id;
  if (uid == null) return AdReward.none;
  Map<String, dynamic> start;
  try {
    start = Map<String, dynamic>.from(await sb.rpc('ad_reward_start', params: {'p_kind': kind, 'p_ref': itemRef}) as Map);
  } catch (_) {
    return const AdReward(error: 'Could not reach the server. Check your internet and try again.');
  }
  if (start['ok'] != true) {
    if (context.mounted) {
      final why = start['why'];
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            why == 'cap'
                ? 'You have watched all your reward videos for today. Go Premium for no limits and no ads.'
                : why == 'xp_cap'
                ? 'You have earned all your XP from videos for today. Come back tomorrow.'
                : why == 'unlock_cap'
                ? 'You have opened today\'s limit by watching videos. Come back tomorrow, or go Premium to open everything.'
                : why == 'not_allowed'
                ? 'This one is for Premium students.'
                : why == 'full'
                ? 'You already have the most streak freezes you can hold.'
                : 'Watching for a reward is not available right now.',
          ),
        ),
      );
    }
    return AdReward.none;
  }
  final nonce = '${start['nonce']}';
  final test = start['test'] == true;
  final done = Completer<bool>();
  var earned = false;
  var dismissed = false;
  var showed = false;
  int? loadErrorCode;
  String? showError;
  final loadTimer = Timer(const Duration(seconds: 25), () {
    if (!showed && !done.isCompleted) {
      showError = 'The video ad took too long to load. Check your internet and try again.';
      done.complete(false);
    }
  });
  void finish(bool ok) {
    loadTimer.cancel();
    if (!done.isCompleted) done.complete(ok);
  }

  final ssv = ServerSideVerificationOptions(userId: uid, customData: nonce);
  FullScreenContentCallback<T> callbacks<T extends AdWithoutView>() => FullScreenContentCallback<T>(
    onAdShowedFullScreenContent: (_) {
      showed = true;
      loadTimer.cancel();
      Ads.instance.log(formatName, placement);
    },
    onAdClicked: (_) => Ads.instance.log(formatName, placement, click: true),
    onAdDismissedFullScreenContent: (a) {
      a.dispose();
      Ads.instance._lastFull = DateTime.now();
      dismissed = true;
      if (!interstitial) unawaited(Ads.instance.preloadRewarded());
      if (earned) {
        finish(true);
      } else {
        // On some Android builds onUserEarnedReward arrives right after dismiss over the platform channel.
        Future<void>.delayed(const Duration(milliseconds: 600), () => finish(earned));
      }
    },
    onAdFailedToShowFullScreenContent: (a, _) {
      a.dispose();
      if (!interstitial) unawaited(Ads.instance.preloadRewarded());
      showError = 'The video ad could not open. Please try again.';
      finish(false);
    },
  );
  void failed(LoadAdError e) {
    loadErrorCode = e.code;
    Ads.instance.result(formatName, placement, error: e.code);
    finish(false);
  }

  void onEarned(AdWithoutView _, RewardItem _) {
    earned = true;
    if (dismissed) finish(true);
  }

  Future<void> showRewarded(RewardedAd ad) async {
    try {
      ad.onPaidEvent = (a, v, _, cur) =>
          Ads.instance.logPaid(formatName, placement, a.adUnitId, v, cur, adSource: a.responseInfo?.loadedAdapterResponseInfo?.adSourceName);
      await ad.setServerSideOptions(ssv);
      ad.fullScreenContentCallback = callbacks<RewardedAd>();
      await ad.show(onUserEarnedReward: onEarned);
    } catch (_) {
      ad.dispose();
      showError = 'The video ad could not start. Please try again.';
      finish(false);
    }
  }

  try {
    if (interstitial) {
      await RewardedInterstitialAd.load(
        adUnitId: unitId,
        request: c.request,
        rewardedInterstitialAdLoadCallback: RewardedInterstitialAdLoadCallback(
          onAdLoaded: (ad) async {
            try {
              ad.onPaidEvent = (a, v, _, cur) =>
                  Ads.instance.logPaid(formatName, placement, a.adUnitId, v, cur, adSource: a.responseInfo?.loadedAdapterResponseInfo?.adSourceName);
              await ad.setServerSideOptions(ssv);
              ad.fullScreenContentCallback = callbacks<RewardedInterstitialAd>();
              await ad.show(onUserEarnedReward: onEarned);
            } catch (_) {
              ad.dispose();
              showError = 'The video ad could not start. Please try again.';
              finish(false);
            }
          },
          onAdFailedToLoad: failed,
        ),
      );
    } else {
      final preloaded = Ads.instance._takePreloadedRewarded();
      if (preloaded != null) {
        await showRewarded(preloaded);
      } else {
        await RewardedAd.load(
          adUnitId: unitId,
          request: c.request,
          rewardedAdLoadCallback: RewardedAdLoadCallback(onAdLoaded: (ad) => unawaited(showRewarded(ad)), onAdFailedToLoad: failed),
        );
      }
    }
  } catch (_) {
    showError = 'Could not load a video ad right now. Please try again.';
    finish(false);
  }
  final watched = await done.future;
  loadTimer.cancel();
  if (!watched) {
    if (showError != null) return AdReward(error: showError);
    if (loadErrorCode != null) {
      return AdReward(
        error: loadErrorCode == 2
            ? 'No internet connection for the video ad. Check your network and try again.'
            : 'No video ad is available right now. Please try again in a moment.',
      );
    }
    return const AdReward(error: 'Watch the full video to the end to unlock.');
  }
  // The server gives (or counts) the reward when AdMob's signed callback arrives (or via guarded fallback after a short wait).
  for (var i = 0; i < 14; i++) {
    try {
      final st = Map<String, dynamic>.from(await sb.rpc('ad_reward_status', params: {'p_nonce': nonce, 'p_test_claim': test}) as Map);
      final s = st['status'];
      if (s == 'granted' || s == 'counted') {
        if (s == 'granted') Analytics.instance.logAdRewardUnlocked(kind: kind, itemRef: itemRef);
        ref.invalidate(adsConfigProvider);
        return AdReward(granted: s == 'granted', counted: s == 'counted', count: (st['count'] as num?)?.toInt() ?? 0, need: (st['need'] as num?)?.toInt() ?? 0);
      }
    } catch (_) {}
    await Future<void>.delayed(const Duration(milliseconds: 1500));
  }
  return const AdReward(error: 'Could not confirm your reward yet. Check your internet and try again.');
}

/// Older callers: true when the reward was given. Shows a message when watching could not complete.
Future<bool> watchToUnlock(BuildContext context, WidgetRef ref, {required String kind, String? itemRef, String placement = ''}) async {
  final r = await watchForReward(context, ref, kind: kind, itemRef: itemRef, placement: placement);
  if (!r.granted && r.error != null && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(r.error!)));
  }
  return r.granted;
}

/// A skippable "watch to earn" video offered at a break (rewarded interstitial; AdMob requires an intro the student can
/// skip). Only when the level offers it at [spot] and reward videos are left today. Sometimes it offers a locked year
/// for a while instead of XP (only years the admin allows to be opened by watching; the server picks one).
Future<void> offerEarnVideo(BuildContext context, WidgetRef ref, String spot) async {
  final c = ref.read(adsConfigProvider).value ?? AdsConfig.off;
  if (AdsGate.blocked || !c.earnSpots.contains(spot) || c.rewardedLeft <= 0 || Ads.instance._recentFull) return;
  // A year to open (about every other offer, or when XP videos are used up for today).
  Map<String, dynamic>? year;
  if (c.xpLeft <= 0 || Ads.instance._rand.nextBool()) {
    try {
      final j = await ref.read(supabaseProvider).rpc('ad_year_suggest');
      if (j is Map && j['ok'] == true) year = Map<String, dynamic>.from(j);
    } catch (_) {}
    if (!context.mounted) return;
  }
  if (year == null && c.xpLeft <= 0) return;
  if (year != null) {
    final mins = (year['minutes'] as num?)?.toInt() ?? 60;
    final time = mins == 0 ? 'for good' : (mins % 60 == 0 ? 'for ${mins == 60 ? '1 hour' : '${mins ~/ 60} hours'}' : 'for $mins minutes');
    final need = (year['need'] as num?)?.toInt() ?? 1;
    final label = '${year['exam']} ${year['year']}';
    final go = await showEarnOffer(
      context,
      kind: EarnKind.unlock,
      headline: 'Open $label $time',
      body: need > 1 ? 'Watch $need short videos and practise every $label question free.' : 'Watch a short video and practise every $label question free.',
      need: need,
      progress: (year['progress'] as num?)?.toInt() ?? 0,
    );
    if (!go || !context.mounted) return;
    final r = await watchForReward(context, ref, kind: 'year', itemRef: '${year['ref']}', placement: 'earn_year_$spot', interstitial: true);
    if (!context.mounted) return;
    if (r.granted) {
      ref.invalidate(openYearsProvider);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$label is open $time. Enjoy!')));
    } else if (r.counted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${r.count} of ${r.need} videos watched for $label.')));
    } else if (r.error != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(r.error!)));
    }
    return;
  }
  final xp = c.reward('xp_amount') > 0 ? c.reward('xp_amount') : 5;
  final need = c.reward('xp_ads') > 1 ? c.reward('xp_ads') : 1;
  final go = await showEarnOffer(
    context,
    kind: EarnKind.xp,
    headline: '+$xp XP',
    body: need > 1 ? 'Watch $need short videos to earn $xp XP for your wallet.' : 'Watch a short video to earn $xp XP for your wallet.',
    need: need,
    progress: c.xpProgress,
  );
  if (!go || !context.mounted) return;
  final r = await watchForReward(context, ref, kind: 'xp', placement: 'earn_$spot', interstitial: true);
  if (!context.mounted) return;
  if (r.granted) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('+$xp XP added to your wallet.')));
  } else if (r.counted) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${r.count} of ${r.need} videos watched. ${r.need - r.count} more for +$xp XP.')));
  } else if (r.error != null) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(r.error!)));
  }
}

/// Resolves an Anchored Adaptive Banner size for the current screen width (higher fill rate & eCPM than fixed 320x50).
Future<AdSize> _adaptiveBannerSize(double screenWidth) async {
  final w = screenWidth.truncate();
  if (w < 320) return AdSize.banner;
  try {
    return await AdSize.getLargeAnchoredAdaptiveBannerAdSize(w) ?? AdSize.banner;
  } catch (_) {
    return AdSize.banner;
  }
}

/// A banner at the top of a list, under the header, when the level shows banners on [screen].
class AdBanner extends ConsumerStatefulWidget {
  const AdBanner({super.key, required this.screen});
  final String screen;
  @override
  ConsumerState<AdBanner> createState() => _AdBannerState();
}

class _AdBannerState extends ConsumerState<AdBanner> {
  BannerAd? _ad;
  AdSize? _size;
  bool _ready = false;
  bool _loading = false;
  int _fails = 0;
  Timer? _retry;

  void _load(AdsConfig c, double width) {
    final unitId = c.unit('banner');
    if (_ad != null || _loading || _retry != null || _fails >= 3 || !c.bannerOn(widget.screen) || unitId.isEmpty) return;
    _loading = true;
    unawaited(() async {
      final size = await _adaptiveBannerSize(width);
      if (!mounted) return;
      final banner = BannerAd(
        adUnitId: unitId,
        size: size,
        request: c.request,
        listener: BannerAdListener(
          onAdLoaded: (ad) {
            Ads.instance.result('banner', widget.screen);
            _loading = false;
            _fails = 0;
            if (mounted) {
              setState(() {
                _size = size;
                _ready = true;
              });
            }
          },
          onAdImpression: (_) => Ads.instance.log('banner', widget.screen),
          onAdClicked: (_) => Ads.instance.log('banner', widget.screen, click: true),
          onPaidEvent: (ad, v, _, cur) =>
              Ads.instance.logPaid('banner', widget.screen, ad.adUnitId, v, cur, adSource: ad.responseInfo?.loadedAdapterResponseInfo?.adSourceName),
          onAdFailedToLoad: (ad, e) {
            Ads.instance.result('banner', widget.screen, error: e.code);
            ad.dispose();
            _ad = null;
            _loading = false;
            _fails++;
            if (mounted && _fails < 3) {
              _retry = Timer(Duration(seconds: 30 * _fails), () {
                _retry = null;
                if (mounted) setState(() {});
              });
            }
          },
        ),
      );
      _ad = banner;
      await banner.load();
    }());
  }

  @override
  void dispose() {
    _retry?.cancel();
    _ad?.dispose();
    super.dispose();
  }

  HouseAd? _house;
  bool _decided = false;

  @override
  Widget build(BuildContext context) {
    final c = ref.watch(adsConfigProvider).value ?? AdsConfig.off;
    if (!c.bannerOn(widget.screen) || AdsGate.blocked) return const SizedBox.shrink();
    // Our own brand campaigns take their share of this slot (decided once per banner).
    final houses = ref.watch(houseAdsProvider);
    if (!_decided && !houses.isLoading) {
      _decided = true;
      _house = House.pick('banner', list: houses.value ?? const []);
    }
    if (!_decided) return const SizedBox.shrink();
    if (_house != null) return HouseBanner(ad: _house!);
    _load(c, MediaQuery.sizeOf(context).width);
    if (!_ready || _ad == null) return const SizedBox.shrink();
    final sz = _size ?? _ad!.size;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Center(
        child: SizedBox(
          width: sz.width.toDouble(),
          height: sz.height.toDouble(),
          child: AdWidget(ad: _ad!),
        ),
      ),
    );
  }
}

/// A card ad between list items (Google's native template, styled like our cards).
class AdNativeCard extends ConsumerStatefulWidget {
  const AdNativeCard({super.key, required this.placement});
  final String placement;
  @override
  ConsumerState<AdNativeCard> createState() => _AdNativeCardState();
}

class _AdNativeCardState extends ConsumerState<AdNativeCard> {
  NativeAd? _ad;
  bool _ready = false;
  bool _loading = false;
  int _fails = 0;
  Timer? _retry;
  HouseAd? _house;
  bool _decided = false;

  @override
  void dispose() {
    _retry?.cancel();
    _ad?.dispose();
    super.dispose();
  }

  void _load(AdsConfig c, bool dark) {
    final unitId = c.unit('native');
    if (_ad != null || _loading || _retry != null || _fails >= 3 || unitId.isEmpty) return;
    _loading = true;
    _ad = NativeAd(
      adUnitId: unitId,
      request: c.request,
      nativeTemplateStyle: NativeTemplateStyle(
        templateType: TemplateType.small,
        cornerRadius: 16,
        mainBackgroundColor: dark ? const Color(0xFF13233F) : Colors.white,
        callToActionTextStyle: NativeTemplateTextStyle(textColor: const Color(0xFF0B1F44), backgroundColor: const Color(0xFFF2B233), size: 14),
        primaryTextStyle: NativeTemplateTextStyle(textColor: dark ? Colors.white : const Color(0xFF0B1F44), size: 15),
        secondaryTextStyle: NativeTemplateTextStyle(textColor: dark ? const Color(0xFFC9D5EA) : const Color(0xFF5B6B84), size: 13),
      ),
      listener: NativeAdListener(
        onAdLoaded: (_) {
          Ads.instance.result('native', widget.placement);
          _loading = false;
          _fails = 0;
          if (mounted) setState(() => _ready = true);
        },
        onAdImpression: (_) => Ads.instance.log('native', widget.placement),
        onAdClicked: (_) => Ads.instance.log('native', widget.placement, click: true),
        onPaidEvent: (ad, v, _, cur) =>
            Ads.instance.logPaid('native', widget.placement, ad.adUnitId, v, cur, adSource: ad.responseInfo?.loadedAdapterResponseInfo?.adSourceName),
        onAdFailedToLoad: (ad, e) {
          Ads.instance.result('native', widget.placement, error: e.code);
          ad.dispose();
          _ad = null;
          _loading = false;
          _fails++;
          if (mounted && _fails < 3) {
            _retry = Timer(Duration(seconds: 30 * _fails), () {
              _retry = null;
              if (mounted) setState(() {});
            });
          }
        },
      ),
    )..load();
  }

  @override
  Widget build(BuildContext context) {
    final c = ref.watch(adsConfigProvider).value ?? AdsConfig.off;
    if (!c.format('native') || AdsGate.blocked) return const SizedBox.shrink();
    final houses = ref.watch(houseAdsProvider);
    if (!_decided && !houses.isLoading) {
      _decided = true;
      _house = House.pick('card', list: houses.value ?? const []);
    }
    if (!_decided) return const SizedBox.shrink();
    if (_house != null) return HouseCard(ad: _house!);
    _load(c, Theme.of(context).brightness == Brightness.dark);
    if (!_ready || _ad == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 90, maxHeight: 120),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: AdWidget(ad: _ad!),
        ),
      ),
    );
  }
}

/// Inserts a card ad after every N items of a list, as the level says. [build] makes item i.
List<Widget> withNativeAds(WidgetRef ref, int count, Widget Function(int i) build, {required String placement}) {
  final every = (ref.watch(adsConfigProvider).value ?? AdsConfig.off).nativeEvery;
  return [
    for (var i = 0; i < count; i++) ...[
      build(i),
      if (every > 0 && (i + 1) % every == 0 && i + 1 < count) AdNativeCard(key: ValueKey('ad-$placement-$i'), placement: placement),
    ],
  ];
}

/// Students who joined before we asked: the birth year is asked once and must be answered to go on (personalised ads
/// only for 18+, non-personalised 13-17, child treatment under 13). New students give it during profile setup.
bool _askingBirthYear = false;

/// [force]: asked by the age rules (D-109) even when ads are off. Under 13 deletes the account (no data kept).
Future<void> askBirthYearOnce(BuildContext context, WidgetRef ref, {bool force = false}) async {
  final c = ref.read(adsConfigProvider).value ?? AdsConfig.off;
  if ((!c.askBirthYear && !force) || _askingBirthYear) return;
  var under13 = false;
  _askingBirthYear = true;
  try {
    final now = DateTime.now().year;
    int? picked;
    var saving = false;
    String? err;
    await showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      isDismissible: false,
      enableDrag: false,
      builder: (ctx) => PopScope(
        canPop: false,
        child: StatefulBuilder(
          builder: (ctx, set) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('What year were you born?', style: Theme.of(ctx).textTheme.titleLarge),
                  const SizedBox(height: 6),
                  const Text('We ask once, so what you see suits your age. Students under 18 never get ads based on what they do.'),
                  const SizedBox(height: 16),
                  DropdownButtonFormField<int>(
                    initialValue: picked,
                    menuMaxHeight: 360,
                    decoration: const InputDecoration(labelText: 'Birth year'),
                    items: [for (var y = now - 6; y >= now - 70; y--) DropdownMenuItem(value: y, child: Text('$y'))],
                    onChanged: (v) => set(() => picked = v),
                  ),
                  if (err != null) ...[const SizedBox(height: 8), Text(err!, style: TextStyle(color: Theme.of(ctx).colorScheme.error))],
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: picked == null || saving
                        ? null
                        : () async {
                            set(() {
                              saving = true;
                              err = null;
                            });
                            try {
                              final r = await ref.read(supabaseProvider).rpc('set_birth_year', params: {'p_year': picked});
                              under13 = r is Map && r['why'] == 'under_13';
                              if (ctx.mounted) Navigator.pop(ctx);
                            } catch (_) {
                              set(() {
                                saving = false;
                                err = 'Could not save. Check your internet and try again.';
                              });
                            }
                          },
                    child: Text(saving ? 'Saving…' : 'Continue'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    ref.invalidate(profileProvider);
    ref.invalidate(adsConfigProvider);
    if (under13 && context.mounted) await blockUnder13(context, ref);
  } finally {
    _askingBirthYear = false;
  }
}

bool _askingAdsConsent = false;

/// One-time NDPA consent prompt for 18+ free students outside the EEA/UK/Switzerland (D-110, D-190).
/// Students in the EEA, UK and Switzerland already answer Google's certified UMP consent message instead.
/// Under-18s are never asked and always receive non-personalised ads.
Future<void> askPersonalisedAdsOnce(BuildContext context, WidgetRef ref) async {
  if (_askingAdsConsent || _askingBirthYear || kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
  final c = ref.read(adsConfigProvider).value ?? AdsConfig.off;
  final profile = ref.read(profileProvider).value;
  if (!c.on || !c.personalised || c.askBirthYear || Ads.umpManaged) return;
  if (profile == null || profile['ads_consent_at'] != null) return;
  _askingAdsConsent = true;
  try {
    var saving = false;
    Future<void> save(BuildContext ctx, StateSetter set, bool allow) async {
      if (saving) return;
      set(() => saving = true);
      try {
        await ref.read(supabaseProvider).rpc('set_ads_consent', params: {'p_on': allow});
        adsConsent = allow;
        adsConsentChosen = true;
        ref.invalidate(profileProvider);
        ref.invalidate(adsConfigProvider);
      } catch (_) {}
      if (ctx.mounted) Navigator.pop(ctx);
    }

    await showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Keep SolutionTee CBT free', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 6),
                const Text(
                  'Allow Google AdMob to show more relevant ads based on your interests? You can change this any time in Settings → Personalised ads.',
                ),
                const SizedBox(height: 18),
                FilledButton(onPressed: saving ? null : () => save(ctx, set, true), child: Text(saving ? 'Saving…' : 'Allow relevant ads')),
                const SizedBox(height: 8),
                TextButton(onPressed: saving ? null : () => save(ctx, set, false), child: const Text('Keep generic ads')),
              ],
            ),
          ),
        ),
      ),
    );
  } finally {
    _askingAdsConsent = false;
  }
}

/// For logs: the pending counts (tests).
@visibleForTesting
String debugPendingAds() => jsonEncode(Ads.instance._pending);

/// Ultra's random break pop-ups: sometimes a break ad when the student moves to another screen (never inside a task;
/// the red-line screens block it). Added to the router's observers. It also follows which page is on top, so the
/// sticky banner knows whether the tab bar is showing (then it sits just above the tab bar, inside the app).
class AdsRouteObserver extends NavigatorObserver {
  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    if (route is PageRoute && previousRoute != null) {
      Future<void>.delayed(const Duration(milliseconds: 600), () => Ads.instance.breakAt('random'));
    }
  }
}

/// Where the sticky banner goes: just above the tab bar when the tab screens are on top (the shell shows it),
/// otherwise at the bottom of the screen (pages opened over the tabs, which have no tab bar). Follows the router: the
/// tab screens are on top when the last route match is the tab shell (pages pushed over it come after it).
class StickyPlace {
  static final shellOnTop = ValueNotifier<bool>(false);
  static GoRouter? _router;

  static void attach(GoRouter r) {
    if (identical(_router, r)) return;
    _router?.routerDelegate.removeListener(_update);
    _router = r;
    r.routerDelegate.addListener(_update);
    _update();
  }

  /// No ads at all while signing up or setting up the account (owner, 2026-11-08): welcome, sign-up, code, setup,
  /// parent step and age screens.
  static const noAdPaths = {
    '/splash',
    '/welcome',
    '/onboarding',
    '/login',
    '/signup',
    '/verify',
    '/forgot',
    '/reset',
    '/setup',
    '/guardian',
    '/age-blocked',
    '/account-paused',
    '/welcome-new',
  };
  static bool _gated = false;

  static void _update() {
    final r = _router;
    if (r == null) return;
    final conf = r.routerDelegate.currentConfiguration;
    final m = conf.matches;
    final v = m.isNotEmpty && m.last is ShellRouteMatch;
    final noAds = noAdPaths.contains(conf.uri.path);
    // Changed after the frame: navigation happens while widgets are being built.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      shellOnTop.value = v;
      if (noAds != _gated) {
        _gated = noAds;
        noAds ? AdsGate.enter() : AdsGate.leave();
      }
    });
  }
}

/// The sticky banner for screens with no tab bar: it stays at the bottom while the student scrolls. Hidden on
/// red-line screens (exam, CBT, challenge, checkout), for Premium, when the level has none, and when the tab screens
/// are on top (they show [ShellStickyBanner] above the tab bar instead). No banner at the very top (owner, 2026-11-07).
class StickyAds extends ConsumerWidget {
  const StickyAds({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = ref.watch(adsConfigProvider).value ?? AdsConfig.off;
    if (c.sticky == 'off') return child;
    return ValueListenableBuilder<int>(
      valueListenable: AdsGate.notifier,
      builder: (context, blocked, _) => ValueListenableBuilder<bool>(
        valueListenable: StickyPlace.shellOnTop,
        builder: (context, inShell, _) {
          if (blocked > 0 || inShell) return child;
          final pad = MediaQuery.paddingOf(context);
          return ColoredBox(
            color: Theme.of(context).colorScheme.surface,
            child: Column(
              children: [
                Expanded(
                  child: MediaQuery.removePadding(context: context, removeBottom: true, child: child),
                ),
                Padding(
                  padding: EdgeInsets.only(bottom: pad.bottom),
                  child: const _StickyBanner(slot: 'sticky_bottom'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// The sticky banner inside the tab screens: just above the tab bar, with a small gap so it is never tapped by mistake.
class ShellStickyBanner extends ConsumerWidget {
  const ShellStickyBanner({super.key, this.hidden = false});

  /// Not on the AI tutor (it would cover the message box: owner, 2026-11-08).
  final bool hidden;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = ref.watch(adsConfigProvider).value ?? AdsConfig.off;
    if (c.sticky == 'off' || hidden) return const SizedBox.shrink();
    // Only while the tab screens are on top: a banner hidden under another page must never load (AdMob rule).
    return ValueListenableBuilder<int>(
      valueListenable: AdsGate.notifier,
      builder: (context, blocked, _) => ValueListenableBuilder<bool>(
        valueListenable: StickyPlace.shellOnTop,
        builder: (context, onTop, _) =>
            blocked > 0 || !onTop ? const SizedBox.shrink() : const _StickyBanner(slot: 'sticky_tabs', padding: EdgeInsets.only(top: 4, bottom: 6)),
      ),
    );
  }
}

class _StickyBanner extends ConsumerStatefulWidget {
  const _StickyBanner({required this.slot, this.padding = EdgeInsets.zero});
  final String slot;

  /// Space around the banner, only once it has loaded (no empty gap while there is no ad).
  final EdgeInsets padding;
  @override
  ConsumerState<_StickyBanner> createState() => _StickyBannerState();
}

class _StickyBannerState extends ConsumerState<_StickyBanner> {
  BannerAd? _ad;
  AdSize? _size;
  bool _ready = false;
  bool _loading = false;
  int _fails = 0;
  Timer? _retry;

  void _load(AdsConfig c, double width) {
    final unitId = c.unit('banner');
    if (_ad != null || _loading || _retry != null || _fails >= 3 || !c.format('banner') || unitId.isEmpty) return;
    _loading = true;
    unawaited(() async {
      final size = await _adaptiveBannerSize(width);
      if (!mounted) return;
      final banner = BannerAd(
        adUnitId: unitId,
        size: size,
        request: c.request,
        listener: BannerAdListener(
          onAdLoaded: (_) {
            Ads.instance.result('banner', widget.slot);
            _loading = false;
            _fails = 0;
            if (mounted) {
              setState(() {
                _size = size;
                _ready = true;
              });
            }
          },
          onAdImpression: (_) => Ads.instance.log('banner', widget.slot),
          onAdClicked: (_) => Ads.instance.log('banner', widget.slot, click: true),
          onPaidEvent: (ad, v, _, cur) =>
              Ads.instance.logPaid('banner', widget.slot, ad.adUnitId, v, cur, adSource: ad.responseInfo?.loadedAdapterResponseInfo?.adSourceName),
          onAdFailedToLoad: (ad, e) {
            Ads.instance.result('banner', widget.slot, error: e.code);
            ad.dispose();
            _ad = null;
            _loading = false;
            _fails++;
            if (mounted && _fails < 3) {
              _retry = Timer(Duration(seconds: 30 * _fails), () {
                _retry = null;
                if (mounted) setState(() {});
              });
            }
          },
        ),
      );
      _ad = banner;
      await banner.load();
    }());
  }

  @override
  void dispose() {
    _retry?.cancel();
    _ad?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = ref.watch(adsConfigProvider).value ?? AdsConfig.off;
    if (c.sticky == 'off') return const SizedBox.shrink();
    _load(c, MediaQuery.sizeOf(context).width);
    if (!_ready || _ad == null) return const SizedBox.shrink();
    final sz = _size ?? _ad!.size;
    return Padding(
      padding: widget.padding,
      child: SizedBox(
        width: double.infinity,
        height: sz.height.toDouble(),
        child: Center(
          child: SizedBox(
            width: sz.width.toDouble(),
            child: AdWidget(ad: _ad!),
          ),
        ),
      ),
    );
  }
}
